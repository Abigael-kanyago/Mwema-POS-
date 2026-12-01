const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Helper: Calculate raw maize stock summary
function getMaizeStockSummary() {
  const purchaseRow = db.prepare(`
    SELECT 
      COALESCE(SUM(total_weight_kg), 0) as total_purchased_kg,
      COALESCE(SUM(bags_count), 0) as total_bags_purchased,
      COALESCE(SUM(total_cost), 0) as total_spend,
      COALESCE(SUM(amount_paid), 0) as total_paid,
      COALESCE(SUM(total_cost - amount_paid), 0) as total_supplier_debt
    FROM maize_purchases
  `).get();

  const productionRow = db.prepare(`
    SELECT 
      COALESCE(SUM(maize_consumed_kg), 0) as total_consumed_kg
    FROM production_batches
  `).get();

  const adjustmentRow = db.prepare(`
    SELECT COALESCE(SUM(quantity), 0) as total_adjusted_kg
    FROM stock_adjustments
    WHERE adjustment_type = 'RAW_MAIZE'
  `).get();

  const totalPurchasedKg = purchaseRow.total_purchased_kg;
  const totalConsumedKg = productionRow.total_consumed_kg;
  const totalAdjustedKg = adjustmentRow.total_adjusted_kg;
  const currentMaizeKg = totalPurchasedKg - totalConsumedKg - totalAdjustedKg;
  const currentMaizeBags = currentMaizeKg > 0 ? (currentMaizeKg / 90).toFixed(1) : 0;
  const avgCostPerKg = totalPurchasedKg > 0 ? (purchaseRow.total_spend / totalPurchasedKg) : 36.5;

  return {
    totalPurchasedKg,
    totalBagsPurchased: purchaseRow.total_bags_purchased,
    totalSpend: purchaseRow.total_spend,
    totalPaid: purchaseRow.total_paid,
    supplierDebt: purchaseRow.total_supplier_debt,
    totalConsumedKg,
    currentMaizeKg: Math.max(0, currentMaizeKg),
    currentMaizeBags: Math.max(0, parseFloat(currentMaizeBags)),
    avgCostPerKg: parseFloat(avgCostPerKg.toFixed(2)),
    maizeStockValue: Math.max(0, currentMaizeKg) * avgCostPerKg
  };
}

// ----------------------------------------------------
// 1. DASHBOARD OVERVIEW API
// ----------------------------------------------------
app.get('/api/dashboard', (req, res) => {
  try {
    const maizeStock = getMaizeStockSummary();

    // Finished goods stock summary
    const finishedStock = db.prepare(`
      SELECT 
        COUNT(*) as total_skus,
        COALESCE(SUM(current_stock), 0) as total_units,
        COALESCE(SUM(current_stock * cost_price), 0) as total_stock_cost_value,
        COALESCE(SUM(current_stock * selling_price), 0) as total_stock_retail_value,
        COALESCE(SUM(CASE WHEN category = 'FLOUR' THEN current_stock * unit_size_kg ELSE 0 END), 0) as total_flour_kg_in_stock,
        COALESCE(SUM(CASE WHEN category = 'BY_PRODUCT' THEN current_stock * unit_size_kg ELSE 0 END), 0) as total_bran_kg_in_stock
      FROM products
      WHERE is_active = 1
    `).get();

    // Low stock products alert
    const lowStockAlerts = db.prepare(`
      SELECT id, name, sku, category, current_stock, min_stock_alert, package_type
      FROM products
      WHERE is_active = 1 AND current_stock <= min_stock_alert
      ORDER BY current_stock ASC
    `).all();

    // Sales summary (Today & All time & This month)
    const todayStr = new Date().toISOString().split('T')[0];
    const monthPrefix = todayStr.substring(0, 7); // 'YYYY-MM'

    const todaySales = db.prepare(`
      SELECT 
        COUNT(*) as count,
        COALESCE(SUM(total_amount), 0) as total,
        COALESCE(SUM(amount_paid), 0) as collected,
        COALESCE(SUM(balance_due), 0) as credit_extended
      FROM sales
      WHERE sale_date = ?
    `).get(todayStr);

    const monthSales = db.prepare(`
      SELECT 
        COUNT(*) as count,
        COALESCE(SUM(total_amount), 0) as total,
        COALESCE(SUM(amount_paid), 0) as collected
      FROM sales
      WHERE sale_date LIKE ?
    `).get(`${monthPrefix}%`);

    // Total outstanding debtor balances
    const debtorSummary = db.prepare(`
      SELECT 
        COUNT(*) as debtors_count,
        COALESCE(SUM(current_balance), 0) as total_debt
      FROM customers
      WHERE current_balance > 0
    `).get();

    // Total expenses this month & today
    const monthExpenses = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total
      FROM expenses
      WHERE expense_date LIKE ?
    `).get(`${monthPrefix}%`);

    const todayExpenses = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total
      FROM expenses
      WHERE expense_date = ?
    `).get(todayStr);

    // Total wages this month & today
    const monthWages = db.prepare(`
      SELECT COALESCE(SUM(net_amount_paid), 0) as total
      FROM wage_payments
      WHERE payment_date LIKE ?
    `).get(`${monthPrefix}%`);

    const todayWages = db.prepare(`
      SELECT COALESCE(SUM(net_amount_paid), 0) as total
      FROM wage_payments
      WHERE payment_date = ?
    `).get(todayStr);

    // Today & Month COGS (Raw grain / stock cost)
    const todayCogs = db.prepare(`
      SELECT COALESCE(SUM(si.cost_price * si.quantity), 0) as total
      FROM sale_items si
      JOIN sales s ON si.sale_id = s.id
      WHERE s.sale_date = ?
    `).get(todayStr);

    const monthCogs = db.prepare(`
      SELECT COALESCE(SUM(si.cost_price * si.quantity), 0) as total
      FROM sale_items si
      JOIN sales s ON si.sale_id = s.id
      WHERE s.sale_date LIKE ?
    `).get(`${monthPrefix}%`);

    // Production today
    const todayProduction = db.prepare(`
      SELECT 
        COUNT(*) as batches_count,
        COALESCE(SUM(maize_consumed_kg), 0) as maize_consumed_kg,
        COALESCE(SUM(flour_total_weight_kg), 0) as flour_kg,
        COALESCE(SUM(bran_total_weight_kg), 0) as bran_kg,
        COALESCE(SUM(waste_weight_kg), 0) as waste_kg
      FROM production_batches
      WHERE production_date = ?
    `).get(todayStr);

    const todayFlourPackets = db.prepare(`
      SELECT 
        p.name,
        p.package_type,
        COALESCE(SUM(bo.quantity_produced), 0) as quantity
      FROM batch_outputs bo
      JOIN production_batches pb ON bo.batch_id = pb.id
      JOIN products p ON bo.product_id = p.id
      WHERE pb.production_date = ?
      GROUP BY bo.product_id
    `).all(todayStr);

    // Financial profit calculations
    const todayTotalCosts = todayCogs.total + todayExpenses.total + todayWages.total;
    const todayNetProfit = todaySales.total - todayTotalCosts;
    const todayGrossProfit = todaySales.total - todayCogs.total;

    const monthTotalCosts = monthCogs.total + monthExpenses.total + monthWages.total;
    const monthNetProfit = monthSales.total - monthTotalCosts;
    const monthGrossProfit = monthSales.total - monthCogs.total;
    const monthNetMargin = monthSales.total > 0 ? parseFloat(((monthNetProfit / monthSales.total) * 100).toFixed(1)) : 0;

    // Daily Profit & Loss Trend (last 14 calendar days)
    const trendDays = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      trendDays.push(d.toISOString().split('T')[0]);
    }
    const startDateTrend = trendDays[0];

    const salesByDate = db.prepare(`
      SELECT 
        sale_date,
        COALESCE(SUM(total_amount), 0) as revenue,
        COALESCE(SUM(amount_paid), 0) as collected
      FROM sales
      WHERE sale_date >= ?
      GROUP BY sale_date
    `).all(startDateTrend);

    const cogsByDate = db.prepare(`
      SELECT 
        s.sale_date,
        COALESCE(SUM(si.cost_price * si.quantity), 0) as cogs
      FROM sale_items si
      JOIN sales s ON si.sale_id = s.id
      WHERE s.sale_date >= ?
      GROUP BY s.sale_date
    `).all(startDateTrend);

    const expensesByDate = db.prepare(`
      SELECT 
        expense_date,
        COALESCE(SUM(amount), 0) as total
      FROM expenses
      WHERE expense_date >= ?
      GROUP BY expense_date
    `).all(startDateTrend);

    const wagesByDate = db.prepare(`
      SELECT 
        payment_date,
        COALESCE(SUM(net_amount_paid), 0) as total
      FROM wage_payments
      WHERE payment_date >= ?
      GROUP BY payment_date
    `).all(startDateTrend);

    const salesMap = new Map(salesByDate.map(x => [x.sale_date, x]));
    const cogsMap = new Map(cogsByDate.map(x => [x.sale_date, x.cogs]));
    const expMap = new Map(expensesByDate.map(x => [x.expense_date, x.total]));
    const wageMap = new Map(wagesByDate.map(x => [x.payment_date, x.total]));

    const pnlTrend = trendDays.map(dateStr => {
      const s = salesMap.get(dateStr);
      const revenue = s ? s.revenue : 0;
      const collected = s ? s.collected : 0;
      const cogs = cogsMap.get(dateStr) || 0;
      const exp = (expMap.get(dateStr) || 0) + (wageMap.get(dateStr) || 0);
      const netProfit = revenue - (cogs + exp);
      
      const dObj = new Date(dateStr + 'T00:00:00');
      const label = dObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

      return {
        date: dateStr,
        label,
        revenue,
        collected,
        cogs,
        expenses: exp,
        grossProfit: revenue - cogs,
        netProfit
      };
    });

    // End-of-Day (EOD) Operations Summary
    const endOfDay = {
      date: todayStr,
      formattedDate: new Date().toLocaleDateString('en-KE', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' }),
      // 1. Maize
      maizeBagsAvailable: maizeStock.currentMaizeBags,
      maizeKgAvailable: maizeStock.currentMaizeKg,
      maizeStockValue: maizeStock.maizeStockValue,
      // 2. Flour Produced & In Store
      flourProducedTodayKg: todayProduction.flour_kg,
      branProducedTodayKg: todayProduction.bran_kg,
      todayBatchesCount: todayProduction.batches_count,
      todayFlourPackets,
      totalFlourKgInStock: finishedStock.total_flour_kg_in_stock,
      totalFlourUnitsInStock: finishedStock.total_units,
      // 3. Sales & Realized Cash
      todaySalesCount: todaySales.count,
      todayRevenue: todaySales.total,
      todayCashCollected: todaySales.collected,
      todayCreditExtended: todaySales.credit_extended,
      // 4. Financials
      todayNetProfit,
      todayGrossProfit,
      todayCogs: todayCogs.total,
      todayExpenses: todayExpenses.total + todayWages.total,
      // 5. Pending Things
      pendingDebtorsCount: debtorSummary.debtors_count,
      totalPendingCustomerDebt: debtorSummary.total_debt,
      pendingSupplierPayables: maizeStock.supplierDebt,
      lowStockAlertsCount: lowStockAlerts.length,
      todayUnsettledCredit: todaySales.credit_extended
    };

    // Financial KPI Highlights
    const financialSummary = {
      todayNetProfit,
      todayGrossProfit,
      todayRevenue: todaySales.total,
      todayTotalCosts,
      monthNetProfit,
      monthGrossProfit,
      monthRevenue: monthSales.total,
      monthTotalCosts,
      monthNetMargin
    };

    // Recent 5 sales
    const recentSales = db.prepare(`
      SELECT id, invoice_number, sale_date, customer_name, total_amount, amount_paid, payment_method, payment_status, created_at
      FROM sales
      ORDER BY id DESC
      LIMIT 6
    `).all();

    // Recent 5 production runs
    const recentBatches = db.prepare(`
      SELECT id, batch_number, production_date, miller_name, maize_consumed_kg, flour_total_weight_kg, bran_total_weight_kg, extraction_rate_percent
      FROM production_batches
      ORDER BY id DESC
      LIMIT 5
    `).all();

    res.json({
      success: true,
      data: {
        maizeStock,
        finishedStock,
        lowStockAlerts,
        todaySales,
        monthSales,
        debtorSummary,
        monthExpenses: monthExpenses.total,
        monthWages: monthWages.total,
        recentSales,
        recentBatches,
        // Enriched Profit/Loss & End-of-Day Data
        pnlTrend,
        endOfDay,
        financialSummary
      }
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------
// 2. RAW MAIZE PURCHASES & STOCK
// ----------------------------------------------------
app.get('/api/maize-purchases', (req, res) => {
  try {
    const purchases = db.prepare(`
      SELECT * FROM maize_purchases ORDER BY purchase_date DESC, id DESC
    `).all();
    const stockSummary = getMaizeStockSummary();
    res.json({ success: true, purchases, stockSummary });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/maize-purchases', (req, res) => {
  try {
    const {
      purchase_date,
      supplier_name,
      supplier_phone,
      bags_count,
      weight_per_bag_kg = 90,
      moisture_content,
      price_per_bag,
      transport_cost = 0,
      other_costs = 0,
      amount_paid = 0,
      payment_method = 'Cash',
      notes = ''
    } = req.body;

    const bags = parseFloat(bags_count) || 0;
    const bagWeight = parseFloat(weight_per_bag_kg) || 90;
    const totalWeight = bags * bagWeight;
    const bagPrice = parseFloat(price_per_bag) || 0;
    const transport = parseFloat(transport_cost) || 0;
    const other = parseFloat(other_costs) || 0;
    const totalCost = (bags * bagPrice) + transport + other;
    const costPerKg = totalWeight > 0 ? (totalCost / totalWeight) : 0;
    const paid = parseFloat(amount_paid) || 0;

    let payment_status = 'PAID';
    if (paid <= 0) {
      payment_status = 'CREDIT';
    } else if (paid < totalCost) {
      payment_status = 'PARTIAL';
    }

    const insert = db.prepare(`
      INSERT INTO maize_purchases (
        purchase_date, supplier_name, supplier_phone, bags_count, weight_per_bag_kg,
        total_weight_kg, moisture_content, price_per_bag, transport_cost, other_costs,
        total_cost, cost_per_kg, payment_status, amount_paid, payment_method, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = insert.run(
      purchase_date || new Date().toISOString().split('T')[0],
      supplier_name,
      supplier_phone || '',
      bags,
      bagWeight,
      totalWeight,
      moisture_content ? parseFloat(moisture_content) : null,
      bagPrice,
      transport,
      other,
      totalCost,
      costPerKg,
      payment_status,
      paid,
      payment_method,
      notes
    );

    res.json({ success: true, id: result.lastInsertRowid, message: 'Maize purchase recorded successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------
// 3. PRODUCTION / MILLING RUNS
// ----------------------------------------------------
app.get('/api/production', (req, res) => {
  try {
    const batches = db.prepare(`
      SELECT * FROM production_batches ORDER BY production_date DESC, id DESC
    `).all();

    const getOutputs = db.prepare(`
      SELECT bo.*, p.name as product_name, p.category, p.package_type
      FROM batch_outputs bo
      JOIN products p ON bo.product_id = p.id
      WHERE bo.batch_id = ?
    `);

    const batchesWithOutputs = batches.map(b => ({
      ...b,
      outputs: getOutputs.all(b.id)
    }));

    const stockSummary = getMaizeStockSummary();
    res.json({ success: true, batches: batchesWithOutputs, stockSummary });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/production', (req, res) => {
  const executeBatch = db.transaction((data) => {
    const {
      batch_number,
      production_date,
      miller_name,
      maize_consumed_kg,
      milling_hours = 0,
      electricity_units = 0,
      labor_cost = 0,
      outputs = [], // [{ product_id, quantity_produced }]
      notes = ''
    } = data;

    const consumedKg = parseFloat(maize_consumed_kg) || 0;
    if (consumedKg <= 0) {
      throw new Error('Maize consumed must be greater than 0 kg');
    }

    // Verify raw maize stock balance
    const stockSummary = getMaizeStockSummary();
    if (consumedKg > stockSummary.currentMaizeKg) {
      throw new Error(`Insufficient raw maize in store. Available: ${stockSummary.currentMaizeKg} kg, requested: ${consumedKg} kg`);
    }

    const maizeCostPerKg = stockSummary.avgCostPerKg || 36.5;
    const totalMaizeCost = consumedKg * maizeCostPerKg;

    // Calculate outputs weight
    let flourTotalWeight = 0;
    let branTotalWeight = 0;

    const getProduct = db.prepare('SELECT id, name, category, unit_size_kg FROM products WHERE id = ?');
    const updateProductStock = db.prepare('UPDATE products SET current_stock = current_stock + ? WHERE id = ?');

    const preparedOutputs = [];

    for (const item of outputs) {
      const prod = getProduct.get(item.product_id);
      if (!prod) continue;

      const qty = parseFloat(item.quantity_produced) || 0;
      if (qty <= 0) continue;

      const totalItemWeight = qty * prod.unit_size_kg;
      if (prod.category === 'FLOUR') {
        flourTotalWeight += totalItemWeight;
      } else if (prod.category === 'BY_PRODUCT') {
        branTotalWeight += totalItemWeight;
      }

      preparedOutputs.push({
        product_id: prod.id,
        quantity_produced: qty,
        unit_weight_kg: prod.unit_size_kg,
        total_weight_kg: totalItemWeight
      });
    }

    const totalProductOutputKg = flourTotalWeight + branTotalWeight;
    const wasteWeight = Math.max(0, consumedKg - totalProductOutputKg);
    const extractionRate = consumedKg > 0 ? ((flourTotalWeight / consumedKg) * 100) : 0;

    // Generate batch number if empty
    const bNumber = batch_number || `BATCH-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`;

    const insertBatch = db.prepare(`
      INSERT INTO production_batches (
        batch_number, production_date, miller_name, maize_consumed_kg, maize_cost_per_kg,
        total_maize_cost, milling_hours, electricity_units, labor_cost, flour_total_weight_kg,
        bran_total_weight_kg, waste_weight_kg, extraction_rate_percent, status, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const batchResult = insertBatch.run(
      bNumber,
      production_date || new Date().toISOString().split('T')[0],
      miller_name || 'Head Miller',
      consumedKg,
      maizeCostPerKg,
      totalMaizeCost,
      parseFloat(milling_hours) || 0,
      parseFloat(electricity_units) || 0,
      parseFloat(labor_cost) || 0,
      flourTotalWeight,
      branTotalWeight,
      wasteWeight,
      parseFloat(extractionRate.toFixed(2)),
      'COMPLETED',
      notes
    );

    const batchId = batchResult.lastInsertRowid;

    // Insert outputs and increment product inventory
    const insertOutput = db.prepare(`
      INSERT INTO batch_outputs (batch_id, product_id, quantity_produced, unit_weight_kg, total_weight_kg)
      VALUES (?, ?, ?, ?, ?)
    `);

    for (const out of preparedOutputs) {
      insertOutput.run(batchId, out.product_id, out.quantity_produced, out.unit_weight_kg, out.total_weight_kg);
      updateProductStock.run(out.quantity_produced, out.product_id);
    }

    return {
      batchId,
      batchNumber: bNumber,
      flourTotalWeight,
      branTotalWeight,
      wasteWeight,
      extractionRate: extractionRate.toFixed(2)
    };
  });

  try {
    const result = executeBatch(req.body);
    res.json({ success: true, data: result, message: 'Production batch recorded and stock updated!' });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------
// 4. PRODUCTS & FINISHED STOCK
// ----------------------------------------------------
app.get('/api/products', (req, res) => {
  try {
    const products = db.prepare(`
      SELECT * FROM products ORDER BY category ASC, unit_size_kg ASC, name ASC
    `).all();
    res.json({ success: true, products });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/products', (req, res) => {
  try {
    const {
      name,
      category,
      sku,
      unit_size_kg,
      package_type,
      current_stock = 0,
      min_stock_alert = 10,
      cost_price = 0,
      selling_price,
      wholesale_price = 0
    } = req.body;

    const insert = db.prepare(`
      INSERT INTO products (name, category, sku, unit_size_kg, package_type, current_stock, min_stock_alert, cost_price, selling_price, wholesale_price)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = insert.run(
      name,
      category,
      sku || `MW-${Date.now().toString().slice(-6)}`,
      parseFloat(unit_size_kg) || 1,
      package_type || 'Packet',
      parseFloat(current_stock) || 0,
      parseFloat(min_stock_alert) || 10,
      parseFloat(cost_price) || 0,
      parseFloat(selling_price) || 0,
      parseFloat(wholesale_price) || 0
    );

    res.json({ success: true, id: result.lastInsertRowid, message: 'Product created successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.put('/api/products/:id', (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      category,
      sku,
      unit_size_kg,
      package_type,
      current_stock,
      min_stock_alert,
      cost_price,
      selling_price,
      wholesale_price,
      is_active
    } = req.body;

    const update = db.prepare(`
      UPDATE products SET
        name = ?, category = ?, sku = ?, unit_size_kg = ?, package_type = ?,
        current_stock = ?, min_stock_alert = ?, cost_price = ?, selling_price = ?,
        wholesale_price = ?, is_active = ?
      WHERE id = ?
    `);

    update.run(
      name,
      category,
      sku,
      parseFloat(unit_size_kg),
      package_type,
      parseFloat(current_stock),
      parseFloat(min_stock_alert),
      parseFloat(cost_price),
      parseFloat(selling_price),
      parseFloat(wholesale_price),
      is_active !== undefined ? is_active : 1,
      id
    );

    res.json({ success: true, message: 'Product updated successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Stock Adjustment API (Audit, damaged bags, etc.)
app.post('/api/products/adjust-stock', (req, res) => {
  const executeAdjustment = db.transaction((data) => {
    const {
      adjustment_type, // 'RAW_MAIZE' or 'FINISHED_PRODUCT'
      product_id,
      quantity, // positive to increase, negative to decrease
      reason,
      adjusted_by = 'Store Manager',
      adjustment_date = new Date().toISOString().split('T')[0]
    } = data;

    const qty = parseFloat(quantity);
    if (!qty) throw new Error('Quantity must not be zero');

    if (adjustment_type === 'FINISHED_PRODUCT') {
      const prod = db.prepare('SELECT current_stock FROM products WHERE id = ?').get(product_id);
      if (!prod) throw new Error('Product not found');
      if (prod.current_stock + qty < 0) {
        throw new Error(`Cannot reduce stock below 0. Current: ${prod.current_stock}`);
      }
      db.prepare('UPDATE products SET current_stock = current_stock + ? WHERE id = ?').run(qty, product_id);
    }

    const insert = db.prepare(`
      INSERT INTO stock_adjustments (adjustment_type, product_id, quantity, reason, adjusted_by, adjustment_date)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    insert.run(adjustment_type, product_id || null, qty, reason || '', adjusted_by, adjustment_date);

    return { success: true };
  });

  try {
    executeAdjustment(req.body);
    res.json({ success: true, message: 'Stock adjustment saved' });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------
// 5. SALES & POS API
// ----------------------------------------------------
app.get('/api/sales', (req, res) => {
  try {
    const { start_date, end_date, payment_status, customer_id } = req.query;
    let query = `SELECT * FROM sales WHERE 1=1`;
    const params = [];

    if (start_date) {
      query += ` AND sale_date >= ?`;
      params.push(start_date);
    }
    if (end_date) {
      query += ` AND sale_date <= ?`;
      params.push(end_date);
    }
    if (payment_status) {
      query += ` AND payment_status = ?`;
      params.push(payment_status);
    }
    if (customer_id) {
      query += ` AND customer_id = ?`;
      params.push(customer_id);
    }

    query += ` ORDER BY sale_date DESC, id DESC LIMIT 200`;
    const sales = db.prepare(query).all(...params);

    const getItems = db.prepare(`SELECT * FROM sale_items WHERE sale_id = ?`);
    const fullSales = sales.map(s => ({
      ...s,
      items: getItems.all(s.id)
    }));

    res.json({ success: true, sales: fullSales });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/sales/:id', (req, res) => {
  try {
    const sale = db.prepare('SELECT * FROM sales WHERE id = ?').get(req.params.id);
    if (!sale) return res.status(404).json({ success: false, error: 'Sale not found' });
    const items = db.prepare('SELECT * FROM sale_items WHERE sale_id = ?').all(sale.id);
    res.json({ success: true, sale: { ...sale, items } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/sales', (req, res) => {
  const executeSale = db.transaction((saleData) => {
    const {
      customer_id = null,
      customer_name = 'Walk-in Customer',
      items = [], // [{ product_id, quantity, unit_price }]
      discount = 0,
      tax = 0,
      payment_method = 'CASH',
      payment_reference = '',
      amount_paid = 0,
      sales_channel = 'COUNTER',
      served_by = 'Cashier',
      notes = '',
      sale_date = new Date().toISOString().split('T')[0]
    } = saleData;

    if (!items || items.length === 0) {
      throw new Error('Sale must contain at least one item');
    }

    // Verify stock and calculate subtotal
    let subtotal = 0;
    const itemsToInsert = [];
    const getProduct = db.prepare('SELECT * FROM products WHERE id = ?');
    const updateProductStock = db.prepare('UPDATE products SET current_stock = current_stock - ? WHERE id = ?');

    for (const item of items) {
      const prod = getProduct.get(item.product_id);
      if (!prod) throw new Error(`Product ID ${item.product_id} not found`);

      const qty = parseFloat(item.quantity) || 0;
      if (qty <= 0) throw new Error(`Invalid quantity for ${prod.name}`);

      if (prod.current_stock < qty) {
        throw new Error(`Insufficient stock for "${prod.name}". Available: ${prod.current_stock}, Requested: ${qty}`);
      }

      const unitPrice = parseFloat(item.unit_price !== undefined ? item.unit_price : prod.selling_price);
      const costPrice = prod.cost_price || 0;
      const itemTotal = qty * unitPrice;
      const itemProfit = (unitPrice - costPrice) * qty;

      subtotal += itemTotal;

      itemsToInsert.push({
        product_id: prod.id,
        product_name: prod.name,
        quantity: qty,
        unit_price: unitPrice,
        cost_price: costPrice,
        total_price: itemTotal,
        total_profit: itemProfit
      });
    }

    const disc = parseFloat(discount) || 0;
    const tx = parseFloat(tax) || 0;
    const totalAmount = Math.max(0, subtotal - disc + tx);
    const paid = parseFloat(amount_paid) || 0;
    const balanceDue = Math.max(0, totalAmount - paid);

    let payment_status = 'PAID';
    if (paid <= 0) {
      payment_status = 'CREDIT';
    } else if (paid < totalAmount) {
      payment_status = 'PARTIAL';
    }

    // Generate unique invoice number: INV-YYYYMMDD-XXXX
    const dateCode = sale_date.replace(/-/g, '');
    const countToday = db.prepare('SELECT COUNT(*) as count FROM sales WHERE sale_date = ?').get(sale_date).count;
    const invoiceNumber = `INV-${dateCode}-${String(countToday + 1).padStart(4, '0')}`;

    const insertSale = db.prepare(`
      INSERT INTO sales (
        invoice_number, sale_date, customer_id, customer_name, subtotal, discount, tax,
        total_amount, amount_paid, balance_due, payment_method, payment_reference,
        payment_status, sales_channel, served_by, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const saleResult = insertSale.run(
      invoiceNumber,
      sale_date,
      customer_id ? parseInt(customer_id) : null,
      customer_name,
      subtotal,
      disc,
      tx,
      totalAmount,
      paid,
      balanceDue,
      payment_method,
      payment_reference,
      payment_status,
      sales_channel,
      served_by,
      notes
    );

    const saleId = saleResult.lastInsertRowid;

    // Insert sale line items and decrement product stocks
    const insertItem = db.prepare(`
      INSERT INTO sale_items (
        sale_id, product_id, product_name, quantity, unit_price, cost_price, total_price, total_profit
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const item of itemsToInsert) {
      insertItem.run(
        saleId,
        item.product_id,
        item.product_name,
        item.quantity,
        item.unit_price,
        item.cost_price,
        item.total_price,
        item.total_profit
      );
      updateProductStock.run(item.quantity, item.product_id);
    }

    // If credit / partial and customer is selected, update customer balance
    if (customer_id && balanceDue > 0) {
      db.prepare('UPDATE customers SET current_balance = current_balance + ? WHERE id = ?').run(balanceDue, customer_id);
    }

    return {
      saleId,
      invoiceNumber,
      totalAmount,
      amountPaid: paid,
      balanceDue,
      paymentStatus: payment_status
    };
  });

  try {
    const result = executeSale(req.body);
    res.json({ success: true, data: result, message: 'Sale recorded successfully!' });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------
// 6. CUSTOMERS & DEBT COLLECTION
// ----------------------------------------------------
app.get('/api/customers', (req, res) => {
  try {
    const customers = db.prepare(`
      SELECT c.*, 
        (SELECT COUNT(*) FROM sales s WHERE s.customer_id = c.id) as total_orders,
        (SELECT COALESCE(SUM(total_amount), 0) FROM sales s WHERE s.customer_id = c.id) as lifetime_spend
      FROM customers c
      ORDER BY c.current_balance DESC, c.name ASC
    `).all();
    res.json({ success: true, customers });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/customers', (req, res) => {
  try {
    const { name, phone, customer_type = 'RETAIL', credit_limit = 0, address = '', notes = '' } = req.body;
    const insert = db.prepare(`
      INSERT INTO customers (name, phone, customer_type, credit_limit, address, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const result = insert.run(name, phone || '', customer_type, parseFloat(credit_limit) || 0, address, notes);
    res.json({ success: true, id: result.lastInsertRowid, message: 'Customer added successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Record customer debt settlement payment
app.post('/api/customers/:id/payments', (req, res) => {
  const executePayment = db.transaction((data) => {
    const customerId = parseInt(req.params.id);
    const { amount, payment_method = 'CASH', reference = '', notes = '', payment_date = new Date().toISOString().split('T')[0] } = data;

    const payAmount = parseFloat(amount);
    if (!payAmount || payAmount <= 0) throw new Error('Payment amount must be greater than 0');

    const customer = db.prepare('SELECT current_balance, name FROM customers WHERE id = ?').get(customerId);
    if (!customer) throw new Error('Customer not found');

    const insertPayment = db.prepare(`
      INSERT INTO customer_payments (customer_id, payment_date, amount, payment_method, reference, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    insertPayment.run(customerId, payment_date, payAmount, payment_method, reference, notes);

    // Reduce customer balance
    db.prepare('UPDATE customers SET current_balance = MAX(0, current_balance - ?) WHERE id = ?').run(payAmount, customerId);

    return { newBalance: Math.max(0, customer.current_balance - payAmount) };
  });

  try {
    const result = executePayment(req.body);
    res.json({ success: true, message: 'Payment recorded and balance updated', data: result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------
// 7. EMPLOYEES & WAGES
// ----------------------------------------------------
app.get('/api/employees', (req, res) => {
  try {
    const employees = db.prepare(`SELECT * FROM employees ORDER BY status ASC, name ASC`).all();
    res.json({ success: true, employees });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/employees', (req, res) => {
  try {
    const { name, phone, role, wage_type, base_rate, status = 'ACTIVE' } = req.body;
    const insert = db.prepare(`
      INSERT INTO employees (name, phone, role, wage_type, base_rate, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const result = insert.run(name, phone || '', role, wage_type, parseFloat(base_rate) || 0, status);
    res.json({ success: true, id: result.lastInsertRowid, message: 'Employee added successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/wages', (req, res) => {
  try {
    const wages = db.prepare(`
      SELECT w.*, e.role, e.wage_type
      FROM wage_payments w
      JOIN employees e ON w.employee_id = e.id
      ORDER BY w.payment_date DESC, w.id DESC
    `).all();
    res.json({ success: true, wages });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/wages', (req, res) => {
  try {
    const {
      employee_id,
      payment_date = new Date().toISOString().split('T')[0],
      period_start,
      period_end,
      days_worked = 0,
      bags_handled = 0,
      gross_amount,
      advances_deducted = 0,
      payment_method = 'CASH',
      reference = '',
      notes = ''
    } = req.body;

    const emp = db.prepare('SELECT name FROM employees WHERE id = ?').get(employee_id);
    if (!emp) return res.status(404).json({ success: false, error: 'Employee not found' });

    const gross = parseFloat(gross_amount) || 0;
    const advances = parseFloat(advances_deducted) || 0;
    const netPaid = Math.max(0, gross - advances);

    const insert = db.prepare(`
      INSERT INTO wage_payments (
        employee_id, employee_name, payment_date, period_start, period_end,
        days_worked, bags_handled, gross_amount, advances_deducted, net_amount_paid,
        payment_method, reference, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = insert.run(
      employee_id,
      emp.name,
      payment_date,
      period_start || null,
      period_end || null,
      parseFloat(days_worked) || 0,
      parseFloat(bags_handled) || 0,
      gross,
      advances,
      netPaid,
      payment_method,
      reference,
      notes
    );

    res.json({ success: true, id: result.lastInsertRowid, message: 'Wage payment recorded successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------
// 8. OPERATING EXPENSES
// ----------------------------------------------------
app.get('/api/expenses', (req, res) => {
  try {
    const expenses = db.prepare(`SELECT * FROM expenses ORDER BY expense_date DESC, id DESC`).all();
    res.json({ success: true, expenses });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/expenses', (req, res) => {
  try {
    const {
      expense_date = new Date().toISOString().split('T')[0],
      category,
      title,
      amount,
      payment_method = 'CASH',
      reference = '',
      paid_to = '',
      notes = ''
    } = req.body;

    const amt = parseFloat(amount) || 0;
    if (amt <= 0) return res.status(400).json({ success: false, error: 'Amount must be greater than 0' });

    const insert = db.prepare(`
      INSERT INTO expenses (expense_date, category, title, amount, payment_method, reference, paid_to, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = insert.run(expense_date, category, title, amt, payment_method, reference, paid_to, notes);
    res.json({ success: true, id: result.lastInsertRowid, message: 'Expense recorded successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.delete('/api/expenses/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM expenses WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'Expense deleted' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------
// 9. FINANCIAL STATEMENTS & REPORTS
// ----------------------------------------------------
app.get('/api/reports/financials', (req, res) => {
  try {
    const { start_date, end_date } = req.query;
    let dateFilter = '';
    const params = [];

    if (start_date && end_date) {
      dateFilter = ' AND sale_date BETWEEN ? AND ?';
      params.push(start_date, end_date);
    }

    // A. REVENUES
    const salesQuery = `
      SELECT 
        COALESCE(SUM(total_amount), 0) as gross_sales,
        COALESCE(SUM(discount), 0) as total_discounts,
        COALESCE(SUM(amount_paid), 0) as cash_collected,
        COALESCE(SUM(balance_due), 0) as uncollected_credit
      FROM sales
      WHERE 1=1 ${dateFilter}
    `;
    const salesSummary = db.prepare(salesQuery).get(...params);

    // Sales by category
    let itemDateFilter = '';
    const itemParams = [];
    if (start_date && end_date) {
      itemDateFilter = ' AND s.sale_date BETWEEN ? AND ?';
      itemParams.push(start_date, end_date);
    }
    const salesByCategory = db.prepare(`
      SELECT 
        p.category,
        COALESCE(SUM(si.total_price), 0) as category_revenue,
        COALESCE(SUM(si.quantity), 0) as units_sold,
        COALESCE(SUM(si.cost_price * si.quantity), 0) as category_cogs
      FROM sale_items si
      JOIN sales s ON si.sale_id = s.id
      JOIN products p ON si.product_id = p.id
      WHERE 1=1 ${itemDateFilter}
      GROUP BY p.category
    `).all(...itemParams);

    // B. COST OF GOODS SOLD (COGS)
    const cogsQuery = `
      SELECT 
        COALESCE(SUM(si.cost_price * si.quantity), 0) as total_cogs
      FROM sale_items si
      JOIN sales s ON si.sale_id = s.id
      WHERE 1=1 ${itemDateFilter}
    `;
    const cogsSummary = db.prepare(cogsQuery).get(...itemParams);

    // C. WAGES
    let wageDateFilter = '';
    const wageParams = [];
    if (start_date && end_date) {
      wageDateFilter = ' WHERE payment_date BETWEEN ? AND ?';
      wageParams.push(start_date, end_date);
    }
    const wagesSummary = db.prepare(`
      SELECT COALESCE(SUM(net_amount_paid), 0) as total_wages
      FROM wage_payments ${wageDateFilter}
    `).get(...wageParams);

    // D. OPERATING EXPENSES BY CATEGORY
    let expDateFilter = '';
    const expParams = [];
    if (start_date && end_date) {
      expDateFilter = ' WHERE expense_date BETWEEN ? AND ?';
      expParams.push(start_date, end_date);
    }
    const expensesByCategory = db.prepare(`
      SELECT 
        category,
        COALESCE(SUM(amount), 0) as total_amount
      FROM expenses ${expDateFilter}
      GROUP BY category
    `).all(...expParams);

    const totalOtherExpenses = expensesByCategory.reduce((sum, item) => sum + item.total_amount, 0);

    // Net Calculations
    const revenue = salesSummary.gross_sales;
    const cogs = cogsSummary.total_cogs;
    const grossProfit = revenue - cogs;
    const totalOperatingExpenses = wagesSummary.total_wages + totalOtherExpenses;
    const netProfit = grossProfit - totalOperatingExpenses;
    const netProfitMargin = revenue > 0 ? ((netProfit / revenue) * 100).toFixed(1) : 0;

    // E. BALANCE SHEET SNAPSHOT
    const maizeStock = getMaizeStockSummary();
    const inventoryValuation = db.prepare(`
      SELECT 
        COALESCE(SUM(current_stock * cost_price), 0) as finished_goods_cost_value,
        COALESCE(SUM(current_stock * selling_price), 0) as finished_goods_market_value
      FROM products
      WHERE is_active = 1
    `).get();

    const debtors = db.prepare(`
      SELECT COALESCE(SUM(current_balance), 0) as accounts_receivable FROM customers
    `).get();

    res.json({
      success: true,
      data: {
        pnl: {
          revenue,
          salesSummary,
          salesByCategory,
          cogs,
          grossProfit,
          wages: wagesSummary.total_wages,
          expensesByCategory,
          totalOtherExpenses,
          totalOperatingExpenses,
          netProfit,
          netProfitMargin
        },
        balanceSheet: {
          cashCollected: salesSummary.cash_collected,
          accountsReceivable: debtors.accounts_receivable,
          rawMaizeStockValue: maizeStock.maizeStockValue,
          rawMaizeStockKg: maizeStock.currentMaizeKg,
          finishedGoodsStockValue: inventoryValuation.finished_goods_cost_value,
          totalCurrentAssets: salesSummary.cash_collected + debtors.accounts_receivable + maizeStock.maizeStockValue + inventoryValuation.finished_goods_cost_value,
          accountsPayableToSuppliers: maizeStock.supplierDebt,
          netBusinessEquity: (salesSummary.cash_collected + debtors.accounts_receivable + maizeStock.maizeStockValue + inventoryValuation.finished_goods_cost_value) - maizeStock.supplierDebt
        }
      }
    });
  } catch (err) {
    console.error('Reports error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Production Extraction & Yield Analysis Report
app.get('/api/reports/production-yield', (req, res) => {
  try {
    const yieldSummary = db.prepare(`
      SELECT 
        COUNT(*) as total_batches,
        COALESCE(SUM(maize_consumed_kg), 0) as total_maize_consumed_kg,
        COALESCE(SUM(flour_total_weight_kg), 0) as total_flour_kg,
        COALESCE(SUM(bran_total_weight_kg), 0) as total_bran_kg,
        COALESCE(SUM(waste_weight_kg), 0) as total_waste_kg,
        COALESCE(AVG(extraction_rate_percent), 0) as avg_extraction_rate,
        COALESCE(SUM(electricity_units), 0) as total_power_units,
        COALESCE(SUM(labor_cost), 0) as total_labor_cost
      FROM production_batches
    `).get();

    const batches = db.prepare(`
      SELECT 
        id, batch_number, production_date, miller_name, maize_consumed_kg,
        flour_total_weight_kg, bran_total_weight_kg, waste_weight_kg, extraction_rate_percent
      FROM production_batches
      ORDER BY production_date DESC
      LIMIT 20
    `).all();

    res.json({
      success: true,
      data: {
        summary: yieldSummary,
        batches
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------
// 10. BUSINESS SETTINGS & ADMIN AUTH API
// ----------------------------------------------------
app.get('/api/settings', (req, res) => {
  try {
    const rows = db.prepare('SELECT key, value FROM settings').all();
    const settings = {};
    rows.forEach(r => {
      if (r.key === 'admin_pin') {
        settings['has_admin_pin'] = Boolean(r.value);
      } else {
        settings[r.key] = r.value;
      }
    });
    res.json({ success: true, settings });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/admin/verify', (req, res) => {
  try {
    const { pin } = req.body;
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get('admin_pin');
    const storedPin = row ? row.value : '1234';

    if (String(pin).trim() === String(storedPin).trim()) {
      res.json({ success: true, authorized: true, message: 'Admin verified successfully' });
    } else {
      res.status(401).json({ success: false, authorized: false, error: 'Incorrect Admin PIN. Please check and try again.' });
    }
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/admin/change-pin', (req, res) => {
  try {
    const { currentPin, newPin } = req.body;
    if (!newPin || String(newPin).trim().length < 4) {
      return res.status(400).json({ success: false, error: 'New PIN must be at least 4 digits.' });
    }

    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get('admin_pin');
    const storedPin = row ? row.value : '1234';

    if (String(currentPin).trim() !== String(storedPin).trim()) {
      return res.status(401).json({ success: false, error: 'Current Admin PIN is incorrect.' });
    }

    db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('admin_pin', String(newPin).trim());
    res.json({ success: true, message: 'Admin PIN updated successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/settings', (req, res) => {
  try {
    const setSetting = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
    for (const [key, value] of Object.entries(req.body)) {
      if (key !== 'admin_pin' && key !== 'has_admin_pin') {
        setSetting.run(key, String(value));
      }
    }
    res.json({ success: true, message: 'Settings saved successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Serve frontend in production if built
const clientDist = path.resolve(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDist));

// Fallback for SPA routing in Express 5
app.use((req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'Endpoint not found' });
  }
  res.sendFile(path.join(clientDist, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`MWEMA Flour POS & ERP Server running on port ${PORT}`);
});

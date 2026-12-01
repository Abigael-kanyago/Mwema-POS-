const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.resolve(__dirname, '..', 'mwema.db');
const db = new Database(dbPath);

// Enable foreign keys and WAL mode for high performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initDb() {
  db.exec(`
    -- Business Settings
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );

    -- Products (Finished flour packages & by-products)
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('FLOUR', 'BY_PRODUCT', 'PACKAGING', 'RAW_GRAIN')),
      sku TEXT UNIQUE,
      unit_size_kg REAL NOT NULL,
      package_type TEXT NOT NULL, -- 'Bale (12x2kg)', 'Bag (50kg)', 'Packet (2kg)', etc.
      current_stock REAL DEFAULT 0,
      min_stock_alert REAL DEFAULT 10,
      cost_price REAL DEFAULT 0,
      selling_price REAL NOT NULL,
      wholesale_price REAL DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- Raw Maize Purchases
    CREATE TABLE IF NOT EXISTS maize_purchases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      purchase_date TEXT NOT NULL,
      supplier_name TEXT NOT NULL,
      supplier_phone TEXT,
      bags_count REAL NOT NULL,
      weight_per_bag_kg REAL NOT NULL DEFAULT 90,
      total_weight_kg REAL NOT NULL,
      moisture_content REAL,
      price_per_bag REAL NOT NULL,
      transport_cost REAL DEFAULT 0,
      other_costs REAL DEFAULT 0,
      total_cost REAL NOT NULL,
      cost_per_kg REAL NOT NULL,
      payment_status TEXT NOT NULL CHECK(payment_status IN ('PAID', 'PARTIAL', 'CREDIT')),
      amount_paid REAL DEFAULT 0,
      payment_method TEXT DEFAULT 'Cash',
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- Production / Milling Batches
    CREATE TABLE IF NOT EXISTS production_batches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      batch_number TEXT UNIQUE NOT NULL,
      production_date TEXT NOT NULL,
      miller_name TEXT NOT NULL,
      maize_consumed_kg REAL NOT NULL,
      maize_cost_per_kg REAL NOT NULL,
      total_maize_cost REAL NOT NULL,
      milling_hours REAL DEFAULT 0,
      electricity_units REAL DEFAULT 0,
      labor_cost REAL DEFAULT 0,
      flour_total_weight_kg REAL DEFAULT 0,
      bran_total_weight_kg REAL DEFAULT 0,
      waste_weight_kg REAL DEFAULT 0,
      extraction_rate_percent REAL DEFAULT 0, -- (Flour kg / Maize kg) * 100
      status TEXT DEFAULT 'COMPLETED',
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- Production Batch Outputs (Products created from this batch)
    CREATE TABLE IF NOT EXISTS batch_outputs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      batch_id INTEGER NOT NULL REFERENCES production_batches(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id),
      quantity_produced REAL NOT NULL,
      unit_weight_kg REAL NOT NULL,
      total_weight_kg REAL NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- Customers
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT,
      customer_type TEXT DEFAULT 'RETAIL' CHECK(customer_type IN ('RETAIL', 'WHOLESALE', 'DISTRIBUTOR')),
      credit_limit REAL DEFAULT 0,
      current_balance REAL DEFAULT 0,
      address TEXT,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- Sales Transactions
    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT UNIQUE NOT NULL,
      sale_date TEXT NOT NULL,
      customer_id INTEGER REFERENCES customers(id),
      customer_name TEXT NOT NULL,
      subtotal REAL NOT NULL,
      discount REAL DEFAULT 0,
      tax REAL DEFAULT 0,
      total_amount REAL NOT NULL,
      amount_paid REAL NOT NULL,
      balance_due REAL DEFAULT 0,
      payment_method TEXT NOT NULL CHECK(payment_method IN ('CASH', 'MPESA', 'BANK_TRANSFER', 'CREDIT', 'SPLIT')),
      payment_reference TEXT,
      payment_status TEXT NOT NULL CHECK(payment_status IN ('PAID', 'PARTIAL', 'CREDIT')),
      sales_channel TEXT DEFAULT 'COUNTER',
      served_by TEXT,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- Sale Line Items
    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id),
      product_name TEXT NOT NULL,
      quantity REAL NOT NULL,
      unit_price REAL NOT NULL,
      cost_price REAL DEFAULT 0,
      total_price REAL NOT NULL,
      total_profit REAL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- Customer Debt Payments
    CREATE TABLE IF NOT EXISTS customer_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL REFERENCES customers(id),
      sale_id INTEGER REFERENCES sales(id),
      payment_date TEXT NOT NULL,
      amount REAL NOT NULL,
      payment_method TEXT NOT NULL,
      reference TEXT,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- Employees / Mill Workers
    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT,
      role TEXT NOT NULL, -- Miller, Packer, Loader, Driver, Cashier, Manager
      wage_type TEXT NOT NULL CHECK(wage_type IN ('DAILY', 'MONTHLY', 'PIECE_RATE')),
      base_rate REAL NOT NULL DEFAULT 0,
      status TEXT DEFAULT 'ACTIVE',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- Wage & Salary Payments
    CREATE TABLE IF NOT EXISTS wage_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL REFERENCES employees(id),
      employee_name TEXT NOT NULL,
      payment_date TEXT NOT NULL,
      period_start TEXT,
      period_end TEXT,
      days_worked REAL,
      bags_handled REAL,
      gross_amount REAL NOT NULL,
      advances_deducted REAL DEFAULT 0,
      net_amount_paid REAL NOT NULL,
      payment_method TEXT NOT NULL,
      reference TEXT,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- Operating Expenses
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      expense_date TEXT NOT NULL,
      category TEXT NOT NULL, -- ELECTRICITY, FUEL, MAINTENANCE, PACKAGING, TRANSPORT, RENT, LICENSES, OTHER
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      payment_method TEXT NOT NULL,
      reference TEXT,
      paid_to TEXT,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- Stock Adjustments (for audit loss, spillage, packaging damage)
    CREATE TABLE IF NOT EXISTS stock_adjustments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      adjustment_type TEXT NOT NULL CHECK(adjustment_type IN ('RAW_MAIZE', 'FINISHED_PRODUCT')),
      product_id INTEGER REFERENCES products(id),
      quantity REAL NOT NULL,
      reason TEXT NOT NULL,
      adjusted_by TEXT,
      adjustment_date TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Initialize default business settings if not existing
  const getSetting = db.prepare('SELECT value FROM settings WHERE key = ?');
  const setSetting = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');

  if (!getSetting.get('business_name')) {
    setSetting.run('business_name', 'Jenma Millers Ltd');
    setSetting.run('business_tagline', 'Quality Sifted Maize Flour & Animal Feeds');
    setSetting.run('currency_symbol', 'KES');
    setSetting.run('phone', '+254 700 000 000');
    setSetting.run('address', 'Industrial Area, Mill Road');
    setSetting.run('receipt_footer', 'Thank you for choosing Jenma Millers Ltd! Quality guaranteed.');
    setSetting.run('admin_pin', '1234');
  }

  if (!getSetting.get('admin_pin')) {
    setSetting.run('admin_pin', '1234');
  }

  // Seed default products if empty
  const countProducts = db.prepare('SELECT COUNT(*) as count FROM products').get();
  if (countProducts.count === 0) {
    const insertProd = db.prepare(`
      INSERT INTO products (name, category, sku, unit_size_kg, package_type, current_stock, min_stock_alert, cost_price, selling_price, wholesale_price)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const defaultProducts = [
      ['MWEMA Grade 1 Flour (1kg Packet)', 'FLOUR', 'MW-FL-1KG', 1, 'Packet (1kg)', 120, 25, 75, 95, 90],
      ['MWEMA Grade 1 Flour (2kg Bale / Pack)', 'FLOUR', 'MW-FL-2KG', 2, 'Packet (2kg)', 250, 40, 140, 180, 170],
      ['MWEMA Grade 1 Flour (Bale 12 x 2kg)', 'FLOUR', 'MW-FL-BALE', 24, 'Bale (12x2kg)', 45, 10, 1680, 2100, 2000],
      ['MWEMA Premium Flour (5kg Bag)', 'FLOUR', 'MW-FL-5KG', 5, 'Bag (5kg)', 80, 20, 360, 460, 440],
      ['MWEMA Premium Flour (10kg Bag)', 'FLOUR', 'MW-FL-10KG', 10, 'Bag (10kg)', 60, 15, 700, 900, 860],
      ['MWEMA Commercial Flour (50kg Sack)', 'FLOUR', 'MW-FL-50KG', 50, 'Sack (50kg)', 35, 10, 3200, 4100, 3950],
      ['Maize Bran / Pumba (50kg Bag)', 'BY_PRODUCT', 'MW-BR-50KG', 50, 'Bag (50kg)', 90, 15, 800, 1350, 1250],
      ['Maize Germ / Animal Feed (50kg Bag)', 'BY_PRODUCT', 'MW-GM-50KG', 50, 'Bag (50kg)', 40, 10, 1100, 1750, 1650],
      ['Empty 2kg Branded Packaging Bags (Bundle 100)', 'PACKAGING', 'MW-PK-2KG', 0.5, 'Bundle 100pcs', 50, 5, 450, 600, 550],
    ];

    for (const p of defaultProducts) {
      insertProd.run(...p);
    }
  }

  // Seed default employees if empty
  const countEmployees = db.prepare('SELECT COUNT(*) as count FROM employees').get();
  if (countEmployees.count === 0) {
    const insertEmp = db.prepare('INSERT INTO employees (name, phone, role, wage_type, base_rate, status) VALUES (?, ?, ?, ?, ?, ?)');
    insertEmp.run('John Otieno', '0711122334', 'Head Miller', 'DAILY', 1200, 'ACTIVE');
    insertEmp.run('Peter Mwangi', '0722334455', 'Assistant Miller / Operator', 'DAILY', 900, 'ACTIVE');
    insertEmp.run('Dennis Kiprono', '0733445566', 'Packer & Loader', 'PIECE_RATE', 20, 'ACTIVE');
    insertEmp.run('Mercy Wanjiku', '0744556677', 'POS Cashier / Sales', 'MONTHLY', 28000, 'ACTIVE');
  }

  // Seed default suppliers & sample initial maize purchases if empty
  const countPurchases = db.prepare('SELECT COUNT(*) as count FROM maize_purchases').get();
  if (countPurchases.count === 0) {
    const insertPurchase = db.prepare(`
      INSERT INTO maize_purchases (
        purchase_date, supplier_name, supplier_phone, bags_count, weight_per_bag_kg, total_weight_kg,
        moisture_content, price_per_bag, transport_cost, other_costs, total_cost, cost_per_kg,
        payment_status, amount_paid, payment_method, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertPurchase.run(
      new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString().split('T')[0],
      'Kitale Grain Farmers Co-op',
      '0701234567',
      120, // 120 bags
      90,  // 90 kg each
      10800, // 10,800 kg total
      13.2, // moisture
      3200, // price per bag
      12000, // transport
      3000,  // offloading/handling
      (120 * 3200) + 12000 + 3000, // 399,000
      ((120 * 3200) + 12000 + 3000) / 10800, // ~36.94 per kg
      'PAID',
      399000,
      'Bank Transfer',
      'High grade dry white maize batch #KT-098'
    );

    insertPurchase.run(
      new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString().split('T')[0],
      'Eldoret Agribusiness Ltd',
      '0709876543',
      80,
      90,
      7200,
      13.4,
      3300,
      8000,
      2000,
      (80 * 3300) + 8000 + 2000,
      ((80 * 3300) + 8000 + 2000) / 7200,
      'PARTIAL',
      200000,
      'Cash',
      'Balance KES 74,000 to be cleared end of week'
    );
  }

  // Seed sample production batch if empty
  const countBatches = db.prepare('SELECT COUNT(*) as count FROM production_batches').get();
  if (countBatches.count === 0) {
    const insertBatch = db.prepare(`
      INSERT INTO production_batches (
        batch_number, production_date, miller_name, maize_consumed_kg, maize_cost_per_kg, total_maize_cost,
        milling_hours, electricity_units, labor_cost, flour_total_weight_kg, bran_total_weight_kg, waste_weight_kg,
        extraction_rate_percent, status, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // 5000 kg milled -> 3900 kg flour (78%), 1000 kg bran (20%), 100 kg loss (2%)
    const batchId = insertBatch.run(
      'BATCH-20261120-01',
      new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString().split('T')[0],
      'John Otieno',
      5000,
      37.0,
      185000,
      6.5,
      140,
      2500,
      3900,
      1000,
      100,
      78.0,
      'COMPLETED',
      'First run with new roller screens. Excellent yield.'
    ).lastInsertRowid;

    // Link batch outputs
    const insertOutput = db.prepare(`
      INSERT INTO batch_outputs (batch_id, product_id, quantity_produced, unit_weight_kg, total_weight_kg)
      VALUES (?, ?, ?, ?, ?)
    `);

    // 2kg packets: 1200 packets = 2400 kg
    insertOutput.run(batchId, 2, 1200, 2, 2400);
    // 5kg bags: 100 bags = 500 kg
    insertOutput.run(batchId, 4, 100, 5, 500);
    // 10kg bags: 100 bags = 1000 kg
    insertOutput.run(batchId, 5, 100, 10, 1000);
    // Bran 50kg bags: 20 bags = 1000 kg
    insertOutput.run(batchId, 7, 20, 50, 1000);
  }

  // Seed default sample customer
  const countCustomers = db.prepare('SELECT COUNT(*) as count FROM customers').get();
  if (countCustomers.count === 0) {
    const insertCust = db.prepare('INSERT INTO customers (name, phone, customer_type, credit_limit, current_balance, address) VALUES (?, ?, ?, ?, ?, ?)');
    insertCust.run('Mama Sarah Retail Superette', '0712349988', 'WHOLESALE', 50000, 8400, 'Main Market Stall 45');
    insertCust.run('Umoja Wholesalers', '0722339900', 'DISTRIBUTOR', 150000, 24500, 'Commercial Street');
    insertCust.run('Baraka Dairies (Pumba Orders)', '0733557711', 'WHOLESALE', 30000, 0, 'Dairy Lane');
  }

  // Seed sample initial sales
  const countSales = db.prepare('SELECT COUNT(*) as count FROM sales').get();
  if (countSales.count === 0) {
    const insertSale = db.prepare(`
      INSERT INTO sales (
        invoice_number, sale_date, customer_id, customer_name, subtotal, discount, tax,
        total_amount, amount_paid, balance_due, payment_method, payment_reference, payment_status,
        sales_channel, served_by, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertItem = db.prepare(`
      INSERT INTO sale_items (sale_id, product_id, product_name, quantity, unit_price, cost_price, total_price, total_profit)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // Sale 1: Walk-in Cash
    const s1 = insertSale.run(
      'INV-20261122-001',
      new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString().split('T')[0],
      null,
      'Walk-in Customer',
      2850,
      0,
      0,
      2850,
      2850,
      0,
      'CASH',
      '',
      'PAID',
      'COUNTER',
      'Mercy Wanjiku',
      'Walk-in flour & bran retail'
    ).lastInsertRowid;
    insertItem.run(s1, 2, 'MWEMA Grade 1 Flour (2kg Bale / Pack)', 10, 180, 140, 1800, 400);
    insertItem.run(s1, 7, 'Maize Bran / Pumba (50kg Bag)', 1, 1350, 800, 1350, 550);

    // Sale 2: Mama Sarah Wholesale Partial/Credit
    const s2 = insertSale.run(
      'INV-20261122-002',
      new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString().split('T')[0],
      1,
      'Mama Sarah Retail Superette',
      25400,
      400,
      0,
      25000,
      16600,
      8400,
      'MPESA',
      'QD9823129X',
      'PARTIAL',
      'WHOLESALE',
      'Mercy Wanjiku',
      'Partial payment via MPESA reference QD9823129X. Balance 8,400'
    ).lastInsertRowid;
    insertItem.run(s2, 3, 'MWEMA Grade 1 Flour (Bale 12 x 2kg)', 10, 2000, 1680, 20000, 3200);
    insertItem.run(s2, 5, 'MWEMA Premium Flour (10kg Bag)', 6, 900, 700, 5400, 1200);
  }

  // Seed sample expenses
  const countExp = db.prepare('SELECT COUNT(*) as count FROM expenses').get();
  if (countExp.count === 0) {
    const insertExp = db.prepare('INSERT INTO expenses (expense_date, category, title, amount, payment_method, reference, paid_to, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    insertExp.run(new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString().split('T')[0], 'ELECTRICITY', 'Factory Milling Power Tokens', 15000, 'MPESA', 'TOK-88992', 'Kenya Power', '3-phase commercial meter');
    insertExp.run(new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString().split('T')[0], 'PACKAGING', 'Purchase of 2,000 pcs 2kg branded packets', 9000, 'CASH', 'REC-4412', 'Apex Packaging Ltd', 'Direct food-grade packaging');
    insertExp.run(new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString().split('T')[0], 'MAINTENANCE', 'Roller mill grease & hammer screen replacement', 4500, 'CASH', '', 'Fundi Kilonzo', 'Preventive mill maintenance');
  }

  // Seed sample wage payment
  const countWages = db.prepare('SELECT COUNT(*) as count FROM wage_payments').get();
  if (countWages.count === 0) {
    const insertWage = db.prepare(`
      INSERT INTO wage_payments (employee_id, employee_name, payment_date, period_start, period_end, days_worked, bags_handled, gross_amount, advances_deducted, net_amount_paid, payment_method, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertWage.run(1, 'John Otieno', new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString().split('T')[0], '2026-11-14', '2026-11-20', 6, 0, 7200, 500, 6700, 'MPESA', 'Weekly wage payout');
    insertWage.run(3, 'Dennis Kiprono', new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString().split('T')[0], '2026-11-14', '2026-11-20', 6, 250, 5000, 0, 5000, 'CASH', '250 bags loaded and packed at KES 20/bag');
  }
}

initDb();

module.exports = db;

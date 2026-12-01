import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import * as XLSX from 'xlsx';

const COLOR_PROPS = [
  'color',
  'backgroundColor',
  'backgroundImage',
  'borderTopColor',
  'borderRightColor',
  'borderBottomColor',
  'borderLeftColor',
  'outlineColor',
  'textDecorationColor',
  'boxShadow',
  'textShadow',
  'webkitTextStrokeColor',
  'fill',
  'stroke'
];

const MODERN_COLOR_RE = /(oklch|oklab|color-mix|lab|lch|color)\(/i;

function createColorConverter() {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const cache = new Map();

  return function resolveCssColor(colorStr) {
    if (cache.has(colorStr)) return cache.get(colorStr);
    if (!ctx) return 'rgb(0, 0, 0)';

    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = 'rgba(0, 0, 0, 0)';
    ctx.fillStyle = colorStr;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;

    let resolved;
    if (a === 0) resolved = 'rgba(0, 0, 0, 0)';
    else if (a === 255) resolved = `rgb(${r}, ${g}, ${b})`;
    else resolved = `rgba(${r}, ${g}, ${b}, ${+(a / 255).toFixed(3)})`;

    cache.set(colorStr, resolved);
    return resolved;
  };
}

function replaceModernColors(value, resolveColor) {
  if (!value || !MODERN_COLOR_RE.test(value)) return value;

  const fnRegex = /\b(oklch|oklab|color-mix|lab|lch|color)\(/gi;
  let result = '';
  let lastIdx = 0;
  let match;

  while ((match = fnRegex.exec(value)) !== null) {
    const start = match.index;
    if (start < lastIdx) continue;

    let depth = 0;
    let end = start + match[0].length - 1;
    for (let i = end; i < value.length; i++) {
      if (value[i] === '(') depth++;
      else if (value[i] === ')') {
        depth--;
        if (depth === 0) {
          end = i + 1;
          break;
        }
      }
    }

    const token = value.slice(start, end);
    result += value.slice(lastIdx, start) + resolveColor(token);
    lastIdx = end;
    fnRegex.lastIndex = end;
  }

  result += value.slice(lastIdx);
  return result.replace(/\bin\s+(oklch|oklab|lch|lab)\b\s*,?/gi, '');
}

/**
 * Download a DOM element as a PDF document.
 */
export async function downloadElementAsPdf(elementId, filename = 'document.pdf') {
  const element = document.getElementById(elementId);
  if (!element) {
    console.error(`Element #${elementId} not found`);
    return;
  }

  try {
    const resolveColor = createColorConverter();

    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      scrollX: 0,
      scrollY: 0,
      onclone: (clonedDoc, clonedEl) => {
        // Ensure html/body backgrounds use safe hex colors
        if (clonedDoc.documentElement) {
          clonedDoc.documentElement.style.backgroundColor = '#ffffff';
        }
        if (clonedDoc.body) {
          clonedDoc.body.style.backgroundColor = '#ffffff';
        }

        // Expand scrollable/modal containers so long invoices or reports aren't clipped
        let ancestor = clonedEl;
        while (ancestor && ancestor !== clonedDoc.body) {
          ancestor.style.overflow = 'visible';
          ancestor.style.maxHeight = 'none';
          if (ancestor !== clonedEl) {
            ancestor.style.height = 'auto';
          }
          ancestor = ancestor.parentElement;
        }

        // Convert Tailwind v4 modern color functions (oklch/oklab/color-mix) to rgb/rgba
        // because html2canvas v1.4.1 cannot parse them natively.
        const win = clonedDoc.defaultView || window;
        const nodes = [clonedEl, ...clonedEl.querySelectorAll('*')];

        for (const node of nodes) {
          const cs = win.getComputedStyle(node);
          for (const prop of COLOR_PROPS) {
            const val = cs[prop];
            if (val && MODERN_COLOR_RE.test(val)) {
              node.style[prop] = replaceModernColors(val, resolveColor);
            }
          }
        }
      }
    });

    const imgData = canvas.toDataURL('image/jpeg', 0.92);
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const imgWidth = 190; // A4 page width (210mm) minus 10mm margins
    const pageHeight = 297;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 10;

    pdf.addImage(imgData, 'JPEG', 10, position, imgWidth, imgHeight);
    heightLeft -= pageHeight - 10;

    while (heightLeft > 2) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'JPEG', 10, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    pdf.save(filename);
  } catch (err) {
    console.error('Error generating PDF:', err);
    alert(`Failed to generate PDF: ${err?.message || 'Please try again.'}`);
  }
}

/**
 * Export a single Sale Invoice to Excel (.xlsx)
 */
export function exportInvoiceToExcel(sale, settings) {
  if (!sale) return;

  const currency = settings?.currency_symbol || 'KES';
  const businessName = settings?.business_name || 'Jenma Millers Ltd';

  const rows = [
    [businessName.toUpperCase()],
    ['Grade 1 Sifted Maize Flour & Animal Feeds - "Quality Guaranteed"'],
    [`Tel: ${settings?.phone || ''} | Address: ${settings?.address || ''}`],
    [],
    ['INVOICE / RECEIPT DETAILS'],
    ['Invoice Number:', sale.invoice_number],
    ['Date:', sale.sale_date],
    ['Customer:', sale.customer_name || 'Walk-in Customer'],
    ['Served By:', sale.served_by || 'Staff'],
    ['Payment Method:', sale.payment_method],
    ['Payment Reference:', sale.payment_reference || 'N/A'],
    [],
    ['ITEM BREAKDOWN'],
    ['Item Name', 'Quantity', 'Unit Price', 'Total Amount']
  ];

  sale.items?.forEach((item) => {
    rows.push([
      item.product_name,
      item.quantity,
      item.unit_price,
      item.total_price || (item.quantity * item.unit_price)
    ]);
  });

  rows.push([]);
  rows.push(['Subtotal:', '', '', sale.subtotal]);
  if (sale.discount > 0) {
    rows.push(['Discount:', '', '', -sale.discount]);
  }
  rows.push(['Total Amount:', '', '', sale.total_amount]);
  rows.push(['Amount Paid:', '', '', sale.amount_paid]);
  rows.push(['Balance Due:', '', '', sale.balance_due]);
  rows.push(['Payment Status:', '', '', sale.payment_status || (sale.balance_due > 0 ? 'PARTIAL' : 'PAID')]);

  const worksheet = XLSX.utils.aoa_to_sheet(rows);

  // Set column widths
  worksheet['!cols'] = [
    { wch: 35 },
    { wch: 15 },
    { wch: 15 },
    { wch: 20 }
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Invoice');
  XLSX.writeFile(workbook, `JENMA-${sale.invoice_number}.xlsx`);
}

/**
 * Export an array of Sales to Excel (.xlsx)
 */
export function exportSalesListToExcel(sales, currency = 'KES') {
  if (!sales || sales.length === 0) {
    alert('No sales data to export.');
    return;
  }

  const exportData = sales.map((s) => ({
    'Invoice Number': s.invoice_number,
    'Sale Date': s.sale_date,
    'Customer Name': s.customer_name,
    'Items Summary': s.items?.map((i) => `${i.quantity}x ${i.product_name}`).join(', ') || '',
    'Total Amount': s.total_amount,
    'Amount Paid': s.amount_paid,
    'Balance Due': s.balance_due,
    'Payment Method': s.payment_method,
    'Payment Reference': s.payment_reference || '',
    'Status': s.payment_status,
    'Served By': s.served_by || ''
  }));

  const worksheet = XLSX.utils.json_to_sheet(exportData);
  worksheet['!cols'] = [
    { wch: 20 },
    { wch: 14 },
    { wch: 25 },
    { wch: 45 },
    { wch: 15 },
    { wch: 15 },
    { wch: 15 },
    { wch: 16 },
    { wch: 20 },
    { wch: 12 },
    { wch: 18 }
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Sales Records');
  XLSX.writeFile(workbook, `JENMA-Sales-Report-${new Date().toISOString().split('T')[0]}.xlsx`);
}

/**
 * Export Financial Statements (P&L / Yield / Balance Sheet) to Excel (.xlsx)
 */
export function exportFinancialsToExcel(activeTab, pnl, yieldSummary, balanceSheet, settings) {
  const currency = settings?.currency_symbol || 'KES';
  const workbook = XLSX.utils.book_new();

  if (activeTab === 'PNL' && pnl) {
    const rows = [
      ['JENMA MILLERS LTD - PROFIT & LOSS STATEMENT'],
      [`Generated Date: ${new Date().toISOString().split('T')[0]}`],
      [],
      ['1. OPERATING REVENUE', 'Amount (' + currency + ')'],
      ...pnl.salesByCategory.map((c) => [
        `Sales: ${c.category === 'FLOUR' ? 'Sifted Flour (Packets & Sacks)' : c.category === 'BY_PRODUCT' ? 'Maize Bran & Animal Feeds' : 'Other Packaging'}`,
        c.category_revenue
      ]),
      ['Discounts Allowed', -pnl.salesSummary.total_discounts],
      ['Total Net Revenue', pnl.revenue],
      [],
      ['2. COST OF GOODS SOLD (COGS)', 'Amount (' + currency + ')'],
      ['Raw Maize Utilized in Production', pnl.cogs],
      ['GROSS PROFIT', pnl.grossProfit],
      [],
      ['3. OPERATING EXPENSES', 'Amount (' + currency + ')'],
      ['Mill Staff Wages & Payroll', pnl.wages],
      ...pnl.expensesByCategory.map((e) => [e.category, e.total_amount]),
      ['Total Operating Expenses', pnl.totalOperatingExpenses],
      [],
      ['NET OPERATING PROFIT / (LOSS)', pnl.netProfit],
      ['Net Profit Margin %', pnl.netProfitMargin + '%']
    ];

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [{ wch: 45 }, { wch: 20 }];
    XLSX.utils.book_append_sheet(workbook, ws, 'Profit & Loss');
    XLSX.writeFile(workbook, `JENMA-PNL-${new Date().toISOString().split('T')[0]}.xlsx`);
  } else if (activeTab === 'YIELD' && yieldSummary) {
    const rows = [
      ['JENMA MILLERS LTD - EXTRACTION & YIELD EFFICIENCY REPORT'],
      [`Generated Date: ${new Date().toISOString().split('T')[0]}`],
      [],
      ['Metric', 'Value'],
      ['Total Raw Maize Milled (Kg)', yieldSummary.total_maize_consumed_kg],
      ['Total Sifted Flour Yield (Kg)', yieldSummary.total_flour_kg],
      ['Total Bran / Animal Feeds (Kg)', yieldSummary.total_bran_kg],
      ['Total Dust / Milling Wastage (Kg)', yieldSummary.total_waste_kg],
      ['Average Extraction Rate %', yieldSummary.avg_extraction_rate + '%']
    ];

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [{ wch: 35 }, { wch: 20 }];
    XLSX.utils.book_append_sheet(workbook, ws, 'Milling Yield');
    XLSX.writeFile(workbook, `JENMA-Yield-Report-${new Date().toISOString().split('T')[0]}.xlsx`);
  } else if (activeTab === 'BALANCE_SHEET' && balanceSheet) {
    const rows = [
      ['JENMA MILLERS LTD - BALANCE SHEET & FINANCIAL POSITION'],
      [`Generated Date: ${new Date().toISOString().split('T')[0]}`],
      [],
      ['CURRENT ASSETS', 'Amount (' + currency + ')'],
      ['Cash Collected (Paid Sales)', balanceSheet.cashCollected],
      ['Accounts Receivable (Customer Debtors)', balanceSheet.accountsReceivable],
      ['Raw Maize Inventory Valuation', balanceSheet.rawMaizeStockValue],
      ['Finished Flour & Bran Valuation', balanceSheet.finishedGoodsStockValue],
      ['TOTAL ASSETS', balanceSheet.totalCurrentAssets],
      [],
      ['CURRENT LIABILITIES', 'Amount (' + currency + ')'],
      ['Accounts Payable (Unpaid Grain Suppliers)', balanceSheet.accountsPayableToSuppliers],
      ['TOTAL LIABILITIES', balanceSheet.accountsPayableToSuppliers],
      [],
      ['NET BUSINESS EQUITY', balanceSheet.netBusinessEquity]
    ];

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [{ wch: 40 }, { wch: 20 }];
    XLSX.utils.book_append_sheet(workbook, ws, 'Balance Sheet');
    XLSX.writeFile(workbook, `JENMA-Balance-Sheet-${new Date().toISOString().split('T')[0]}.xlsx`);
  }
}

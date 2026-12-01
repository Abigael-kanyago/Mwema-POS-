# MWEMA Flour Millers - Point of Sale (POS) & Business Management ERP

A modern, fast, full-stack POS and business management system designed specifically for **flour milling and distribution businesses**. It tracks the complete grain lifecycle:
**Raw Maize Grain Purchases ➔ Milling & Yield Production ➔ Finished Flour & By-Product Stock ➔ POS Counter & Wholesale Sales ➔ Staff Wages ➔ Operating Expenses ➔ Financial Statements (P&L, Extraction Yield, Balance Sheet)**.

---

## 🌟 Key Features

### 1. 🌽 Raw Maize Stock Control & Procurement
- Records raw maize deliveries from farmers and suppliers.
- Tracks: Bags count, weight per bag (e.g. 90kg), moisture content %, price per bag, transport and offloading costs.
- Calculates weighted average cost per kg automatically.
- Tracks supplier balances and credit debt.
- Real-time silo inventory balance (in kg and bags).

### 2. ⚙️ Milling & Production Conversion (Grain ➔ Flour)
- Records milling runs / batches with assigned miller.
- Consumes raw maize from store inventory and adds finished packaged flour and by-products to stock in one atomic transaction.
- Tracks outputs:
  - Sifted Flour packets & bags (1kg, 2kg, 5kg, 10kg, 25kg, 50kg, bales).
  - By-products (Maize Bran / Pumba 50kg bags, Maize Germ).
- **Live Yield & Extraction Rate Calculator**:
  - Calculates Flour Extraction Rate % (industry standard ~75–80%).
  - Calculates Bran recovery % and Milling Loss / Dust wastage %.
  - Records milling hours and electricity power units (kWh) consumed.

### 3. 📦 Products & Finished Goods Inventory
- Comprehensive catalog of all package sizes and animal feed by-products.
- Tracks current stock, minimum alert threshold, cost price, retail price, and wholesale price.
- Stock adjustment module for audit losses, spillage, and breakage.

### 4. 🛒 POS (Point of Sale) & Counter Checkout
- Fast touchscreen and desktop checkout interface.
- Instant search and category filtering (Flour, Bran, Packaging).
- Support for walk-in retail customers and registered wholesale credit customers.
- **Manual Payment Recording** (no third-party payment gateway required):
  - Cash
  - M-Pesa (with manual transaction code reference)
  - Bank Transfer / Cheque
  - Credit / Partial Payment (updates customer ledger balance)
- One-click printable thermal receipt (80mm) and A4 invoice format.

### 5. 👥 Customers & Debtors Management
- Customer accounts with credit limits and current balances.
- "Receive Payment" modal to record settlements against credit balances with immediate ledger updates.

### 6. 👷 Staff & Wages (Payroll)
- Support for mill employees: Head Miller, Assistant Miller, Packers, Loaders, Cashier, Driver.
- Flexible pay types:
  - **Daily Wages** (rate per day worked).
  - **Piece-Rate Wages** (rate per bag packed/loaded).
  - **Monthly Salary**.
- Advance deduction tracking and net wage payment vouchers.

### 7. 💸 Operating Expenses
- Categorized factory expenses:
  - Factory 3-phase electricity tokens (Kenya Power)
  - Generator diesel & fuel
  - Machine repairs, screens, roller mill sharpening & grease
  - Packaging materials (empty packets, sacks, twine)
  - Transport & vehicle logistics
  - Rent, licenses, and permits

### 8. 📊 Financial Statements & Executive Reports
- **Profit & Loss Statement (Income Statement)**:
  - Revenue by product category (Flour vs Bran)
  - Cost of Goods Sold (Raw Maize cost utilized)
  - Gross Profit and Gross Margin %
  - Operating expenses breakdown (Wages + Power + Fuel + Maintenance)
  - Net Operating Profit and Net Margin %
- **Milling & Extraction Yield Efficiency Report**:
  - Grain conversion metrics and extraction rates across all batches.
- **Balance Sheet Snapshot**:
  - Current Assets (Cash collected, Debtors ledger, Maize grain inventory valuation, Flour inventory valuation).
  - Liabilities (Unpaid grain supplier balances).
  - Net Business Equity.
- Printable official financial reports ready for management review.

---

## 🚀 How to Run

### Method 1: Double-Click Launcher (Windows)
Double-click `start_mwema_pos.bat` in the project root. It will launch the server and open your default browser automatically at `http://localhost:5000`.

### Method 2: Command Line
```bash
# In the root folder
npm start
```
Then open [http://localhost:5000](http://localhost:5000) in your web browser.

### For Development:
```bash
# In one terminal:
node server/index.js

# In another terminal:
npm --prefix client run dev
```

---

## 🗄️ Database
- Database engine: **SQLite (WAL mode enabled)**
- File location: `mwema.db` (auto-created in root)
- Single-file database makes backups as simple as copying `mwema.db` to a backup USB drive or cloud drive.

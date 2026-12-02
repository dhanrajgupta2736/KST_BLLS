# KST_BILLS — Locked Software Blueprint (Kalasurbhi Textile)

**Business Type:** Wholesale & Retail Garment Shop (Non-GST)  
**Platforms:** Windows Counter Desktop App + Anywhere Mobile Access (over Internet)  
**Hardware:** USB Barcode Scanner + Single TSC TE244 Thermal Printer (swapping 3" direct thermal receipt roll & 4" 2-up `50mm × 38mm` direct thermal sticker roll)

---

## 1. Build Phases & Exact Scope

### Phase 1 (Day-1 Core MVP — Build First)
1. **POS Counter Billing (`KST POS`)**
   * Multi-tab bills (`#1`, `+ New Bill [Ctrl+T]`, close `[Ctrl+W]`).
   * Instant scan/search bar (`ALP260` barcode auto-adds/increments qty +1).
   * **Mobile-Number Wholesale Trigger (`[F11]`):** Entering a Wholesale party's mobile number automatically switches all bill items to **Wholesale Price** (with clear visual `WHOLESALE MODE` badge + manual `[F7]` toggle).
   * **Clean Non-GST Table:** `#` | `BARCODE` | `ITEM NAME` | `SIZE` | `QTY` | `UNIT` | `RATE (₹)` | `DISC (₹/%)` | `TOTAL (₹)`
   * **Shortcuts:** `F2` Qty, `F3` Item Discount, `F4` Remove, `F6` Unit, `F7` Retail/Wholesale Toggle, `F8` Additional Charges, `F9` Bill Discount, `F11` Customer Mobile Lookup, `F12` Remarks, `Ctrl+M` Split/Credit Payment, `Ctrl+P` Save & Print 3" Receipt.
   * **Payments:** Cash, PhonePe/UPI, Card, Bank Transfer, Credit (Udhaar), Split Payment + live `Change to Return`.

2. **Item List, Inventory & Built-in Tag Studio**
   * **Option 1 Range Model:** One barcode (`ALP260`) maps to one item + size range (`22-32`, `34-38`, `M-XXL`, or custom/Free Size). No colour variants.
   * **Fields:** Item Name, Barcode/Code, Category (`NIGHTY`, etc.), Size Range, Unit (`PCS`, `SET`, `DOZ`), Retail Sale Price + Default Discount (`%`/`₹`), Wholesale Price, Purchase Price, MRP, Current Stock, Min Stock Alert.
   * **Excel Import/Export:** Bulk import existing Vyapar Item & Party Excel sheets.
   * **4" Tag Print Queue & Studio (TSC TE244):**
     * Designed for **True-Ally 4-inch (`100mm`) Direct Thermal roll with 2 stickers side-by-side (`2" W × 1.5" H` / `50mm × 38mm` per label)**.
     * Supports **Tag Print Queue** so you can queue tags while the 3" receipt roll is loaded, then batch-print all queued tags once you swap to the 4" sticker roll.
     * Template includes Shop Name (`Kalasurbhi Textile`), Item Name, Size Range, Price/MRP, and crisp Code128 Barcode (`ALP260`), with fine mm/dot offset calibration.

3. **Sales Summary & Management**
   * Sales Dashboard (Today/Month/Custom Sales Total, Received vs Balance, Total Receivable, Total Payable, Stock Value, Sales Graph).
   * Sale Invoices list: filter by Date, Payment Mode (`Cash`, `PhonePe`, etc.), Party, Paid/Unpaid status.
   * View/Reprint 3" receipt, Share PDF/WhatsApp summary, Record `Payment-In` against pending credit bills, Export to Excel.

4. **Purchase Bills & Supplier Management**
   * Enter Supplier Purchase Bills (auto-increases item stock, updates purchase price/cost, tracks Supplier Payable & `Payment-Out`).
   * One-click **"Queue Barcode Tags for Purchase Items"** button right from a saved Purchase Bill.

5. **Parties (Customers & Suppliers / Khata)**
   * Mobile number as primary lookup key; tagged `RETAIL`, `WHOLESALE`, or `SUPPLIER`.
   * Full Party Statement (running ledger of Bills, Purchases, Payments) + Excel/PDF export & WhatsApp balance summary.

6. **Desktop + Anywhere Mobile Sync**
   * Windows Desktop App for zero-friction counter shortcuts (`Ctrl+T`/`Ctrl+W`/`Ctrl+P`/`F2–F12`) and direct/silent TSC TE244 printing.
   * Cloud database + Mobile Web App (PWA) accessible from anywhere over the internet (check stock, daily sales, party dues, and create bills/purchases on mobile).

### Phase 1.5 (Next — Custom Rules Pending User Spec)
* **Custom Returns / Exchanges Module:** Reserved cleanly in DB & navigation; to be tailored to your exact garment shop return/exchange workflow once you share the custom rules.

### Phase 2 (Deferred 2–3 Years — Schema-Ready, UI Hidden)
* **Loyalty Points** (dormant ledger/settings hooks).
* **Estimate / Quotation / Sale Order / Delivery Challan** (`doc_type` enum extensible).
* **GST Engine** (dormant `tax_rate` & `gstin` fields, inactive in Non-GST mode).

---

## 2. TSC TE244 Print Profiles (Single Printer, Swappable Rolls)

Because one TSC TE244 is swapped between two physical roll types:
1. **Profile A — Counter Receipt (`3-inch continuous roll`, 80mm / ~72mm printable width):**
   * Continuous feed (`GAP 0,0`), auto-cut/tear feed spacing, compact 80mm receipt layout.
2. **Profile B — Barcode Sticker Tags (`4-inch / 100mm Direct Thermal roll, 2-up 50mm W × 38mm H`):**
   * Gap sensor enabled (`GAP`), Direct Thermal mode (no ribbon), 2 columns across (`50mm wide × 38mm tall` / `2" × 1.5"` each, ~`100–104mm` total roll width with center/vertical gaps & fine mm calibration), crisp 203 DPI Code128 barcodes via Windows `TSC TE244` driver or TSPL-EZ raw printing.
   * **Tag Print Queue** lets you accumulate labels during counter hours and print the whole batch together after swapping rolls.


---

## 3. Technical Stack & PostgreSQL Data Blueprint

### Stack
* **Database:** **Cloud PostgreSQL (Supabase)** — 24/7 anywhere mobile sync, automated cloud backups, and transactional SQL (`PL/pgSQL`) functions so stock + invoice + party balance update atomically.
* **Web & Mobile PWA:** **React + TypeScript + Vite + Tailwind CSS** — hosted over HTTPS (Cloudflare Pages / Vercel) for instant mobile access from anywhere over 4G/5G.
* **Shop Counter Desktop App:** **Electron** wrapping the React app — ensures `Ctrl+T`, `Ctrl+W`, `Ctrl+P`, `F2–F12` shortcuts work without browser interference and prints directly/silently to **`TSC TE244` (`USB001`)**.

### Core PostgreSQL Tables
1. `items` — `id`, `barcode` (unique, e.g. `ALP260`), `name`, `category`, `size_range` (`22-32`, `34-38`, `M-XXL`, etc.), `unit`, `retail_price`, `default_discount_value`, `default_discount_type`, `wholesale_price`, `purchase_price`, `mrp`, `current_stock`, `min_stock_alert`, `tax_rate` (default `0`, dormant for future GST), `is_active`.
2. `parties` — `id`, `name`, `mobile` (indexed, unique lookup for wholesale trigger), `party_type` (`RETAIL` | `WHOLESALE` | `SUPPLIER` | `BOTH`), `address`, `opening_balance`, `current_balance` (`+` receivable / `-` payable), `gstin` (dormant), `loyalty_points` (dormant).
3. `sales` & `sale_items` — `doc_type` (`SALE`, extensible for `RETURN` / `ESTIMATE` in v1.5/v2), `invoice_no`, `sale_date`, `party_id`, `pricing_mode` (`RETAIL` | `WHOLESALE`), `subtotal`, `item_discount_total`, `bill_discount`, `additional_charges`, `net_total`, `amount_received`, `balance_due`, `payment_mode`, `payment_split` (JSONB), `remarks`.
4. `purchases` & `purchase_items` — supplier bill no, date, `party_id`, line items (`qty`, `purchase_rate`, `new_retail_price`, `new_wholesale_price`), `total_amount`, `amount_paid`, `balance_due`.
5. `payments` & `cash_accounts` — `Payment-In`, `Payment-Out`, `Cash ↔ Bank` transfers across `Cash Drawer`, `PhonePe / UPI`, and `Bank`.
6. `tag_print_queue` — `item_id`, `qty_to_print`, `queued_from` (`PURCHASE` | `ITEM` | `MANUAL`), `status` (`PENDING` | `PRINTED`).
7. `shop_settings` — shop name (`Kalasurbhi Textile`), address, phone, receipt footer, default TSC TE244 profile, `50mm × 38mm` 2-up label calibration offsets, dormant `enable_gst` / `enable_loyalty` flags.

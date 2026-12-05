# AI Studio Context & Full Product Specification — KST Bills (Kalasurbhi Textile)

> **Purpose of this document:** This file gives Google AI Studio (and any developer or AI assistant) complete, unambiguous context on the shop's business rules, hardware setup, UI/UX standards, implemented architecture, and remaining roadmap so work can continue immediately without re-explaining requirements.

---

## 1. Business Overview & Migration Context

- **Shop Name:** Kalasurbhi Textile
- **Business Type:** Wholesale & Retail Garment Shop (India)
- **Previous Software:** VyaparApp Desktop + Mobile (Gold license expiring; migrating to a clean, custom-owned app with zero recurring license lock-in)
- **Current Tax Mode:** **Non-GST** (clean billing UI without tax columns; database schema preserves dormant `tax_rate` and `enable_gst` flags for potential future use in 2–3 years)
- **Platforms Needed:**
  1. **Windows Shop Counter App** (standalone desktop window with keyboard shortcuts + local USB thermal printing & local WhatsApp bridge)
  2. **Anywhere Mobile Access over Internet** (responsive PWA backed by Cloud PostgreSQL via Supabase)

---

## 2. Non-Negotiable Business Rules & Feature Constraints

### 2.1 Garment Item Catalog (Option 1 — Size-Range Model)
- **No Colour Variants:** Explicitly excluded. Do not add colour matrices.
- **Size Options (Range per Barcode):** Each barcode (e.g., `ALP260`) represents one item and its size range. Presets:
  - `22-32`
  - `34-38`
  - `M-XXL`
  - `FREE SIZE` (plus custom text entry)
- **Barcode Scanning:** `ALP260` (and similar codes) are printed on physical hangtags and scanned via USB barcode scanner in POS for instant item addition (`+1` qty on repeated scan).
- **Dual Pricing:**
  - **Retail Mode:** Uses `retailPrice` with `defaultDiscountValue` (`PERCENT` or `FLAT`), e.g. `₹700` with `50%` discount = `₹350`.
  - **Wholesale Mode:** Uses `wholesalePrice` directly with `0` default discount (unless manually overridden via `F3`).

### 2.2 Mobile-Number-Triggered Wholesale Pricing
- Entering or selecting a customer's **10-digit mobile number** (`[F11]` in POS) looks up the Party record.
- If `party.partyType` is `WHOLESALE` or `BOTH`, the POS bill **automatically switches to `WHOLESALE` pricing mode** and re-prices all non-overridden line items in the cart.
- Cashier can also manually override/toggle Retail ↔ Wholesale per bill via **`[F7]`**.

### 2.3 Fast Counter POS Keyboard Shortcuts
Match counter muscle memory closely:
- `Alt+Z` — Open/toggle KST POS from anywhere
- `Ctrl+T` — Open new parallel bill tab
- `Ctrl+W` — Close current bill tab
- `Ctrl+P` — Save & Print 3" thermal receipt
- `Ctrl+M` — Split / Credit Payment modal (e.g., partial Cash + PhonePe + Credit)
- `F2` — Change quantity of selected row
- `F3` — Item discount (`%` or `₹`) on selected row
- `F4` — Remove selected item row
- `F6` — Change unit (`PCS`, `SET`, `DOZ`, `BOX`, `MTR`)
- `F7` — Toggle Retail / Wholesale mode
- `F8` — Additional charges (alteration / packing / courier)
- `F9` — Overall bill discount (`%` or `₹`)
- `F11` — Focus customer mobile / party search
- `F12` — Bill remarks

### 2.4 Explicit Exclusions & Deferred Phases
- **Explicitly Excluded (Do NOT add):**
  - **No UPI QR Codes** on thermal receipts or WhatsApp messages (`upiId` intentionally omitted).
  - **No Colour Variants**.
- **Deferred to Phase 2 (2–3 years later — schema hooks exist, UI stays hidden):**
  - Loyalty Points (`enable_loyalty`, `parties.loyalty_points`)
  - Estimate / Quotation / Sale Order / Delivery Challan (`sales.doc_type`)
  - GST Tax Invoices & GSTR reports (`enable_gst`, `items.tax_rate`, `parties.gstin`)
- **Pending Phase 1.5 (Next feature to build once owner specifies rules):**
  - **Custom Returns / Exchanges:** Reserved cleanly (`doc_type` supports `'RETURN'`), waiting for the shop owner's custom garment return/exchange rules.

---

## 3. Physical Hardware & Thermal Print Specs (Verified)

### 3.1 Single Thermal Printer: `TSC TE244` (`USB001`)
- **Resolution:** 203 DPI (`8 dots/mm`)
- **Max Print Width:** `108 mm` (`4.25"`)
- **Printer Language:** `TSPL-EZ` + Windows Printer Driver (`TSC TE244`)
- **Roll Swapping Workflow:** The owner physically swaps between two Direct Thermal rolls on this **single** TSC TE244 printer:

1. **Roll A — 3-Inch Continuous Receipt Roll (`~78mm` width):**
   - Used during counter sales (`buildThermalReceiptHtml` in `src/lib/printLayouts.ts`).
   - Prints shop header (`Kalasurbhi Textile`), Bill #, Date/Time, Party/Mobile, `WHOLESALE BILL` badge (if wholesale), itemized lines, discounts, extra charges, net total, payment mode, change/balance due, and footer. **No UPI QR.**

2. **Roll B — 4-Inch 2-Up Garment Sticker Roll (`True-Ally 50×38mm Direct Thermal`):**
   - **Exact Physical Geometry:** Roll width `~100–104mm` (`4"`). Across the roll width sit **2 stickers side-by-side**.
   - **Per-Sticker Size:** **`50mm (2") wide × 38mm (1.5") tall`** along the feed direction (`SIZE 104 mm,38 mm`, `GAP 3 mm,0 mm`, `SET RIBBON OFF`).
   - **Replaces IDAutomation:** Built-in **Tag Studio** (`src/components/TagStudioPage.tsx`) designs and prints labels with Shop Name, Item Name, Size Range, Sale Rate, optional MRP, and Code128 Barcode (`ALP260`).
   - **Tag Print Queue (`tag_print_queue`):** Because the 3" receipt roll stays loaded during billing hours, adding new items or saving Purchase Bills queues sticker quantities into `tag_print_queue`. When the owner swaps to the 4" sticker roll, one click prints the entire pending batch (`DRIVER` HTML mode with `₹` symbol, or raw `TSPL` mode via `server/printBridge.mjs`).

---

## 4. WhatsApp Auto-Bill Sending (Anti-Flagging Architecture)

The owner needs automated bill sending via WhatsApp **without getting their WhatsApp account flagged or banned**. The app supports two clean paths (`src/lib/whatsappClient.ts`, `src/components/WhatsAppConnectModal.tsx`, `server/whatsappService.mjs`):

1. **Official Meta WhatsApp Business Cloud API (`waProvider: 'CLOUD_API'` — 0% Ban Risk):**
   - Calls `https://graph.facebook.com/v21.0/{phoneNumberId}/messages` directly using an approved Utility Receipt template.
   - Completely sanctioned by Meta (zero risk of unofficial-automation flagging) and works 24/7 from both Shop PC and Mobile.
2. **Free Linked Phone QR via Local Bridge (`waProvider: 'QR_PACED'` — Hardened Anti-Flag Mode):**
   - Uses `@whiskeysockets/baileys` on the local Windows PC bridge (`http://127.0.0.1:17440`) with 4 safeguards:
     1. **`onWhatsApp` existence check** before sending (prevents sending to invalid/unregistered numbers).
     2. **Sequential pacing queue + human typing presence** (`composing` ~1.2–2.2s + 2.5–5s random cooldown between customers).
     3. **5-minute duplicate hash guard** (prevents accidental double-billing spam).
     4. **Daily safety cap (`150` messages/day)** tracked live as `sentToday / dailyLimit`.
3. **Zero-Setup Fallback:** If neither is active, falls back to opening `https://wa.me/...` pre-filled with the formatted bill text.

---

## 5. UI & Visual Design Standard ("No AI Slop")

Keep the interface strictly utilitarian, sharp, and desktop-ERP authentic (inspired by Vyapar Desktop):
- **Palette:** Deep charcoal-navy sidebar (`#141c2f`) with crisp rose left active accent (`border-rose-500`), cool neutral canvas (`#f3f5f8`), crisp white panels (`#ffffff`) with `1px solid #dde3ec` hairline borders.
- **Typography & Tables:** Clean tabular numerals (`tabular-nums`) on all prices, quantities, invoice numbers, and ledger balances. Dense spreadsheet-like POS grid with vertical cell dividers (`border-r`), tactile `#e3effb` shortcut keypad, mint-green `#a7e3cb` primary `Save & Print Bill [Ctrl+P]` CTA.
- **Avoid:** Oversized pastel icon bubbles, decorative gradients, marketing taglines under headings, or extra shadow clutter.

---

## 6. Repository File Map (Current Phase 1 Implementation)

### Frontend (`src/`)
- `src/App.tsx` — Main app state orchestration, global `Alt+Z` POS toggle, WhatsApp Connect modal wiring.
- `src/types/index.ts` — Core TypeScript domain types (`Item`, `Party`, `Sale`, `Purchase`, `PaymentRecord`, `CashAccount`, `TagQueueEntry`, `ShopSettings`, `PosBillTab`).
- `src/lib/calculations.ts` & `src/lib/calculations.test.ts` — Pure POS pricing, wholesale auto-switch, line/bill discount, change-to-return, and stock valuation math + Vitest unit tests.
- `src/lib/db.ts` — Dual-mode repository: runs out-of-the-box on `localStorage` right now, and switches seamlessly to **Supabase Cloud PostgreSQL** when `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` are configured (via `.env.local` or Settings UI).
- `src/lib/excel.ts` — Vyapar Excel bulk importer (`parseVyaparItemExcel`) and Excel exports for Items, Sales, and Purchases using SheetJS (`xlsx`).
- `src/lib/printLayouts.ts` & `src/lib/printLayouts.test.ts` — 3" thermal receipt HTML builder, 2-up `50×38mm` HTML sticker generator, Code128 SVG renderer (`jsbarcode`), and raw `TSPL-EZ` script generator (`203 DPI`) + Vitest tests.
- `src/lib/printerBridge.ts` — Unified print adapter supporting Electron IPC, local Windows Print Bridge (`127.0.0.1:17440`), and browser print fallback.
- `src/lib/whatsappClient.ts` — Bill & party reminder formatters, Official Meta Cloud API sender, local bridge client, and `wa.me` fallback.
- `src/lib/format.ts` — INR currency and Indian date/time formatters.
- `src/components/Layout.tsx` — Navy desktop sidebar, top quick-action bar, mobile drawer & bottom nav, fullscreen POS header.
- `src/components/Dashboard.tsx` — Receivable/Payable/Stock Value KPIs, smooth SVG sales area chart, WhatsApp Connect card, Tag Print Queue card, Most Used Reports, Low Stock Watch.
- `src/components/PosScreen.tsx` — Multi-tab POS counter, barcode scan/arrow-key dropdown, mobile-triggered wholesale pricing, `F2`–`F12`/`Ctrl+M`/`Ctrl+P` shortcuts, split payments, WhatsApp auto-send toggle.
- `src/components/ItemsPage.tsx` — Garment CRUD, size-range presets (`22-32`, `34-38`, `M-XXL`), Vyapar Excel import/export, Tag Queue action.
- `src/components/TagStudioPage.tsx` — Live 2-up `50×38mm` label strip preview, batch print queue, mm/dot offset calibration, TSPL-EZ inspector, 1-row test print.
- `src/components/SalesPage.tsx` — Date/status/search filters, Total/Received/Balance summary, receipt reprint, `Payment-In` collection, WhatsApp send, Excel export.
- `src/components/PurchasesPage.tsx` — Supplier purchase bills, auto stock & rate updates, and auto-queue 4" barcode tags on save.
- `src/components/PartiesPage.tsx` — Customers & Suppliers directory (`WHOLESALE` / `RETAIL` / `SUPPLIER` / `BOTH`), Party Statement ledger, `Payment-In`/`Out`, WhatsApp payment reminder.
- `src/components/CashAndReportsPage.tsx` — Cash Drawer / PhonePe / Bank balances, internal transfers, Daybook Register, Item-wise Profit Summary.
- `src/components/SettingsPage.tsx` — Shop profile, Windows printer detection, 3" receipt test print, Supabase PostgreSQL connection UI, JSON backup/restore, `"Start Blank"` reset.
- `src/components/WhatsAppConnectModal.tsx` — Switcher between Official Meta Cloud API and Paced QR Link (with QR scanner + daily safety counter).

### Backend Bridges, Database & Launchers
- `supabase/migrations/001_init.sql` — Full PostgreSQL schema (10 tables + atomic `create_sale_tx` and `create_purchase_tx` PL/pgSQL RPCs).
- `server/printBridge.mjs` — Lightweight localhost HTTP server (`127.0.0.1:17440`) providing Windows printer discovery, raw TSPL-EZ spooler printing via `winspool.Drv`, and WhatsApp bridge endpoints.
- `server/whatsappService.mjs` — Hardened Baileys v7 WhatsApp Web service with anti-flagging pacing queue, `onWhatsApp` verification, composing presence, 5-min duplicate guard, and daily cap.
- `electron/main.cjs` & `electron/preload.cjs` — Optional Electron desktop shell (kept ready if needed).
- `launch-kst-bills.bat` — Windows 1-click launcher starting `server/printBridge.mjs`, `vite preview`, and a standalone Microsoft Edge `--app` desktop window.

---

## 7. Next Work Roadmap (For AI Studio)

1. **Phase 1.5 — Custom Returns / Exchanges:** Implement the shop owner's custom garment return/exchange rules once specified (using `doc_type = 'RETURN'` in `sales` or a dedicated return flow).
2. **Connect Supabase Cloud PostgreSQL:**
   - Run `supabase/migrations/001_init.sql`, `002_realtime_mobile_sync.sql`, and `003_auth_rls_security.sql` in order inside Supabase SQL Editor.
   - Enter Project URL + Anon Key in **Mobile Sync**, sign in via `CloudAuthScreen`, and push local/Vyapar data to Cloud.
3. **Deploy Mobile PWA:** Deploy `npm run build` (`dist/`) to Vercel or Cloudflare Pages so the owner can install the PWA and stay synced 24/7 over mobile internet.

---

## 8. Zero Data Loss & Mandatory Rules for Future Changes

- **Additive Migrations Only:** Never `DROP TABLE`, `TRUNCATE`, or recreate existing tables when adding new features (GST, Loyalty Points, Estimates, Multi-Godown). Always add `supabase/migrations/004_*.sql` using `ADD COLUMN IF NOT EXISTS` (with safe `DEFAULT` values) and `CREATE TABLE IF NOT EXISTS`.
- **Full Paginated Snapshots & Backups:** `loadSnapshotFromSupabase()` paginates in 1,000-row batches (never capped at 500), and **Settings → Export Backup JSON** exports the active Cloud + Local snapshot cleanly.
- **Mandatory WhatsApp on Customer Mobile:** Whenever a 10+ digit customer mobile number is entered on a POS bill or Exchange bill, WhatsApp sending triggers automatically on save (with a visible retry / `wa.me` fallback banner if delivery fails).

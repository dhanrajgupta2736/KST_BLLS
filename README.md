# KST Bills — Kalasurbhi Textile POS, Inventory & Tag Studio

Custom **Non-GST Wholesale & Retail Garment** billing, inventory, khata, and **TSC TE244** barcode/receipt printing system designed for Windows Shop Counter + Anywhere Mobile Access.

> **Using Google AI Studio or continuing development?** Read **[AI_STUDIO_GUIDE.md](./AI_STUDIO_GUIDE.md)** first for the complete business rules, hardware geometry (`50×38mm` 2-up stickers & 3" receipts), anti-flagging WhatsApp design, and codebase map. Also see [BLUEPRINT.md](./BLUEPRINT.md).

---

## Key Features (Phase 1)

- **Fast Keyboard POS (`KST POS`):** Multi-tab bills (`Ctrl+T` / `Ctrl+W`), USB barcode scanning (`ALP260`), **mobile-number-triggered Wholesale Pricing (`[F11]`)**, counter shortcuts (`F2`–`F12`, `Ctrl+M`, `Ctrl+P`), split/credit payments.
- **Garment Catalog (`Option 1` Size Ranges):** Tracks size sets (`22-32`, `34-38`, `M-XXL`, `FREE SIZE`) without colour clutter, plus Vyapar Excel bulk import/export.
- **Built-in 4" Tag Studio (TSC TE244):** Queues sticker tags during billing/purchases and batch-prints on **2-up `50mm W × 38mm H` Direct Thermal rolls** (`DRIVER` or raw `TSPL-EZ` mode), replacing IDAutomation.
- **Sales, Purchases, Parties & Cashbook:** Invoice management, `Payment-In` / `Payment-Out`, supplier bills (with auto tag-queueing), Party Statements, Daybook, and Item-wise Profit reports.
- **WhatsApp Auto-Billing:** Supports **Official Meta WhatsApp Cloud API** (0% ban risk) and a **hardened Paced QR Link** bridge (`onWhatsApp` check, sequential typing delay, duplicate guard, daily cap) + `wa.me` fallback.
- **Cloud PostgreSQL Ready:** Runs immediately in Local Storage mode and connects seamlessly to **Supabase PostgreSQL** (`supabase/migrations/001_init.sql`) for anywhere mobile access.

---

## Quick Start (Windows Shop PC)

```bash
npm install
npm test
npm run build
```

Then double-click **`launch-kst-bills.bat`** to start the local `TSC TE244` Print & WhatsApp bridge (`127.0.0.1:17440`) alongside the standalone desktop app window.

### Development Commands
- `npm run dev` — Start Vite dev server
- `npm run print-bridge` — Start local `TSC TE244` + WhatsApp bridge (`server/printBridge.mjs`)
- `npm run shop:desktop` — Run Vite dev server and local bridge together
- `npm test` — Run Vitest unit tests
- `npm run build` — Type-check (`tsc -b`) and build production bundle (`dist/`)

import * as XLSX from 'xlsx';
import type { Item, Purchase, Sale } from '../types';

function pick(row: Record<string, unknown>, candidates: string[]): unknown {
  const entries = Object.entries(row);
  for (const key of candidates) {
    const found = entries.find(([k]) => k.trim().toLowerCase() === key.toLowerCase());
    if (found && found[1] !== undefined && found[1] !== null && String(found[1]).trim() !== '') {
      return found[1];
    }
  }
  return undefined;
}

function toNum(v: unknown, fallback = 0): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  const cleaned = String(v ?? '')
    .replace(/[₹,\s]/g, '')
    .trim();
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Parses an exported Vyapar Item Excel (.xlsx / .csv) into KST_BILLS items.
 */
export async function parseVyaparItemExcel(
  file: File
): Promise<Array<Omit<Item, 'id' | 'createdAt' | 'updatedAt'>>> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheetName = wb.SheetNames[0];
  const sheet = wb.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  const parsed: Array<Omit<Item, 'id' | 'createdAt' | 'updatedAt'>> = [];

  rawRows.forEach((row, idx) => {
    const name = String(pick(row, ['Item Name', 'Name', 'Product Name', 'Item']) ?? '').trim();
    if (!name) return;

    const rawBarcode = String(
      pick(row, ['Item Code', 'Barcode', 'Code', 'SKU', 'Model No']) ?? ''
    ).trim();
    const barcode = (rawBarcode || `KST${String(1001 + idx)}`).toUpperCase();
    const category = String(pick(row, ['Category', 'Item Category']) ?? 'GENERAL')
      .trim()
      .toUpperCase();
    const sizeRange = String(pick(row, ['Size', 'Size Range', 'Description']) ?? 'FREE SIZE')
      .trim()
      .toUpperCase();
    const unit = String(pick(row, ['Base Unit', 'Unit', 'Primary Unit']) ?? 'PCS')
      .trim()
      .toUpperCase();

    const retailPrice = toNum(pick(row, ['Sale Price', 'Retail Price', 'Selling Price', 'Price']));
    const wholesalePrice = toNum(pick(row, ['Wholesale Price', 'Wholesale Rate']));
    const purchasePrice = toNum(pick(row, ['Purchase Price', 'Cost Price', 'Buy Price']));
    const mrp = toNum(pick(row, ['MRP']), retailPrice);
    const currentStock = toNum(
      pick(row, ['Current Stock', 'Opening Stock', 'Stock Qty', 'Qty', 'Opening Stock Qty'])
    );
    const minStockAlert = toNum(pick(row, ['Min Stock', 'Minimum Stock', 'Low Stock']), 5);

    const rawDisc = toNum(pick(row, ['Disc. On Sale Price', 'Discount', 'Sale Discount']));
    const rawDiscType = String(
      pick(row, ['Discount Type', 'Disc Type']) ?? 'PERCENT'
    ).toUpperCase();

    parsed.push({
      barcode,
      name,
      category,
      sizeRange,
      unit,
      retailPrice,
      defaultDiscountValue: rawDisc,
      defaultDiscountType: rawDiscType.includes('FLAT') || rawDiscType.includes('AMT') ? 'FLAT' : 'PERCENT',
      wholesalePrice,
      purchasePrice,
      mrp,
      currentStock,
      minStockAlert,
      taxRate: 0,
      isActive: true,
    });
  });

  return parsed;
}

export function exportItemsToExcel(items: Item[], filename = 'KST_Items.xlsx'): void {
  const rows = items.map((i) => ({
    'Item Code / Barcode': i.barcode,
    'Item Name': i.name,
    Category: i.category,
    'Size Range': i.sizeRange,
    Unit: i.unit,
    'Retail Price': i.retailPrice,
    'Default Disc': i.defaultDiscountValue,
    'Disc Type': i.defaultDiscountType,
    'Wholesale Price': i.wholesalePrice,
    'Purchase Price': i.purchasePrice,
    MRP: i.mrp,
    'Current Stock': i.currentStock,
    'Stock Value': Math.round(i.currentStock * i.purchasePrice * 100) / 100,
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Items');
  XLSX.writeFile(wb, filename);
}

export function exportSalesToExcel(sales: Sale[], filename = 'KST_Sales_Report.xlsx'): void {
  const rows = sales.map((s) => ({
    Date: new Date(s.saleDate).toLocaleString('en-IN'),
    'Invoice No': s.invoiceNo,
    'Party Name': s.customerName,
    Mobile: s.customerMobile,
    'Pricing Mode': s.pricingMode,
    'Payment Mode': s.paymentMode,
    Subtotal: s.subtotal,
    'Item Discount': s.itemDiscountTotal,
    'Bill Discount': s.billDiscountAmount,
    'Extra Charges': s.additionalCharges,
    'Net Total': s.netTotal,
    Received: s.amountReceived,
    'Balance Due': s.balanceDue,
    Status: s.balanceDue <= 0 ? 'Paid' : s.amountReceived > 0 ? 'Partial' : 'Unpaid',
    Remarks: s.remarks,
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Sales');
  XLSX.writeFile(wb, filename);
}

export function exportPurchasesToExcel(purchases: Purchase[], filename = 'KST_Purchases.xlsx'): void {
  const rows = purchases.map((p) => ({
    Date: new Date(p.purchaseDate).toLocaleDateString('en-IN'),
    'Purchase No': p.purchaseNo,
    'Supplier Bill No': p.supplierBillNo,
    Supplier: p.supplierName,
    'Payment Mode': p.paymentMode,
    'Total Amount': p.totalAmount,
    'Amount Paid': p.amountPaid,
    'Balance Due': p.balanceDue,
    Notes: p.notes,
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Purchases');
  XLSX.writeFile(wb, filename);
}

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  AppDataSnapshot,
  CashAccount,
  Item,
  Party,
  PaymentRecord,
  Purchase,
  PurchaseLineInput,
  Sale,
  SaleLineInput,
  ShopSettings,
  TagQueueEntry,
} from '../types';
import { round2 } from './calculations';
import { getExchangeRefInvoiceNo } from './exchange';

const LOCAL_STORAGE_KEY = 'kst_bills_data_v1';
const SUPABASE_CONFIG_KEY = 'kst_bills_supabase_cfg_v1';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export function getSavedSupabaseConfig(): SupabaseConfig | null {
  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (envUrl && envKey) {
    return { url: envUrl.trim(), anonKey: envKey.trim() };
  }
  try {
    const raw = localStorage.getItem(SUPABASE_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SupabaseConfig;
    if (parsed.url && parsed.anonKey) return parsed;
  } catch {
    // ignore invalid local config
  }
  return null;
}

export function saveSupabaseConfig(cfg: SupabaseConfig | null): void {
  if (!cfg || !cfg.url.trim() || !cfg.anonKey.trim()) {
    localStorage.removeItem(SUPABASE_CONFIG_KEY);
    return;
  }
  localStorage.setItem(
    SUPABASE_CONFIG_KEY,
    JSON.stringify({ url: cfg.url.trim(), anonKey: cfg.anonKey.trim() })
  );
}

let cachedClientKey = '';
let cachedClient: SupabaseClient | null = null;

function getSupabaseClient(): SupabaseClient | null {
  const cfg = getSavedSupabaseConfig();
  if (!cfg) return null;
  const key = `${cfg.url}|${cfg.anonKey}`;
  if (cachedClient && cachedClientKey === key) return cachedClient;
  cachedClient = createClient(cfg.url, cfg.anonKey);
  cachedClientKey = key;
  return cachedClient;
}

export function getStorageMode(): 'SUPABASE' | 'LOCAL' {
  return getSupabaseClient() ? 'SUPABASE' : 'LOCAL';
}

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function createDefaultSnapshot(): AppDataSnapshot {
  const now = new Date().toISOString();
  return {
    settings: {
      id: 1,
      shopName: 'Kalasurbhi Textile',
      shopPhone: '9422252881',
      shopAddress: 'N.53/A/H1/S/10/02 Raj Ratan Nagar, Cidco, Nashik-09',
      receiptFooter: 'Thank you for shopping with Kalasurbhi Textile!',
      nextInvoiceNo: 9971,
      nextPurchaseNo: 1001,
      printerName: 'TSC TE244',
      printMode: 'DRIVER',
      labelCalibration: {
        labelWidthMm: 50,
        labelHeightMm: 38,
        columns: 2,
        colGapMm: 2,
        rowGapMm: 3,
        marginLeftMm: 1,
        offsetXmm: 0,
        offsetYmm: 0,
        showMrp: true,
        showSize: true,
        showShopName: true,
        showPolicyLines: true,
        policyLine1: '# NO REFUND #',
        policyLine2: '# ONLY EXCHANGE WITHIN 48 HOURS',
        policyLine3: '# NO BILL NO EXCHANGE',
        darkness: 10,
      },
      receiptConfig: {
        pageSize: 'CUSTOM',
        customChars: 57,
        textSize: 'SMALL',
        receiptTitle: 'Tax Invoice',
        shopState: '27-Maharashtra',
        shopEmail: 'aicg.kalasurbhi@gmail.com',
        showLogo: true,
        showMrp: true,
        showPlaceOfSupply: true,
        showCurrentBalance: true,
      },
      whatsappAutoSend: false,
      waProvider: 'QR_PACED',
      waCloudPhoneNumberId: '',
      waCloudAccessToken: '',
      waCloudTemplateName: 'kst_bill_receipt',
      enableGst: false,
      enableLoyalty: false,
    },
    cashAccounts: [
      { id: 'acct-cash', name: 'Cash Drawer', accountType: 'CASH', balance: 0 },
      { id: 'acct-upi', name: 'PhonePe / UPI', accountType: 'UPI', balance: 0 },
      { id: 'acct-bank', name: 'Bank Account', accountType: 'BANK', balance: 0 },
    ],
    items: [
      {
        id: makeUuid(),
        barcode: 'VK3P2699',
        name: 'VICHITRA KALI 3 PIS',
        category: '3 PIECE SET',
        sizeRange: 'LXL',
        unit: 'PCS',
        retailPrice: 2699,
        defaultDiscountValue: 0,
        defaultDiscountType: 'FLAT',
        wholesalePrice: 1850,
        purchasePrice: 1450,
        mrp: 2699,
        currentStock: 12,
        minStockAlert: 4,
        taxRate: 0,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: makeUuid(),
        barcode: 'ALP260',
        name: 'ALPHINE NIGHTY',
        category: 'NIGHTY',
        sizeRange: 'M-XXL',
        unit: 'PCS',
        retailPrice: 700,
        defaultDiscountValue: 50,
        defaultDiscountType: 'PERCENT',
        wholesalePrice: 280,
        purchasePrice: 210,
        mrp: 700,
        currentStock: 24,
        minStockAlert: 5,
        taxRate: 0,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: makeUuid(),
        barcode: 'KIDS2232',
        name: 'COTTON FROCK SET',
        category: 'KIDS WEAR',
        sizeRange: '22-32',
        unit: 'PCS',
        retailPrice: 480,
        defaultDiscountValue: 10,
        defaultDiscountType: 'PERCENT',
        wholesalePrice: 310,
        purchasePrice: 240,
        mrp: 520,
        currentStock: 18,
        minStockAlert: 6,
        taxRate: 0,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: makeUuid(),
        barcode: 'KUR3438',
        name: 'RAYON PRINT KURTI',
        category: 'KURTI',
        sizeRange: '34-38',
        unit: 'PCS',
        retailPrice: 650,
        defaultDiscountValue: 0,
        defaultDiscountType: 'FLAT',
        wholesalePrice: 440,
        purchasePrice: 350,
        mrp: 699,
        currentStock: 15,
        minStockAlert: 5,
        taxRate: 0,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
    ],
    parties: [
      {
        id: makeUuid(),
        name: 'Shree Sai Garments (Wholesale)',
        mobile: '9822001122',
        partyType: 'WHOLESALE',
        address: 'Main Cloth Market',
        openingBalance: 0,
        currentBalance: 0,
        gstin: '',
        loyaltyPoints: 0,
        notes: 'Wholesale buyer - auto wholesale price on mobile match',
        createdAt: now,
      },
      {
        id: makeUuid(),
        name: 'Swati Gulve',
        mobile: '9307786907',
        partyType: 'RETAIL',
        address: '',
        openingBalance: 0,
        currentBalance: 0,
        gstin: '',
        loyaltyPoints: 0,
        notes: '',
        createdAt: now,
      },
      {
        id: makeUuid(),
        name: 'Laxmi Textile Agency (Supplier)',
        mobile: '9890012345',
        partyType: 'SUPPLIER',
        address: 'Surat Textile Market',
        openingBalance: 0,
        currentBalance: 0,
        gstin: '',
        loyaltyPoints: 0,
        notes: '',
        createdAt: now,
      },
    ],
    sales: [],
    purchases: [],
    payments: [],
    tagQueue: [],
  };
}

function readLocalSnapshot(): AppDataSnapshot {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppDataSnapshot;
      const defaults = createDefaultSnapshot();
      parsed.settings = {
        ...defaults.settings,
        ...parsed.settings,
        shopPhone: parsed.settings.shopPhone || defaults.settings.shopPhone,
        shopAddress: parsed.settings.shopAddress || defaults.settings.shopAddress,
        labelCalibration: {
          ...defaults.settings.labelCalibration,
          ...(parsed.settings.labelCalibration ?? {}),
        },
        receiptConfig: {
          ...defaults.settings.receiptConfig!,
          ...(parsed.settings.receiptConfig ?? {}),
        },
      };
      return parsed;
    }
  } catch {
    // ignore corrupt storage
  }
  const initial = createDefaultSnapshot();
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(initial));
  return initial;
}

function writeLocalSnapshot(snapshot: AppDataSnapshot): void {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(snapshot));
}

export async function loadSnapshot(): Promise<AppDataSnapshot> {
  const sb = getSupabaseClient();
  if (!sb) {
    return readLocalSnapshot();
  }

  const [
    settingsRes,
    acctRes,
    itemsRes,
    partiesRes,
    salesRes,
    saleItemsRes,
    purchasesRes,
    purchaseItemsRes,
    paymentsRes,
    tagRes,
  ] = await Promise.all([
    sb.from('shop_settings').select('*').eq('id', 1).single(),
    sb.from('cash_accounts').select('*').order('name'),
    sb.from('items').select('*').order('name'),
    sb.from('parties').select('*').order('name'),
    sb.from('sales').select('*').order('sale_date', { ascending: false }).limit(500),
    sb.from('sale_items').select('*'),
    sb.from('purchases').select('*').order('purchase_date', { ascending: false }).limit(500),
    sb.from('purchase_items').select('*'),
    sb.from('payments').select('*').order('payment_date', { ascending: false }).limit(500),
    sb.from('tag_print_queue').select('*').order('created_at', { ascending: false }),
  ]);

  if (settingsRes.error) throw settingsRes.error;

  const saleItemsBySale = new Map<string, SaleLineInput[]>();
  for (const row of saleItemsRes.data ?? []) {
    const list = saleItemsBySale.get(row.sale_id) ?? [];
    const qtyNum = Number(row.qty);
    list.push({
      itemId: row.item_id ?? undefined,
      barcode: row.barcode,
      itemName: row.item_name,
      sizeRange: row.size_range ?? '',
      qty: qtyNum,
      unit: row.unit,
      unitPrice: Number(row.unit_price),
      discountValue: Number(row.discount_value),
      discountType: row.discount_type,
      discountAmount: Number(row.discount_amount),
      lineTotal: Number(row.line_total),
      purchasePriceSnapshot: Number(row.purchase_price_snapshot),
      isReturnLine: qtyNum < 0,
    });
    saleItemsBySale.set(row.sale_id, list);
  }

  const purchaseItemsByPurchase = new Map<string, PurchaseLineInput[]>();
  for (const row of purchaseItemsRes.data ?? []) {
    const list = purchaseItemsByPurchase.get(row.purchase_id) ?? [];
    list.push({
      itemId: row.item_id ?? undefined,
      barcode: row.barcode,
      itemName: row.item_name,
      sizeRange: row.size_range ?? '',
      qty: Number(row.qty),
      unit: row.unit,
      purchaseRate: Number(row.purchase_rate),
      retailPriceSnapshot: Number(row.retail_price_snapshot),
      wholesalePriceSnapshot: Number(row.wholesale_price_snapshot),
      lineTotal: Number(row.line_total),
    });
    purchaseItemsByPurchase.set(row.purchase_id, list);
  }

  const s = settingsRes.data;
  const defaults = createDefaultSnapshot().settings;
  const rawCal = (s.label_calibration ?? {}) as Record<string, unknown>;
  const { __receiptConfig, ...cleanCal } = rawCal;
  return {
    settings: {
      id: s.id,
      shopName: s.shop_name,
      shopPhone: s.shop_phone || defaults.shopPhone,
      shopAddress: s.shop_address || defaults.shopAddress,
      receiptFooter: s.receipt_footer,
      nextInvoiceNo: s.next_invoice_no,
      nextPurchaseNo: s.next_purchase_no,
      printerName: s.printer_name,
      printMode: s.print_mode,
      labelCalibration: {
        ...defaults.labelCalibration,
        ...(cleanCal as Partial<ShopSettings['labelCalibration']>),
      },
      receiptConfig: {
        ...defaults.receiptConfig!,
        ...((__receiptConfig as Partial<NonNullable<ShopSettings['receiptConfig']>>) ?? {}),
      },
      whatsappAutoSend: Boolean(s.whatsapp_auto_send),
      waProvider: (s.wa_provider as 'QR_PACED' | 'CLOUD_API') || 'QR_PACED',
      waCloudPhoneNumberId: s.wa_cloud_phone_number_id ?? '',
      waCloudAccessToken: s.wa_cloud_access_token ?? '',
      waCloudTemplateName: s.wa_cloud_template_name ?? 'kst_bill_receipt',
      enableGst: s.enable_gst,
      enableLoyalty: s.enable_loyalty,
    },
    cashAccounts: (acctRes.data ?? []).map((a) => ({
      id: a.id,
      name: a.name,
      accountType: a.account_type,
      balance: Number(a.balance),
    })),
    items: (itemsRes.data ?? []).map((i) => ({
      id: i.id,
      barcode: i.barcode,
      name: i.name,
      category: i.category,
      sizeRange: i.size_range,
      unit: i.unit,
      retailPrice: Number(i.retail_price),
      defaultDiscountValue: Number(i.default_discount_value),
      defaultDiscountType: i.default_discount_type,
      wholesalePrice: Number(i.wholesale_price),
      purchasePrice: Number(i.purchase_price),
      mrp: Number(i.mrp),
      currentStock: Number(i.current_stock),
      minStockAlert: Number(i.min_stock_alert),
      taxRate: Number(i.tax_rate),
      isActive: Boolean(i.is_active),
      createdAt: i.created_at,
      updatedAt: i.updated_at,
    })),
    parties: (partiesRes.data ?? []).map((p) => ({
      id: p.id,
      name: p.name,
      mobile: p.mobile ?? '',
      partyType: p.party_type,
      address: p.address ?? '',
      openingBalance: Number(p.opening_balance),
      currentBalance: Number(p.current_balance),
      gstin: p.gstin ?? '',
      loyaltyPoints: Number(p.loyalty_points ?? 0),
      notes: p.notes ?? '',
      createdAt: p.created_at,
    })),
    sales: (salesRes.data ?? []).map((row) => {
      const items = saleItemsBySale.get(row.id) ?? [];
      const refNo = getExchangeRefInvoiceNo({ remarks: row.remarks ?? '' });
      const isEx = Boolean(refNo) || items.some((l) => l.isReturnLine || l.qty < 0);
      const returnedTotal = isEx
        ? round2(
            items
              .filter((l) => l.isReturnLine || l.qty < 0)
              .reduce((sum, l) => sum + Math.abs(l.lineTotal), 0)
          )
        : undefined;
      const newItemsTotal = isEx
        ? round2(
            items
              .filter((l) => !(l.isReturnLine || l.qty < 0))
              .reduce((sum, l) => sum + l.lineTotal, 0)
          )
        : undefined;
      return {
        id: row.id,
        docType: row.doc_type,
        invoiceNo: row.invoice_no,
        saleDate: row.sale_date,
        partyId: row.party_id ?? undefined,
        customerName: row.customer_name,
        customerMobile: row.customer_mobile ?? '',
        pricingMode: row.pricing_mode,
        subtotal: Number(row.subtotal),
        itemDiscountTotal: Number(row.item_discount_total),
        billDiscountValue: Number(row.bill_discount_value),
        billDiscountType: row.bill_discount_type,
        billDiscountAmount: Number(row.bill_discount_amount),
        additionalCharges: Number(row.additional_charges),
        netTotal: Number(row.net_total),
        amountReceived: Number(row.amount_received),
        balanceDue: Number(row.balance_due),
        paymentMode: row.payment_mode,
        paymentSplit: row.payment_split ?? [],
        remarks: row.remarks ?? '',
        items,
        ...(isEx
          ? {
              isExchange: true,
              exchangeOfInvoiceNo: refNo ?? undefined,
              returnedTotal,
              newItemsTotal,
            }
          : {}),
      };
    }),
    purchases: (purchasesRes.data ?? []).map((row) => ({
      id: row.id,
      purchaseNo: row.purchase_no,
      supplierBillNo: row.supplier_bill_no ?? '',
      purchaseDate: row.purchase_date,
      partyId: row.party_id ?? undefined,
      supplierName: row.supplier_name,
      totalAmount: Number(row.total_amount),
      amountPaid: Number(row.amount_paid),
      balanceDue: Number(row.balance_due),
      paymentMode: row.payment_mode,
      notes: row.notes ?? '',
      items: purchaseItemsByPurchase.get(row.id) ?? [],
    })),
    payments: (paymentsRes.data ?? []).map((row) => ({
      id: row.id,
      paymentType: row.payment_type,
      paymentDate: row.payment_date,
      partyId: row.party_id ?? undefined,
      partyName: row.party_name ?? '',
      cashAccountId: row.cash_account_id ?? undefined,
      toCashAccountId: row.to_cash_account_id ?? undefined,
      saleId: row.sale_id ?? undefined,
      purchaseId: row.purchase_id ?? undefined,
      amount: Number(row.amount),
      mode: row.mode,
      notes: row.notes ?? '',
    })),
    tagQueue: (tagRes.data ?? []).map((t) => ({
      id: t.id,
      itemId: t.item_id ?? undefined,
      barcode: t.barcode,
      itemName: t.item_name,
      sizeRange: t.size_range ?? '',
      retailPrice: Number(t.retail_price),
      mrp: Number(t.mrp),
      qtyToPrint: Number(t.qty_to_print),
      source: t.source,
      status: t.status,
      createdAt: t.created_at,
    })),
  };
}

export async function saveSettings(settings: ShopSettings): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) {
    const snap = readLocalSnapshot();
    snap.settings = settings;
    writeLocalSnapshot(snap);
    return;
  }
  const { error } = await sb
    .from('shop_settings')
    .update({
      shop_name: settings.shopName,
      shop_phone: settings.shopPhone,
      shop_address: settings.shopAddress,
      receipt_footer: settings.receiptFooter,
      next_invoice_no: settings.nextInvoiceNo,
      next_purchase_no: settings.nextPurchaseNo,
      printer_name: settings.printerName,
      print_mode: settings.printMode,
      label_calibration: {
        ...settings.labelCalibration,
        __receiptConfig: settings.receiptConfig,
      },
      whatsapp_auto_send: settings.whatsappAutoSend,
      wa_provider: settings.waProvider,
      wa_cloud_phone_number_id: settings.waCloudPhoneNumberId,
      wa_cloud_access_token: settings.waCloudAccessToken,
      wa_cloud_template_name: settings.waCloudTemplateName,
      enable_gst: settings.enableGst,
      enable_loyalty: settings.enableLoyalty,
      updated_at: new Date().toISOString(),
    })
    .eq('id', 1);
  if (error) throw error;
}

export async function upsertItem(
  input: Omit<Item, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<Item> {
  const now = new Date().toISOString();
  const sb = getSupabaseClient();
  if (!sb) {
    const snap = readLocalSnapshot();
    const barcodeNorm = input.barcode.trim().toUpperCase();
    const dup = snap.items.find(
      (i) => i.barcode.toUpperCase() === barcodeNorm && i.id !== input.id
    );
    if (dup) {
      throw new Error(`Barcode "${barcodeNorm}" already belongs to "${dup.name}"`);
    }

    if (input.id) {
      const idx = snap.items.findIndex((i) => i.id === input.id);
      if (idx >= 0) {
        const updated: Item = {
          ...snap.items[idx],
          ...input,
          barcode: barcodeNorm,
          updatedAt: now,
        };
        snap.items[idx] = updated;
        writeLocalSnapshot(snap);
        return updated;
      }
    }

    const created: Item = {
      ...input,
      id: makeUuid(),
      barcode: barcodeNorm,
      createdAt: now,
      updatedAt: now,
    };
    snap.items.unshift(created);
    writeLocalSnapshot(snap);
    return created;
  }

  const row = {
    ...(input.id ? { id: input.id } : {}),
    barcode: input.barcode.trim().toUpperCase(),
    name: input.name.trim(),
    category: input.category.trim().toUpperCase() || 'GENERAL',
    size_range: input.sizeRange.trim() || 'FREE SIZE',
    unit: input.unit.trim().toUpperCase() || 'PCS',
    retail_price: input.retailPrice,
    default_discount_value: input.defaultDiscountValue,
    default_discount_type: input.defaultDiscountType,
    wholesale_price: input.wholesalePrice,
    purchase_price: input.purchasePrice,
    mrp: input.mrp,
    current_stock: input.currentStock,
    min_stock_alert: input.minStockAlert,
    tax_rate: input.taxRate,
    is_active: input.isActive,
    updated_at: now,
  };
  const { data, error } = await sb.from('items').upsert(row).select().single();
  if (error) throw error;
  return {
    id: data.id,
    barcode: data.barcode,
    name: data.name,
    category: data.category,
    sizeRange: data.size_range,
    unit: data.unit,
    retailPrice: Number(data.retail_price),
    defaultDiscountValue: Number(data.default_discount_value),
    defaultDiscountType: data.default_discount_type,
    wholesalePrice: Number(data.wholesale_price),
    purchasePrice: Number(data.purchase_price),
    mrp: Number(data.mrp),
    currentStock: Number(data.current_stock),
    minStockAlert: Number(data.min_stock_alert),
    taxRate: Number(data.tax_rate),
    isActive: data.is_active,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

export async function deleteItem(id: string): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) {
    const snap = readLocalSnapshot();
    snap.items = snap.items.filter((i) => i.id !== id);
    snap.tagQueue = snap.tagQueue.filter((t) => t.itemId !== id);
    writeLocalSnapshot(snap);
    return;
  }
  const { error } = await sb.from('items').delete().eq('id', id);
  if (error) throw error;
}

export async function bulkImportItems(
  rows: Array<Omit<Item, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<{ added: number; updated: number }> {
  const sb = getSupabaseClient();
  const now = new Date().toISOString();
  if (!sb) {
    const snap = readLocalSnapshot();
    let added = 0;
    let updated = 0;
    for (const r of rows) {
      const code = r.barcode.trim().toUpperCase();
      const idx = snap.items.findIndex((i) => i.barcode.toUpperCase() === code);
      if (idx >= 0) {
        snap.items[idx] = { ...snap.items[idx], ...r, barcode: code, updatedAt: now };
        updated += 1;
      } else {
        snap.items.push({ ...r, id: makeUuid(), barcode: code, createdAt: now, updatedAt: now });
        added += 1;
      }
    }
    writeLocalSnapshot(snap);
    return { added, updated };
  }

  let added = 0;
  let updated = 0;
  const existing = await sb.from('items').select('barcode');
  const existingSet = new Set((existing.data ?? []).map((e) => e.barcode.toUpperCase()));
  for (const r of rows) {
    const code = r.barcode.trim().toUpperCase();
    if (existingSet.has(code)) updated += 1;
    else added += 1;
  }
  const payload = rows.map((r) => ({
    barcode: r.barcode.trim().toUpperCase(),
    name: r.name.trim(),
    category: r.category.trim().toUpperCase() || 'GENERAL',
    size_range: r.sizeRange.trim() || 'FREE SIZE',
    unit: r.unit.trim().toUpperCase() || 'PCS',
    retail_price: r.retailPrice,
    default_discount_value: r.defaultDiscountValue,
    default_discount_type: r.defaultDiscountType,
    wholesale_price: r.wholesalePrice,
    purchase_price: r.purchasePrice,
    mrp: r.mrp,
    current_stock: r.currentStock,
    min_stock_alert: r.minStockAlert,
    tax_rate: r.taxRate,
    is_active: r.isActive,
    updated_at: now,
  }));
  const { error } = await sb.from('items').upsert(payload, { onConflict: 'barcode' });
  if (error) throw error;
  return { added, updated };
}

export async function upsertParty(
  input: Omit<Party, 'id' | 'createdAt' | 'currentBalance'> & { id?: string; currentBalance?: number }
): Promise<Party> {
  const now = new Date().toISOString();
  const mobileNorm = input.mobile.replace(/\D/g, '').slice(-10) || input.mobile.trim();
  const sb = getSupabaseClient();
  if (!sb) {
    const snap = readLocalSnapshot();
    if (mobileNorm) {
      const dup = snap.parties.find((p) => p.mobile === mobileNorm && p.id !== input.id);
      if (dup) {
        throw new Error(`Mobile ${mobileNorm} is already assigned to "${dup.name}"`);
      }
    }
    if (input.id) {
      const idx = snap.parties.findIndex((p) => p.id === input.id);
      if (idx >= 0) {
        const updated: Party = {
          ...snap.parties[idx],
          ...input,
          mobile: mobileNorm,
          currentBalance: input.currentBalance ?? snap.parties[idx].currentBalance,
        };
        snap.parties[idx] = updated;
        writeLocalSnapshot(snap);
        return updated;
      }
    }
    const created: Party = {
      ...input,
      id: makeUuid(),
      mobile: mobileNorm,
      currentBalance: input.currentBalance ?? input.openingBalance,
      createdAt: now,
    };
    snap.parties.unshift(created);
    writeLocalSnapshot(snap);
    return created;
  }

  const row = {
    ...(input.id ? { id: input.id } : {}),
    name: input.name.trim(),
    mobile: mobileNorm || null,
    party_type: input.partyType,
    address: input.address,
    opening_balance: input.openingBalance,
    current_balance: input.id ? input.currentBalance : input.openingBalance,
    gstin: input.gstin,
    loyalty_points: input.loyaltyPoints,
    notes: input.notes,
    updated_at: now,
  };
  const { data, error } = await sb.from('parties').upsert(row).select().single();
  if (error) throw error;
  return {
    id: data.id,
    name: data.name,
    mobile: data.mobile ?? '',
    partyType: data.party_type,
    address: data.address ?? '',
    openingBalance: Number(data.opening_balance),
    currentBalance: Number(data.current_balance),
    gstin: data.gstin ?? '',
    loyaltyPoints: Number(data.loyalty_points ?? 0),
    notes: data.notes ?? '',
    createdAt: data.created_at,
  };
}

function mapPaymentModeToAccountType(mode: string): CashAccount['accountType'] {
  const m = mode.toUpperCase();
  if (m === 'PHONEPE' || m === 'UPI' || m === 'GPAY') return 'UPI';
  if (m === 'CARD' || m === 'BANK') return 'BANK';
  return 'CASH';
}

export async function createSale(input: Omit<Sale, 'id' | 'invoiceNo'> & { invoiceNo?: string }): Promise<Sale> {
  const sb = getSupabaseClient();
  if (!sb) {
    const snap = readLocalSnapshot();
    const invoiceNo = input.invoiceNo?.trim() || String(snap.settings.nextInvoiceNo);
    if (!input.invoiceNo?.trim()) {
      snap.settings.nextInvoiceNo += 1;
    }

    const effectiveReceived = Math.min(input.amountReceived, input.netTotal);
    const balanceDue = round2(Math.max(0, input.netTotal - input.amountReceived));

    const sale: Sale = {
      ...input,
      id: makeUuid(),
      invoiceNo,
      balanceDue,
    };

    // Deduct stock
    for (const line of sale.items) {
      if (!line.itemId) continue;
      const item = snap.items.find((i) => i.id === line.itemId);
      if (item) {
        item.currentStock = round2(item.currentStock - line.qty);
        item.updatedAt = new Date().toISOString();
      }
    }

    // Update Party receivable if balanceDue > 0
    if (sale.partyId && balanceDue > 0) {
      const party = snap.parties.find((p) => p.id === sale.partyId);
      if (party) {
        party.currentBalance = round2(party.currentBalance + balanceDue);
      }
    }

    // Credit cash/UPI/bank accounts
    if (sale.paymentMode === 'SPLIT' && sale.paymentSplit.length > 0) {
      for (const s of sale.paymentSplit) {
        if (s.mode !== 'CREDIT' && s.amount > 0) {
          const t = mapPaymentModeToAccountType(s.mode);
          const acct = snap.cashAccounts.find((a) => a.accountType === t);
          if (acct) acct.balance = round2(acct.balance + s.amount);
        }
      }
    } else if (sale.paymentMode !== 'CREDIT' && effectiveReceived > 0) {
      const t = mapPaymentModeToAccountType(sale.paymentMode);
      const acct = snap.cashAccounts.find((a) => a.accountType === t);
      if (acct) acct.balance = round2(acct.balance + effectiveReceived);
    }

    snap.sales.unshift(sale);
    writeLocalSnapshot(snap);
    return sale;
  }

  const { data, error } = await sb.rpc('create_sale_tx', { payload: input });
  if (error) throw error;
  return {
    ...input,
    id: data.id,
    invoiceNo: data.invoiceNo,
  };
}

export async function createPurchase(
  input: Omit<Purchase, 'id' | 'purchaseNo'> & { purchaseNo?: string }
): Promise<Purchase> {
  const sb = getSupabaseClient();
  if (!sb) {
    const snap = readLocalSnapshot();
    const purchaseNo = input.purchaseNo?.trim() || `PUR-${snap.settings.nextPurchaseNo}`;
    if (!input.purchaseNo?.trim()) {
      snap.settings.nextPurchaseNo += 1;
    }

    const balanceDue = round2(Math.max(0, input.totalAmount - input.amountPaid));
    const purchase: Purchase = {
      ...input,
      id: makeUuid(),
      purchaseNo,
      balanceDue,
    };

    for (const line of purchase.items) {
      if (!line.itemId) continue;
      const item = snap.items.find((i) => i.id === line.itemId);
      if (item) {
        item.currentStock = round2(item.currentStock + line.qty);
        item.purchasePrice = line.purchaseRate;
        if (line.retailPriceSnapshot > 0) item.retailPrice = line.retailPriceSnapshot;
        if (line.wholesalePriceSnapshot > 0) item.wholesalePrice = line.wholesalePriceSnapshot;
        item.updatedAt = new Date().toISOString();
      }
    }

    if (purchase.partyId && balanceDue > 0) {
      const party = snap.parties.find((p) => p.id === purchase.partyId);
      if (party) {
        party.currentBalance = round2(party.currentBalance - balanceDue);
      }
    }

    if (purchase.paymentMode !== 'CREDIT' && purchase.amountPaid > 0) {
      const t = mapPaymentModeToAccountType(purchase.paymentMode);
      const acct = snap.cashAccounts.find((a) => a.accountType === t);
      if (acct) acct.balance = round2(acct.balance - purchase.amountPaid);
    }

    snap.purchases.unshift(purchase);
    writeLocalSnapshot(snap);
    return purchase;
  }

  const { data, error } = await sb.rpc('create_purchase_tx', { payload: input });
  if (error) throw error;
  return {
    ...input,
    id: data.id,
    purchaseNo: data.purchaseNo,
  };
}

export async function recordPayment(input: Omit<PaymentRecord, 'id'>): Promise<PaymentRecord> {
  const sb = getSupabaseClient();
  if (!sb) {
    const snap = readLocalSnapshot();
    const rec: PaymentRecord = { ...input, id: makeUuid() };

    if (rec.paymentType === 'PAYMENT_IN') {
      if (rec.partyId) {
        const party = snap.parties.find((p) => p.id === rec.partyId);
        if (party) party.currentBalance = round2(party.currentBalance - rec.amount);
      }
      if (rec.saleId) {
        const sale = snap.sales.find((s) => s.id === rec.saleId);
        if (sale) {
          sale.amountReceived = round2(sale.amountReceived + rec.amount);
          sale.balanceDue = round2(Math.max(0, sale.netTotal - sale.amountReceived));
        }
      }
      const acct =
        snap.cashAccounts.find((a) => a.id === rec.cashAccountId) ??
        snap.cashAccounts.find((a) => a.accountType === mapPaymentModeToAccountType(rec.mode));
      if (acct) acct.balance = round2(acct.balance + rec.amount);
    } else if (rec.paymentType === 'PAYMENT_OUT') {
      if (rec.partyId) {
        const party = snap.parties.find((p) => p.id === rec.partyId);
        if (party) party.currentBalance = round2(party.currentBalance + rec.amount);
      }
      if (rec.purchaseId) {
        const pur = snap.purchases.find((p) => p.id === rec.purchaseId);
        if (pur) {
          pur.amountPaid = round2(pur.amountPaid + rec.amount);
          pur.balanceDue = round2(Math.max(0, pur.totalAmount - pur.amountPaid));
        }
      }
      const acct =
        snap.cashAccounts.find((a) => a.id === rec.cashAccountId) ??
        snap.cashAccounts.find((a) => a.accountType === mapPaymentModeToAccountType(rec.mode));
      if (acct) acct.balance = round2(acct.balance - rec.amount);
    } else if (rec.paymentType === 'TRANSFER') {
      const fromAcct = snap.cashAccounts.find((a) => a.id === rec.cashAccountId);
      const toAcct = snap.cashAccounts.find((a) => a.id === rec.toCashAccountId);
      if (fromAcct) fromAcct.balance = round2(fromAcct.balance - rec.amount);
      if (toAcct) toAcct.balance = round2(toAcct.balance + rec.amount);
    }

    snap.payments.unshift(rec);
    writeLocalSnapshot(snap);
    return rec;
  }

  const { data, error } = await sb
    .from('payments')
    .insert({
      payment_type: input.paymentType,
      payment_date: input.paymentDate,
      party_id: input.partyId ?? null,
      party_name: input.partyName,
      cash_account_id: input.cashAccountId ?? null,
      to_cash_account_id: input.toCashAccountId ?? null,
      sale_id: input.saleId ?? null,
      purchase_id: input.purchaseId ?? null,
      amount: input.amount,
      mode: input.mode,
      notes: input.notes,
    })
    .select()
    .single();
  if (error) throw error;

  // Apply party / account balance updates cleanly
  if (input.paymentType === 'PAYMENT_IN') {
    if (input.partyId) {
      const { data: p } = await sb.from('parties').select('current_balance').eq('id', input.partyId).single();
      if (p) {
        await sb
          .from('parties')
          .update({ current_balance: round2(Number(p.current_balance) - input.amount) })
          .eq('id', input.partyId);
      }
    }
    if (input.saleId) {
      const { data: s } = await sb.from('sales').select('amount_received, net_total').eq('id', input.saleId).single();
      if (s) {
        const newRec = round2(Number(s.amount_received) + input.amount);
        await sb
          .from('sales')
          .update({
            amount_received: newRec,
            balance_due: round2(Math.max(0, Number(s.net_total) - newRec)),
          })
          .eq('id', input.saleId);
      }
    }
    if (input.cashAccountId) {
      const { data: a } = await sb.from('cash_accounts').select('balance').eq('id', input.cashAccountId).single();
      if (a) {
        await sb
          .from('cash_accounts')
          .update({ balance: round2(Number(a.balance) + input.amount) })
          .eq('id', input.cashAccountId);
      }
    }
  } else if (input.paymentType === 'PAYMENT_OUT') {
    if (input.partyId) {
      const { data: p } = await sb.from('parties').select('current_balance').eq('id', input.partyId).single();
      if (p) {
        await sb
          .from('parties')
          .update({ current_balance: round2(Number(p.current_balance) + input.amount) })
          .eq('id', input.partyId);
      }
    }
    if (input.cashAccountId) {
      const { data: a } = await sb.from('cash_accounts').select('balance').eq('id', input.cashAccountId).single();
      if (a) {
        await sb
          .from('cash_accounts')
          .update({ balance: round2(Number(a.balance) - input.amount) })
          .eq('id', input.cashAccountId);
      }
    }
  } else if (input.paymentType === 'TRANSFER' && input.cashAccountId && input.toCashAccountId) {
    const [{ data: f }, { data: t }] = await Promise.all([
      sb.from('cash_accounts').select('balance').eq('id', input.cashAccountId).single(),
      sb.from('cash_accounts').select('balance').eq('id', input.toCashAccountId).single(),
    ]);
    if (f) {
      await sb
        .from('cash_accounts')
        .update({ balance: round2(Number(f.balance) - input.amount) })
        .eq('id', input.cashAccountId);
    }
    if (t) {
      await sb
        .from('cash_accounts')
        .update({ balance: round2(Number(t.balance) + input.amount) })
        .eq('id', input.toCashAccountId);
    }
  }

  return { ...input, id: data.id };
}

export async function queueTags(
  entries: Array<Omit<TagQueueEntry, 'id' | 'status' | 'createdAt'>>
): Promise<void> {
  if (entries.length === 0) return;
  const now = new Date().toISOString();
  const sb = getSupabaseClient();
  if (!sb) {
    const snap = readLocalSnapshot();
    for (const e of entries) {
      const existingPending = snap.tagQueue.find(
        (t) => t.status === 'PENDING' && t.barcode === e.barcode
      );
      if (existingPending) {
        existingPending.qtyToPrint += e.qtyToPrint;
      } else {
        snap.tagQueue.unshift({
          ...e,
          id: makeUuid(),
          status: 'PENDING',
          createdAt: now,
        });
      }
    }
    writeLocalSnapshot(snap);
    return;
  }

  const payload = entries.map((e) => ({
    item_id: e.itemId ?? null,
    barcode: e.barcode,
    item_name: e.itemName,
    size_range: e.sizeRange,
    retail_price: e.retailPrice,
    mrp: e.mrp,
    qty_to_print: e.qtyToPrint,
    source: e.source,
    status: 'PENDING',
  }));
  const { error } = await sb.from('tag_print_queue').insert(payload);
  if (error) throw error;
}

export async function updateTagQueueQty(id: string, qtyToPrint: number): Promise<void> {
  const safeQty = Math.max(1, Math.round(qtyToPrint));
  const sb = getSupabaseClient();
  if (!sb) {
    const snap = readLocalSnapshot();
    const row = snap.tagQueue.find((t) => t.id === id);
    if (row) row.qtyToPrint = safeQty;
    writeLocalSnapshot(snap);
    return;
  }
  const { error } = await sb.from('tag_print_queue').update({ qty_to_print: safeQty }).eq('id', id);
  if (error) throw error;
}

export async function removeTagQueueEntry(id: string): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) {
    const snap = readLocalSnapshot();
    snap.tagQueue = snap.tagQueue.filter((t) => t.id !== id);
    writeLocalSnapshot(snap);
    return;
  }
  const { error } = await sb.from('tag_print_queue').delete().eq('id', id);
  if (error) throw error;
}

export async function markTagsPrinted(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const sb = getSupabaseClient();
  if (!sb) {
    const snap = readLocalSnapshot();
    for (const t of snap.tagQueue) {
      if (ids.includes(t.id)) t.status = 'PRINTED';
    }
    writeLocalSnapshot(snap);
    return;
  }
  const { error } = await sb
    .from('tag_print_queue')
    .update({ status: 'PRINTED' })
    .in('id', ids);
  if (error) throw error;
}

export async function clearCompletedTagQueue(): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) {
    const snap = readLocalSnapshot();
    snap.tagQueue = snap.tagQueue.filter((t) => t.status === 'PENDING');
    writeLocalSnapshot(snap);
    return;
  }
  const { error } = await sb.from('tag_print_queue').delete().eq('status', 'PRINTED');
  if (error) throw error;
}

export function exportLocalSnapshotJson(): string {
  return JSON.stringify(readLocalSnapshot(), null, 2);
}

export function importLocalSnapshotJson(rawJson: string): AppDataSnapshot {
  const parsed = JSON.parse(rawJson) as AppDataSnapshot;
  if (!parsed || !parsed.settings || !Array.isArray(parsed.items)) {
    throw new Error('Invalid KST_BILLS backup JSON file');
  }
  writeLocalSnapshot(parsed);
  return parsed;
}

export function resetLocalDemoData(): AppDataSnapshot {
  const fresh = createDefaultSnapshot();
  fresh.items = [];
  fresh.parties = [];
  fresh.sales = [];
  fresh.purchases = [];
  fresh.payments = [];
  fresh.tagQueue = [];
  writeLocalSnapshot(fresh);
  return fresh;
}

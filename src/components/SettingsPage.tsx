import React from 'react';
import {
  CheckCircle2,
  Cloud,
  Database,
  Download,
  Printer,
  RefreshCw,
  Upload,
} from 'lucide-react';
import type { AppDataSnapshot, ShopSettings } from '../types';
import {
  exportLocalSnapshotJson,
  getSavedSupabaseConfig,
  importLocalSnapshotJson,
  resetLocalDemoData,
  saveSupabaseConfig,
} from '../lib/db';
import {
  listAvailablePrinters,
  printReceipt,
  type PrinterDevice,
} from '../lib/printerBridge';

interface SettingsPageProps {
  data: AppDataSnapshot;
  storageMode: 'SUPABASE' | 'LOCAL';
  onSaveSettings: (settings: ShopSettings) => Promise<void>;
  onReloadAll: () => Promise<void>;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  data,
  storageMode,
  onSaveSettings,
  onReloadAll,
}) => {
  const [form, setForm] = React.useState<ShopSettings>(data.settings);
  const [printers, setPrinters] = React.useState<PrinterDevice[]>([]);
  const savedCfg = getSavedSupabaseConfig();
  const [sbUrl, setSbUrl] = React.useState(savedCfg?.url ?? '');
  const [sbKey, setSbKey] = React.useState(savedCfg?.anonKey ?? '');
  const [msg, setMsg] = React.useState<string | null>(null);
  const jsonInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setForm(data.settings);
  }, [data.settings]);

  React.useEffect(() => {
    void listAvailablePrinters().then(setPrinters);
  }, []);

  function notify(text: string) {
    setMsg(text);
    setTimeout(() => setMsg((c) => (c === text ? null : c)), 4000);
  }

  async function handleSaveShop(e: React.FormEvent) {
    e.preventDefault();
    await onSaveSettings(form);
    notify('Shop & TSC TE244 settings saved!');
  }

  async function handleTestReceipt() {
    const sampleSale = {
      id: 'test-receipt',
      docType: 'SALE' as const,
      invoiceNo: String(form.nextInvoiceNo),
      saleDate: new Date().toISOString(),
      customerName: 'Test Customer (3-inch Roll)',
      customerMobile: '9822001122',
      pricingMode: 'RETAIL' as const,
      subtotal: 700,
      itemDiscountTotal: 350,
      billDiscountValue: 0,
      billDiscountType: 'FLAT' as const,
      billDiscountAmount: 0,
      additionalCharges: 0,
      netTotal: 350,
      amountReceived: 500,
      balanceDue: 0,
      paymentMode: 'CASH' as const,
      paymentSplit: [],
      remarks: 'TSC TE244 3-inch Receipt Alignment Test',
      items: [
        {
          barcode: 'ALP260',
          itemName: 'ALPHINE NIGHTY',
          sizeRange: 'M-XXL',
          qty: 1,
          unit: 'PCS',
          unitPrice: 700,
          discountValue: 50,
          discountType: 'PERCENT' as const,
          discountAmount: 350,
          lineTotal: 350,
          purchasePriceSnapshot: 210,
        },
      ],
    };
    const res = await printReceipt(sampleSale, form, true);
    notify(
      res.success
        ? `Sent test 3-inch receipt to ${form.printerName}`
        : `Print failed: ${res.failureReason || 'Check printer'}`
    );
  }

  async function handleConnectSupabase(e: React.FormEvent) {
    e.preventDefault();
    if (!sbUrl.trim() || !sbKey.trim()) {
      saveSupabaseConfig(null);
      await onReloadAll();
      notify('Switched back to Local Storage mode');
      return;
    }
    saveSupabaseConfig({ url: sbUrl.trim(), anonKey: sbKey.trim() });
    try {
      await onReloadAll();
      notify('Connected to Supabase PostgreSQL!');
    } catch (err) {
      saveSupabaseConfig(null);
      notify(
        `Connection failed (make sure 001_init.sql ran in Supabase SQL Editor): ${
          err instanceof Error ? err.message : 'Error'
        }`
      );
    }
  }

  function handleExportJson() {
    const json = exportLocalSnapshotJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `KST_BILLS_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-lg font-bold text-slate-900">Settings, Printer & Cloud Sync</h1>
      </div>

      {msg && (
        <div className="px-4 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" /> {msg}
        </div>
      )}

      {/* Shop Profile & Printer Settings */}
      <form
        onSubmit={handleSaveShop}
        className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 shadow-xs"
      >
        <h2 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-2">
          Shop Details & TSC TE244 Printer
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Shop Name</label>
            <input
              type="text"
              value={form.shopName}
              onChange={(e) => setForm({ ...form, shopName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 font-bold"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Shop Phone</label>
            <input
              type="text"
              value={form.shopPhone}
              onChange={(e) => setForm({ ...form, shopPhone: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-600 mb-1">Shop Address</label>
            <input
              type="text"
              value={form.shopAddress}
              onChange={(e) => setForm({ ...form, shopAddress: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-600 mb-1">Receipt Footer</label>
            <input
              type="text"
              value={form.receiptFooter}
              onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Next Invoice No</label>
            <input
              type="number"
              value={form.nextInvoiceNo}
              onChange={(e) => setForm({ ...form, nextInvoiceNo: Number(e.target.value) || 1 })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 font-bold"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Thermal Printer Name {printers.length > 0 ? '(Detected Windows Printers)' : ''}
            </label>
            {printers.length > 0 ? (
              <select
                value={form.printerName}
                onChange={(e) => setForm({ ...form, printerName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
              >
                {printers.map((p) => (
                  <option key={p.name} value={p.name}>
                    {p.name} {p.isDefault ? '(Default)' : ''}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={form.printerName}
                onChange={(e) => setForm({ ...form, printerName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-semibold"
              />
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <button
            type="button"
            onClick={() => void handleTestReceipt()}
            className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Test 3&quot; Receipt Print
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
          >
            Save Shop Settings
          </button>
        </div>
      </form>

      {/* Cloud PostgreSQL (Supabase) Connection */}
      <form
        onSubmit={handleConnectSupabase}
        className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <div className="flex items-center gap-2">
            {storageMode === 'SUPABASE' ? (
              <Cloud className="w-4 h-4 text-emerald-600" />
            ) : (
              <Database className="w-4 h-4 text-amber-600" />
            )}
            <h2 className="text-sm font-bold text-slate-900">
              PostgreSQL Cloud Sync (Supabase — Anywhere Mobile Access)
            </h2>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
              storageMode === 'SUPABASE'
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-amber-100 text-amber-800'
            }`}
          >
            {storageMode === 'SUPABASE' ? 'Connected to PostgreSQL' : 'Currently Running Locally'}
          </span>
        </div>

        <p className="text-xs text-slate-600">
          When you&apos;re ready for Mobile access anywhere over the internet, run{' '}
          <code className="bg-slate-100 px-1.5 py-0.5 rounded">supabase/migrations/001_init.sql</code> in a free
          Supabase project SQL Editor and enter your Project URL &amp; Anon Key below:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Supabase Project URL</label>
            <input
              type="url"
              value={sbUrl}
              onChange={(e) => setSbUrl(e.target.value)}
              placeholder="https://xxxxx.supabase.co"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Supabase Anon Public Key</label>
            <input
              type="password"
              value={sbKey}
              onChange={(e) => setSbKey(e.target.value)}
              placeholder="eyJhbGci..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
            />
          </div>
        </div>

        <div className="flex flex-wrap justify-between items-center gap-2 pt-1">
          <span className="text-[11px] text-slate-500">
            Leave both blank and click Save to stay in Local Mode.
          </span>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
          >
            Save & Test Connection
          </button>
        </div>
      </form>

      {/* Local Backups & Future Roadmap Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Local Backup & Reset</h3>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export Backup JSON
            </button>
            <input
              ref={jsonInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const txt = await file.text();
                importLocalSnapshotJson(txt);
                await onReloadAll();
                notify('Restored local backup successfully');
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" /> Restore JSON
            </button>
            <button
              type="button"
              onClick={async () => {
                if (confirm('Clear sample items & start with a blank shop database?')) {
                  resetLocalDemoData();
                  await onReloadAll();
                  notify('Cleared sample data');
                }
              }}
              className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Start Blank
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
          <h3 className="text-sm font-bold text-slate-900">Future Modules (Schema Ready)</h3>
          <ul className="text-xs text-slate-600 space-y-1">
            <li>• <b>Phase 1.5 — Custom Returns / Exchanges:</b> Waiting on your custom garment return rules.</li>
            <li>• <b>Phase 2 (2–3 yrs) — GST Billing:</b> Dormant `tax_rate` & `enable_gst` ready (`OFF`).</li>
            <li>• <b>Phase 2 (2–3 yrs) — Loyalty & Estimates:</b> Dormant `loyalty_points` & `doc_type` ready (`OFF`).</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

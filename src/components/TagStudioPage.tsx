import React from 'react';
import {
  Check,
  Code,
  Plus,
  Printer,
  RefreshCw,
  Sliders,
  Trash2,
} from 'lucide-react';
import type { AppDataSnapshot, Item, LabelCalibration, ShopSettings } from '../types';
import {
  buildTsplStickerScript,
  expandTagQueue,
  renderCode128SvgDataUri,
} from '../lib/printLayouts';
import { printBarcodeTags } from '../lib/printerBridge';
import { formatInr } from '../lib/format';

interface TagStudioPageProps {
  data: AppDataSnapshot;
  onQueueManualTag: (item: Item, qty: number) => Promise<void>;
  onUpdateQty: (id: string, qty: number) => Promise<void>;
  onRemoveQueueEntry: (id: string) => Promise<void>;
  onMarkPrinted: (ids: string[]) => Promise<void>;
  onClearPrinted: () => Promise<void>;
  onSaveSettings: (settings: ShopSettings) => Promise<void>;
}

export const TagStudioPage: React.FC<TagStudioPageProps> = ({
  data,
  onQueueManualTag,
  onUpdateQty,
  onRemoveQueueEntry,
  onMarkPrinted,
  onClearPrinted,
  onSaveSettings,
}) => {
  const [selectedItemId, setSelectedItemId] = React.useState<string>(data.items[0]?.id ?? '');
  const [manualQty, setManualQty] = React.useState('4');
  const [cal, setCal] = React.useState<LabelCalibration>(data.settings.labelCalibration);
  const [printMode, setPrintMode] = React.useState(data.settings.printMode);
  const [showTspl, setShowTspl] = React.useState(false);
  const [printing, setPrinting] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    setCal(data.settings.labelCalibration);
    setPrintMode(data.settings.printMode);
  }, [data.settings]);

  const pendingEntries = data.tagQueue.filter((t) => t.status === 'PENDING');
  const printedEntries = data.tagQueue.filter((t) => t.status === 'PRINTED');
  const expandedPending = expandTagQueue(pendingEntries);

  // Preview sample: either first 2 queued labels or selected item duplicated 2-up
  const previewItem =
    data.items.find((i) => i.id === selectedItemId) ?? data.items[0];
  const previewPair =
    expandedPending.length > 0
      ? expandedPending.slice(0, 2)
      : previewItem
        ? [
            {
              barcode: previewItem.barcode,
              itemName: previewItem.name,
              sizeRange: previewItem.sizeRange,
              retailPrice: previewItem.retailPrice,
              mrp: previewItem.mrp,
            },
            {
              barcode: previewItem.barcode,
              itemName: previewItem.name,
              sizeRange: previewItem.sizeRange,
              retailPrice: previewItem.retailPrice,
              mrp: previewItem.mrp,
            },
          ]
        : [];

  function notify(msg: string) {
    setMessage(msg);
    setTimeout(() => setMessage((m) => (m === msg ? null : m)), 4000);
  }

  async function saveCalibration() {
    await onSaveSettings({
      ...data.settings,
      printMode,
      labelCalibration: cal,
    });
    notify('Saved 50×38mm 2-up TSC TE244 label settings');
  }

  async function handlePrintAllQueued() {
    if (expandedPending.length === 0) {
      notify('Tag queue is empty. Add items above first.');
      return;
    }
    setPrinting(true);
    try {
      const updatedSettings: ShopSettings = {
        ...data.settings,
        printMode,
        labelCalibration: cal,
      };
      const res = await printBarcodeTags(expandedPending, updatedSettings, cal);
      if (res.success) {
        await onMarkPrinted(pendingEntries.map((p) => p.id));
        notify(`Sent ${expandedPending.length} tags (${Math.ceil(expandedPending.length / 2)} rows) to ${updatedSettings.printerName}`);
      } else {
        notify(`Print error: ${res.failureReason || 'Unknown printer error'}`);
      }
    } finally {
      setPrinting(false);
    }
  }

  async function handleTestOneRow() {
    if (previewPair.length === 0) return;
    setPrinting(true);
    try {
      const updatedSettings: ShopSettings = {
        ...data.settings,
        printMode,
        labelCalibration: cal,
      };
      const res = await printBarcodeTags(previewPair, updatedSettings, cal);
      notify(
        res.success
          ? `Test row (2 tags) sent to ${updatedSettings.printerName}`
          : `Print error: ${res.failureReason || 'Check printer connection'}`
      );
    } finally {
      setPrinting(false);
    }
  }

  const tsplPreview = React.useMemo(
    () =>
      buildTsplStickerScript(
        expandedPending.length > 0 ? expandedPending.slice(0, 4) : previewPair,
        { ...data.settings, printMode, labelCalibration: cal },
        cal
      ),
    [expandedPending, previewPair, data.settings, printMode, cal]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-bold text-slate-900">
          Tag Studio — 50×38mm 2-Up Stickers (TSC TE244)
        </h1>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={printing || previewPair.length === 0}
            onClick={() => void handleTestOneRow()}
            className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
          >
            Test Print 1 Row (2 Tags)
          </button>
          <button
            type="button"
            disabled={printing || expandedPending.length === 0}
            onClick={() => void handlePrintAllQueued()}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shadow cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print All Queued ({expandedPending.length} Tags)
          </button>
        </div>
      </div>

      {message && (
        <div className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left 2 Columns: Add to Queue + Pending Batch List */}
        <div className="lg:col-span-2 space-y-4">
          {/* Quick Queue Picker */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const item = data.items.find((i) => i.id === selectedItemId);
              if (!item) return;
              await onQueueManualTag(item, Math.max(1, Number(manualQty) || 1));
              notify(`Added ${manualQty} tags for ${item.barcode}`);
            }}
            className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-end gap-3"
          >
            <div className="flex-1 min-w-[200px]">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Select Garment Item to Queue
              </label>
              <select
                value={selectedItemId}
                onChange={(e) => setSelectedItemId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
              >
                {data.items.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.barcode} — {i.name} ({i.sizeRange}) · {formatInr(i.retailPrice)}
                  </option>
                ))}
              </select>
            </div>
            <div className="w-24">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Qty</label>
              <input
                type="number"
                min="1"
                value={manualQty}
                onChange={(e) => setManualQty(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-bold"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Queue Tags
            </button>
          </form>

          {/* Pending Queue Table */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">
                Pending Print Queue ({expandedPending.length} stickers /{' '}
                {Math.ceil(expandedPending.length / 2)} rows on 2-up roll)
              </h2>
              {printedEntries.length > 0 && (
                <button
                  type="button"
                  onClick={() => void onClearPrinted()}
                  className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Clear Printed History ({printedEntries.length})
                </button>
              )}
            </div>

            {pendingEntries.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                No tags pending. Queue tags above, from the Items list, or right after entering a Purchase Bill!
              </div>
            ) : (
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3">Barcode</th>
                    <th className="py-2 px-3">Item Name</th>
                    <th className="py-2 px-3">Size</th>
                    <th className="py-2 px-3 text-right">Rate</th>
                    <th className="py-2 px-3 w-28 text-center">Sticker Qty</th>
                    <th className="py-2 px-3 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pendingEntries.map((entry) => (
                    <tr key={entry.id}>
                      <td className="py-2 px-3 font-mono font-bold">{entry.barcode}</td>
                      <td className="py-2 px-3 font-semibold">{entry.itemName}</td>
                      <td className="py-2 px-3">{entry.sizeRange}</td>
                      <td className="py-2 px-3 text-right font-bold">
                        {formatInr(entry.retailPrice)}
                      </td>
                      <td className="py-1.5 px-3 text-center">
                        <input
                          type="number"
                          min="1"
                          value={entry.qtyToPrint}
                          onChange={(e) =>
                            void onUpdateQty(entry.id, Math.max(1, Number(e.target.value) || 1))
                          }
                          className="w-16 text-center py-1 rounded border border-slate-300 font-bold"
                        />
                      </td>
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => void onRemoveQueueEntry(entry.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Right Column: Live 2-Up Visual Preview + Calibration Controls */}
        <div className="space-y-4">
          {/* Live 2-up 50x38mm visual strip preview */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">2-Up Row Preview (100×38mm)</h2>
              <span className="text-[11px] font-mono bg-slate-100 px-2 py-0.5 rounded">
                {cal.labelWidthMm}×{cal.labelHeightMm}mm
              </span>
            </div>

            <div className="bg-slate-200/70 p-3 rounded-lg flex justify-center">
              <div className="grid grid-cols-2 gap-1.5 w-full max-w-[320px]">
                {[0, 1].map((col) => {
                  const tag = previewPair[col];
                  if (!tag) {
                    return (
                      <div
                        key={col}
                        className="bg-white/60 border border-dashed border-slate-300 rounded h-32"
                      />
                    );
                  }
                  const bc = renderCode128SvgDataUri(tag.barcode);
                  return (
                    <div
                      key={col}
                      className="bg-white border border-slate-300 rounded p-2 flex flex-col justify-between text-center shadow-2xs aspect-[50/38]"
                    >
                      {cal.showShopName && (
                        <div className="text-[9px] font-extrabold uppercase tracking-wider truncate">
                          {data.settings.shopName}
                        </div>
                      )}
                      <div className="text-[10px] font-bold truncate">{tag.itemName}</div>
                      <div className="flex items-center justify-between px-1">
                        {cal.showSize ? (
                          <span className="text-[9px] font-bold border border-slate-800 px-1">
                            {tag.sizeRange}
                          </span>
                        ) : (
                          <span />
                        )}
                        <span className="text-xs font-extrabold">{formatInr(tag.retailPrice)}</span>
                      </div>
                      {cal.showMrp && tag.mrp > tag.retailPrice && (
                        <div className="text-[8px] line-through text-slate-500">
                          MRP {formatInr(tag.mrp)}
                        </div>
                      )}
                      <img src={bc} alt={tag.barcode} className="w-full h-11 object-contain" />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => setShowTspl((v) => !v)}
                className="text-xs font-semibold text-sky-600 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Code className="w-3.5 h-3.5" /> {showTspl ? 'Hide TSPL-EZ' : 'Inspect TSPL-EZ Commands'}
              </button>
              <span className="text-[11px] text-slate-500">Printer: {data.settings.printerName}</span>
            </div>

            {showTspl && (
              <pre className="p-2.5 rounded-lg bg-slate-900 text-emerald-300 text-[10px] font-mono overflow-x-auto max-h-40">
                {tsplPreview}
              </pre>
            )}
          </div>

          {/* Calibration Panel */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-sky-600" />
              <h2 className="text-sm font-bold text-slate-800">TSC TE244 Calibration</h2>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Print Engine Mode
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['DRIVER', 'TSPL'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPrintMode(m)}
                    className={`py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                      printMode === m
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-slate-50 border-slate-300 text-slate-700'
                    }`}
                  >
                    {m === 'DRIVER' ? 'Windows Driver (₹)' : 'Raw TSPL-EZ (Fast)'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block text-[11px] text-slate-500">Label W (mm)</label>
                <input
                  type="number"
                  step="0.5"
                  value={cal.labelWidthMm}
                  onChange={(e) => setCal({ ...cal, labelWidthMm: Number(e.target.value) })}
                  className="w-full px-2 py-1 rounded border border-slate-300 font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500">Label H (mm)</label>
                <input
                  type="number"
                  step="0.5"
                  value={cal.labelHeightMm}
                  onChange={(e) => setCal({ ...cal, labelHeightMm: Number(e.target.value) })}
                  className="w-full px-2 py-1 rounded border border-slate-300 font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500">Center Gap (mm)</label>
                <input
                  type="number"
                  step="0.5"
                  value={cal.colGapMm}
                  onChange={(e) => setCal({ ...cal, colGapMm: Number(e.target.value) })}
                  className="w-full px-2 py-1 rounded border border-slate-300 font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500">Row Gap (mm)</label>
                <input
                  type="number"
                  step="0.5"
                  value={cal.rowGapMm}
                  onChange={(e) => setCal({ ...cal, rowGapMm: Number(e.target.value) })}
                  className="w-full px-2 py-1 rounded border border-slate-300 font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500">Offset X (mm)</label>
                <input
                  type="number"
                  step="0.5"
                  value={cal.offsetXmm}
                  onChange={(e) => setCal({ ...cal, offsetXmm: Number(e.target.value) })}
                  className="w-full px-2 py-1 rounded border border-slate-300 font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500">Offset Y (mm)</label>
                <input
                  type="number"
                  step="0.5"
                  value={cal.offsetYmm}
                  onChange={(e) => setCal({ ...cal, offsetYmm: Number(e.target.value) })}
                  className="w-full px-2 py-1 rounded border border-slate-300 font-semibold"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-3 text-xs pt-1">
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cal.showShopName}
                  onChange={(e) => setCal({ ...cal, showShopName: e.target.checked })}
                />
                Shop Name
              </label>
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cal.showSize}
                  onChange={(e) => setCal({ ...cal, showSize: e.target.checked })}
                />
                Size
              </label>
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cal.showMrp}
                  onChange={(e) => setCal({ ...cal, showMrp: e.target.checked })}
                />
                MRP
              </label>
            </div>

            <button
              type="button"
              onClick={() => void saveCalibration()}
              className="w-full py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" /> Save Calibration
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

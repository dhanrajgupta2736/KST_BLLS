import React from 'react';
import { Layout, type NavSection } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { PosScreen } from './components/PosScreen';
import { ItemsPage } from './components/ItemsPage';
import { TagStudioPage } from './components/TagStudioPage';
import { SalesPage } from './components/SalesPage';
import { PurchasesPage } from './components/PurchasesPage';
import { PartiesPage } from './components/PartiesPage';
import { CashAndReportsPage } from './components/CashAndReportsPage';
import { SettingsPage } from './components/SettingsPage';
import { WhatsAppConnectModal } from './components/WhatsAppConnectModal';
import type { AppDataSnapshot, Item, Party, PaymentRecord, Purchase, Sale, ShopSettings } from './types';
import {
  bulkImportItems,
  clearCompletedTagQueue,
  createPurchase,
  createSale,
  deleteItem,
  getStorageMode,
  loadSnapshot,
  markTagsPrinted,
  queueTags,
  recordPayment,
  removeTagQueueEntry,
  saveSettings,
  updateTagQueueQty,
  upsertItem,
  upsertParty,
} from './lib/db';
import { getWhatsAppStatus, type WhatsAppState } from './lib/whatsappClient';

export function App() {
  const [activeTab, setActiveTab] = React.useState<NavSection>('dashboard');
  const [data, setData] = React.useState<AppDataSnapshot | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [globalSearch, setGlobalSearch] = React.useState('');
  const [waModalOpen, setWaModalOpen] = React.useState(false);
  const [waStatus, setWaStatus] = React.useState<WhatsAppState>({
    status: 'DISCONNECTED',
    qrDataUrl: null,
    phoneNumber: null,
    name: null,
    lastError: null,
  });

  const refresh = React.useCallback(async () => {
    try {
      setLoadError(null);
      const snap = await loadSnapshot();
      setData(snap);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void refresh();
    void getWhatsAppStatus().then(setWaStatus);
  }, [refresh]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        setActiveTab((curr) => (curr === 'pos' ? 'dashboard' : 'pos'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (loading || !data) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#f3f5f8] p-4">
        <div className="bg-white rounded-lg border border-[#dde3ec] p-6 max-w-sm w-full text-center space-y-2">
          <div className="text-sm font-bold text-slate-900">Loading KST Bills...</div>
          {loadError && (
            <div className="text-xs text-rose-600 font-medium">{loadError}</div>
          )}
        </div>
      </div>
    );
  }

  const storageMode = getStorageMode();
  const pendingTagCount = data.tagQueue
    .filter((t) => t.status === 'PENDING')
    .reduce((sum, t) => sum + t.qtyToPrint, 0);

  async function handleSaveSale(saleInput: Omit<Sale, 'id' | 'invoiceNo'>) {
    const saved = await createSale(saleInput);
    await refresh();
    return saved;
  }

  async function handleQuickCreateParty(input: {
    name: string;
    mobile: string;
    partyType: 'RETAIL' | 'WHOLESALE';
  }): Promise<Party> {
    const saved = await upsertParty({
      name: input.name,
      mobile: input.mobile,
      partyType: input.partyType,
      address: '',
      openingBalance: 0,
      gstin: '',
      loyaltyPoints: 0,
      notes: 'Created from POS',
    });
    await refresh();
    return saved;
  }

  async function handleSaveItem(
    item: Omit<Item, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) {
    const saved = await upsertItem(item);
    await refresh();
    return saved;
  }

  async function handleDeleteItem(id: string) {
    await deleteItem(id);
    await refresh();
  }

  async function handleBulkImport(rows: Array<Omit<Item, 'id' | 'createdAt' | 'updatedAt'>>) {
    const res = await bulkImportItems(rows);
    await refresh();
    return res;
  }

  async function handleQueueTags(item: Item, qty: number, source: 'ITEM' | 'MANUAL' = 'ITEM') {
    await queueTags([
      {
        itemId: item.id,
        barcode: item.barcode,
        itemName: item.name,
        sizeRange: item.sizeRange,
        retailPrice: item.retailPrice,
        mrp: item.mrp,
        qtyToPrint: qty,
        source,
      },
    ]);
    await refresh();
  }

  async function handleSavePurchase(
    purchaseInput: Omit<Purchase, 'id' | 'purchaseNo'>,
    queueTagsAfterSave: boolean
  ) {
    const saved = await createPurchase(purchaseInput);
    if (queueTagsAfterSave) {
      const entries = saved.items
        .filter((l) => l.qty > 0)
        .map((l) => {
          const item = data?.items.find((i) => i.id === l.itemId);
          return {
            itemId: l.itemId,
            barcode: l.barcode,
            itemName: l.itemName,
            sizeRange: l.sizeRange,
            retailPrice: l.retailPriceSnapshot || item?.retailPrice || 0,
            mrp: item?.mrp || l.retailPriceSnapshot || 0,
            qtyToPrint: Math.max(1, Math.round(l.qty)),
            source: 'PURCHASE' as const,
          };
        });
      await queueTags(entries);
    }
    await refresh();
    return saved;
  }

  async function handleQueuePurchaseTags(purchase: Purchase) {
    const entries = purchase.items.map((l) => {
      const item = data?.items.find((i) => i.id === l.itemId);
      return {
        itemId: l.itemId,
        barcode: l.barcode,
        itemName: l.itemName,
        sizeRange: l.sizeRange,
        retailPrice: l.retailPriceSnapshot || item?.retailPrice || 0,
        mrp: item?.mrp || l.retailPriceSnapshot || 0,
        qtyToPrint: Math.max(1, Math.round(l.qty)),
        source: 'PURCHASE' as const,
      };
    });
    await queueTags(entries);
    await refresh();
  }

  async function handleSaveParty(
    party: Omit<Party, 'id' | 'createdAt' | 'currentBalance'> & { id?: string }
  ) {
    const saved = await upsertParty(party);
    await refresh();
    return saved;
  }

  async function handleRecordPayment(payment: Omit<PaymentRecord, 'id'>) {
    await recordPayment(payment);
    await refresh();
  }

  async function handleSaveSettings(settings: ShopSettings) {
    await saveSettings(settings);
    await refresh();
  }

  function handleGlobalSearch(q: string) {
    setGlobalSearch(q);
    if (!q.trim() || activeTab !== 'dashboard') return;
    const ql = q.toLowerCase();
    if (data?.items.some((i) => i.barcode.toLowerCase().includes(ql) || i.name.toLowerCase().includes(ql))) {
      setActiveTab('items');
    } else if (data?.parties.some((p) => p.name.toLowerCase().includes(ql) || p.mobile.includes(ql))) {
      setActiveTab('parties');
    }
  }

  return (
    <>
      <Layout
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        shopName={data.settings.shopName}
        storageMode={storageMode}
        pendingTagCount={pendingTagCount}
        waStatus={waStatus}
        onOpenWhatsAppModal={() => setWaModalOpen(true)}
        onQuickAddPurchase={() => setActiveTab('purchases')}
        globalSearch={globalSearch}
        onGlobalSearchChange={handleGlobalSearch}
      >
        {activeTab === 'dashboard' && (
          <Dashboard
            data={data}
            waStatus={waStatus}
            onOpenWhatsAppModal={() => setWaModalOpen(true)}
            onNavigate={setActiveTab}
          />
        )}
        {activeTab === 'pos' && (
          <PosScreen
            data={data}
            onSaveSale={handleSaveSale}
            onQuickCreateParty={handleQuickCreateParty}
          />
        )}
        {activeTab === 'items' && (
          <ItemsPage
            data={data}
            onSaveItem={handleSaveItem}
            onDeleteItem={handleDeleteItem}
            onBulkImport={handleBulkImport}
            onQueueTags={(item, qty) => handleQueueTags(item, qty, 'ITEM')}
          />
        )}
        {activeTab === 'tags' && (
          <TagStudioPage
            data={data}
            onQueueManualTag={(item, qty) => handleQueueTags(item, qty, 'MANUAL')}
            onUpdateQty={async (id, qty) => {
              await updateTagQueueQty(id, qty);
              await refresh();
            }}
            onRemoveQueueEntry={async (id) => {
              await removeTagQueueEntry(id);
              await refresh();
            }}
            onMarkPrinted={async (ids) => {
              await markTagsPrinted(ids);
              await refresh();
            }}
            onClearPrinted={async () => {
              await clearCompletedTagQueue();
              await refresh();
            }}
            onSaveSettings={handleSaveSettings}
          />
        )}
        {activeTab === 'sales' && (
          <SalesPage
            data={data}
            onCollectPayment={handleRecordPayment}
            onSaveSale={handleSaveSale}
          />
        )}
        {activeTab === 'purchases' && (
          <PurchasesPage
            data={data}
            onSavePurchase={handleSavePurchase}
            onQueuePurchaseTags={handleQueuePurchaseTags}
          />
        )}
        {activeTab === 'parties' && (
          <PartiesPage
            data={data}
            onSaveParty={handleSaveParty}
            onRecordPayment={handleRecordPayment}
          />
        )}
        {activeTab === 'reports' && (
          <CashAndReportsPage data={data} onTransfer={handleRecordPayment} />
        )}
        {activeTab === 'settings' && (
          <SettingsPage
            data={data}
            storageMode={storageMode}
            onSaveSettings={handleSaveSettings}
            onReloadAll={refresh}
          />
        )}
      </Layout>

      <WhatsAppConnectModal
        open={waModalOpen}
        onClose={() => setWaModalOpen(false)}
        settings={data.settings}
        onSaveSettings={handleSaveSettings}
        onStatusChange={setWaStatus}
      />
    </>
  );
}

export default App;

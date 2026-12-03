import React from 'react';
import {
  BarChart3,
  Cloud,
  Database,
  Home,
  Menu,
  MessageCircle,
  Package,
  Plus,
  Receipt,
  Search,
  Settings,
  ShoppingBag,
  Tag,
  Upload,
  Users,
  X,
} from 'lucide-react';
import type { WhatsAppState } from '../lib/whatsappClient';

export type NavSection =
  | 'dashboard'
  | 'pos'
  | 'items'
  | 'tags'
  | 'sales'
  | 'purchases'
  | 'parties'
  | 'reports'
  | 'vyapar-import'
  | 'settings';

interface LayoutProps {
  activeTab: NavSection;
  onSelectTab: (tab: NavSection) => void;
  shopName: string;
  storageMode: 'SUPABASE' | 'LOCAL';
  pendingTagCount: number;
  waStatus: WhatsAppState;
  onOpenWhatsAppModal: () => void;
  onQuickAddPurchase: () => void;
  globalSearch: string;
  onGlobalSearchChange: (val: string) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Home', icon: Home },
  { id: 'parties', label: 'Parties', icon: Users },
  { id: 'items', label: 'Items', icon: Package },
  { id: 'tags', label: 'Tag Studio', icon: Tag },
  { id: 'sales', label: 'Sale Invoices', icon: Receipt },
  { id: 'purchases', label: 'Purchase Bills', icon: ShoppingBag },
  { id: 'reports', label: 'Cash & Reports', icon: BarChart3 },
  { id: 'vyapar-import', label: 'Vyapar Import', icon: Upload },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Layout: React.FC<LayoutProps> = ({
  activeTab,
  onSelectTab,
  shopName,
  storageMode,
  pendingTagCount,
  waStatus,
  onOpenWhatsAppModal,
  onQuickAddPurchase,
  globalSearch,
  onGlobalSearchChange,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const initials = shopName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('') || 'KT';

  if (activeTab === 'pos') {
    return (
      <div className="h-screen flex flex-col bg-[#f3f5f8] overflow-hidden">
        <header className="h-10 bg-[#141c2f] text-white px-3 flex items-center justify-between shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectTab('dashboard')}
              className="text-xs font-semibold px-2.5 py-1 rounded bg-white/10 hover:bg-white/15 text-slate-200 transition cursor-pointer"
            >
              ← Dashboard
            </button>
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-rose-600 text-[10px] font-bold flex items-center justify-center">
                {initials}
              </span>
              <span className="font-semibold text-xs tracking-wide text-white">{shopName}</span>
            </div>
            <span className="hidden sm:inline text-[11px] text-slate-400 border-l border-slate-700 pl-2">
              Counter POS · Non-GST
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={onOpenWhatsAppModal}
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                waStatus.status === 'CONNECTED'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-white/10 text-slate-300 hover:bg-white/15'
              }`}
            >
              <MessageCircle className="w-3 h-3" />
              {waStatus.status === 'CONNECTED' ? 'WA Linked' : 'WhatsApp'}
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('items')}
              className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded bg-white/10 hover:bg-white/15 text-slate-200 text-[11px] cursor-pointer"
            >
              <Package className="w-3 h-3" /> Items
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('sales')}
              className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded bg-white/10 hover:bg-white/15 text-slate-200 text-[11px] cursor-pointer"
            >
              <Receipt className="w-3 h-3" /> Sales
            </button>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium ${
                storageMode === 'SUPABASE'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-slate-700 text-slate-300'
              }`}
            >
              {storageMode === 'SUPABASE' ? (
                <>
                  <Cloud className="w-3 h-3" /> Cloud
                </>
              ) : (
                <>
                  <Database className="w-3 h-3" /> Local
                </>
              )}
            </span>
          </div>
        </header>
        <div className="flex-1 min-h-0">{children}</div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col md:flex-row bg-[#f3f5f8] overflow-hidden">
      {/* Desktop Sidebar — Clean Navy ERP Shell */}
      <aside className="hidden md:flex md:w-[220px] flex-col bg-[#141c2f] text-slate-300 shrink-0 border-r border-slate-800">
        {/* Top Quick Search */}
        <div className="p-3 border-b border-white/10">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => onGlobalSearchChange(e.target.value)}
              placeholder="Filter items, parties..."
              className="w-full pl-8 pr-2.5 py-1.5 rounded bg-[#1d2740] border border-white/10 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-400"
            />
          </div>
        </div>

        {/* Nav List */}
        <nav className="flex-1 overflow-y-auto py-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center justify-between px-4 py-2.5 text-[13px] transition cursor-pointer border-l-[3px] ${
                  active
                    ? 'border-rose-500 bg-white/[0.08] text-white font-semibold'
                    : 'border-transparent text-slate-300 hover:bg-white/[0.04] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-slate-400'}`} />
                  {item.label}
                </span>
                {item.id === 'tags' && pendingTagCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] rounded bg-amber-400 text-slate-950 font-bold tabular-nums">
                    {pendingTagCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Company Card + POS Bar (Vyapar Desktop Pattern) */}
        <div className="border-t border-white/10">
          <button
            type="button"
            onClick={() => onSelectTab('settings')}
            className="w-full px-3.5 py-2.5 flex items-center justify-between hover:bg-white/[0.04] cursor-pointer text-left"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-7 h-7 rounded-full bg-rose-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                {initials}
              </span>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate">{shopName}</div>
                <div className="text-[10px] text-slate-400">
                  {storageMode === 'SUPABASE' ? 'PostgreSQL Synced' : 'Local Mode'}
                </div>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('pos')}
            className="w-full px-4 py-2.5 bg-[#0f1625] hover:bg-[#19243d] border-t border-white/10 text-slate-200 hover:text-white text-xs font-semibold flex items-center justify-between cursor-pointer transition"
          >
            <span className="flex items-center gap-2">
              <Receipt className="w-3.5 h-3.5 text-emerald-400" />
              KST POS [Alt+Z]
            </span>
            <span className="text-[10px] text-slate-400">↗</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden h-13 bg-[#141c2f] text-white px-3.5 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="p-1.5 rounded bg-white/10"
            aria-label="Open menu"
          >
            <Menu className="w-4 h-4" />
          </button>
          <div>
            <div className="text-xs font-bold leading-tight">{shopName}</div>
            <div className="text-[10px] text-slate-400">
              {storageMode === 'SUPABASE' ? 'PostgreSQL Synced' : 'Local Mode'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onSelectTab('pos')}
          className="px-3 py-1.5 rounded bg-rose-600 text-white font-semibold text-xs"
        >
          + Add Sale
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="w-60 bg-[#141c2f] text-white h-full flex flex-col">
            <div className="p-3.5 flex items-center justify-between border-b border-white/10">
              <span className="text-xs font-bold text-white">{shopName}</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 rounded bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-2">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-4 py-2.5 text-xs border-l-[3px] ${
                      activeTab === item.id
                        ? 'border-rose-500 bg-white/10 text-white font-semibold'
                        : 'border-transparent text-slate-300'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </span>
                    {item.id === 'tags' && pendingTagCount > 0 && (
                      <span className="px-1.5 py-0.5 text-[10px] rounded bg-amber-400 text-slate-950 font-bold">
                        {pendingTagCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex-1 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Right Main Area */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {/* Desktop Top Action Header */}
        <header className="hidden md:flex h-13 bg-white border-b border-[#dde3ec] px-5 items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => onGlobalSearchChange(e.target.value)}
              placeholder="Search transactions, items, or parties..."
              className="w-64 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onSelectTab('pos')}
              className="px-3.5 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-1 cursor-pointer transition"
            >
              <Plus className="w-3.5 h-3.5" /> Add Sale
            </button>
            <button
              type="button"
              onClick={onQuickAddPurchase}
              className="px-3.5 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-700 text-xs font-bold flex items-center gap-1 cursor-pointer transition"
            >
              <Plus className="w-3.5 h-3.5" /> Add Purchase
            </button>
            <button
              type="button"
              onClick={onOpenWhatsAppModal}
              className={`px-3 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition ${
                waStatus.status === 'CONNECTED'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5" />
              {waStatus.status === 'CONNECTED' ? 'WhatsApp Linked' : 'Connect WhatsApp'}
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-5 pb-20 md:pb-6">{children}</main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 flex justify-around py-1.5 z-30">
        {[
          { id: 'dashboard' as NavSection, label: 'Home', icon: Home },
          { id: 'pos' as NavSection, label: 'POS', icon: Receipt },
          { id: 'items' as NavSection, label: 'Items', icon: Package },
          { id: 'sales' as NavSection, label: 'Sales', icon: BarChart3 },
          { id: 'parties' as NavSection, label: 'Parties', icon: Users },
        ].map((b) => {
          const Icon = b.icon;
          const active = activeTab === b.id;
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => onSelectTab(b.id)}
              className={`flex flex-col items-center px-2 py-1 text-[11px] font-medium ${
                active ? 'text-rose-600' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              {b.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
};

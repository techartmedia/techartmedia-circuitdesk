import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard, ShoppingCart, Cpu, Receipt, Users, BookOpen, Settings, Layers, Grid3X3, Search, Command, ClipboardList
} from 'lucide-react';
import { api } from './api';
import Dashboard from './components/Dashboard';
import BillingPOS from './components/BillingPOS';
import InventoryManager from './components/InventoryManager';
import InvoicesManager from './components/InvoicesManager';
import CustomersManager from './components/CustomersManager';
import LedgerView from './components/LedgerView';
import SettingsView from './components/SettingsView';
import BomEstimator from './components/BomEstimator';
import RackBinMap from './components/RackBinMap';
import OrdersManager from './components/OrdersManager';
import CommandPalette from './components/CommandPalette';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'billing', label: 'Billing / POS', icon: ShoppingCart },
  { id: 'orders', label: 'Orders & POs', icon: ClipboardList },
  { id: 'bom', label: 'BOM & Kit Estimator', icon: Layers },
  { id: 'bins', label: 'Rack & Bin Map', icon: Grid3X3 },
  { id: 'inventory', label: 'Inventory & Stock', icon: Cpu },
  { id: 'invoices', label: 'Invoices & Records', icon: Receipt },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'ledger', label: 'Payments & Ledger', icon: BookOpen },
  { id: 'settings', label: 'Settings', icon: Settings }
];

export default function App() {
  const [page, setPage] = useState('dashboard');
  const [settings, setSettings] = useState(null);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [queuedCart, setQueuedCart] = useState(null);

  useEffect(() => {
    api.getSettings().then(setSettings).catch(() => {});
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleSendToBilling = (items, note = '') => {
    setQueuedCart({ items, note, ts: Date.now() });
    setPage('billing');
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      {/* Sidebar */}
      <aside className="no-print w-full md:w-64 bg-slate-900 text-slate-100 flex flex-col shrink-0">
        <div className="px-4 py-4 border-b border-slate-800 space-y-2.5">
          <div className="bg-white rounded-lg p-2 flex items-center justify-center">
            <img src="/techartmedia-logo.jpg" alt="TechArtMedia" className="h-10 w-auto object-contain" />
          </div>
          <div>
            <div className="font-bold text-sm leading-tight text-white">TechArtMedia CircuitDesk</div>
            <div className="text-[11px] text-slate-400">Electronics Counter & Inventory</div>
          </div>
        </div>

        <nav className="p-3 flex md:flex-col gap-1 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setPage(item.id)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden md:block mt-auto p-4 border-t border-slate-800 text-xs text-slate-400">
          <div className="font-medium text-slate-300 truncate">{settings?.company_name || 'TechArtMedia CircuitDesk'}</div>
          <div className="mt-1 flex items-center gap-1.5 text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Supabase Cloud • Live
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Modern Top Command Bar */}
        <header className="no-print sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-4">
          <button
            onClick={() => setCmdOpen(true)}
            className="flex items-center justify-between gap-4 w-full max-w-md px-3.5 py-1.5 text-xs text-slate-500 bg-slate-100 hover:bg-slate-200/70 border border-slate-200 rounded-xl transition cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-slate-400" />
              Search components, MPN, bins, or jump...
            </span>
            <span className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono bg-white border border-slate-300 rounded text-slate-600">
              <Command className="w-2.5 h-2.5" />K
            </span>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setPage('bom')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-blue-600" /> BOM Estimator
            </button>
            <button
              onClick={() => setPage('billing')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 rounded-lg shadow-2xs cursor-pointer"
            >
              <ShoppingCart className="w-3.5 h-3.5" /> New Bill
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {page === 'dashboard' && <Dashboard settings={settings} onNavigate={setPage} />}
          {page === 'billing' && (
            <BillingPOS
              settings={settings}
              queuedCart={queuedCart}
              onClearQueue={() => setQueuedCart(null)}
            />
          )}
          {page === 'bom' && <BomEstimator settings={settings} onSendToBilling={handleSendToBilling} />}
          {page === 'orders' && <OrdersManager settings={settings} />}
          {page === 'bins' && (
            <RackBinMap settings={settings} onQuickBill={handleSendToBilling} onNavigate={setPage} />
          )}
          {page === 'inventory' && <InventoryManager settings={settings} />}
          {page === 'invoices' && <InvoicesManager settings={settings} />}
          {page === 'customers' && <CustomersManager settings={settings} />}
          {page === 'ledger' && <LedgerView settings={settings} />}
          {page === 'settings' && <SettingsView settings={settings} onUpdated={setSettings} />}
        </main>
      </div>

      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        onNavigate={setPage}
        settings={settings}
      />
    </div>
  );
}

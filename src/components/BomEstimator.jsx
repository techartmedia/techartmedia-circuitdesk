import React, { useEffect, useMemo, useState } from 'react';
import { Layers, Plus, Trash2, ShoppingCart, Save, FileSpreadsheet, CheckCircle2, AlertTriangle } from 'lucide-react';
import { api, formatMoney } from '../api';

export default function BomEstimator({ settings, onSendToBilling }) {
  const [components, setComponents] = useState([]);
  const [kits, setKits] = useState([]);
  const [kitName, setKitName] = useState('Custom Project BOM');
  const [kitDesc, setKitDesc] = useState('');
  const [multiplier, setMultiplier] = useState(1);
  const [bomItems, setBomItems] = useState([]); // [{ sku, qty }]
  const [pasteText, setPasteText] = useState('');
  const [showPaste, setShowPaste] = useState(false);
  const [selectedSku, setSelectedSku] = useState('');
  const [saving, setSaving] = useState(false);
  const cur = settings?.currency_symbol || '₹';

  const load = async () => {
    const [comps, savedKits] = await Promise.all([api.getComponents(), api.getBomKits()]);
    setComponents(comps);
    setKits(savedKits);
    if (savedKits.length > 0 && bomItems.length === 0) {
      setKitName(savedKits[0].name);
      setKitDesc(savedKits[0].description || '');
      setBomItems(savedKits[0].items || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const compMap = useMemo(() => {
    const bySku = new Map();
    for (const c of components) {
      bySku.set(c.sku.toLowerCase(), c);
      if (c.mpn) bySku.set(c.mpn.toLowerCase(), c);
    }
    return bySku;
  }, [components]);

  const evaluated = useMemo(() => {
    const mult = Math.max(1, Number(multiplier) || 1);
    let totalCost = 0;
    let totalSell = 0;
    let maxKits = Infinity;
    let hasShortfall = false;

    const rows = bomItems.map((item, idx) => {
      const comp = compMap.get((item.sku || '').toLowerCase());
      const perKit = Math.max(1, Number(item.qty) || 1);
      const reqQty = perKit * mult;
      if (!comp) {
        hasShortfall = true;
        maxKits = 0;
        return { idx, sku: item.sku, perKit, reqQty, comp: null, status: 'UNMATCHED', shortfall: reqQty };
      }
      const lineCost = reqQty * Number(comp.cost_price);
      const lineSell = reqQty * Number(comp.sell_price);
      totalCost += lineCost;
      totalSell += lineSell;
      const possible = Math.floor(comp.stock_qty / perKit);
      if (possible < maxKits) maxKits = possible;
      const shortfall = Math.max(0, reqQty - comp.stock_qty);
      if (shortfall > 0) hasShortfall = true;

      return {
        idx,
        sku: comp.sku,
        perKit,
        reqQty,
        comp,
        lineCost,
        lineSell,
        shortfall,
        status: shortfall === 0 ? 'READY' : 'SHORTFALL'
      };
    });

    if (rows.length === 0) maxKits = 0;
    const profit = totalSell - totalCost;
    const marginPct = totalSell > 0 ? (profit / totalSell) * 100 : 0;

    return { rows, totalCost, totalSell, profit, marginPct, maxKits, hasShortfall };
  }, [bomItems, compMap, multiplier]);

  const handleParsePaste = () => {
    const lines = pasteText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const parsed = [];
    for (const line of lines) {
      const parts = line.split(/[,\t;x]+/i).map((p) => p.trim()).filter(Boolean);
      if (parts.length >= 1) {
        const token = parts[0];
        const qty = parts[1] ? Math.max(1, parseInt(parts[1], 10) || 1) : 1;
        parsed.push({ sku: token, qty });
      }
    }
    if (parsed.length > 0) {
      setBomItems((prev) => [...prev, ...parsed]);
      setPasteText('');
      setShowPaste(false);
    }
  };

  const handleAddPart = () => {
    if (!selectedSku) return;
    setBomItems((prev) => {
      const existing = prev.find((i) => i.sku === selectedSku);
      if (existing) {
        return prev.map((i) => (i.sku === selectedSku ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { sku: selectedSku, qty: 1 }];
    });
  };

  const handleSaveKit = async () => {
    if (!kitName.trim() || bomItems.length === 0) return;
    setSaving(true);
    try {
      await api.createBomKit({ name: kitName, description: kitDesc, items: bomItems });
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleSendToPOS = () => {
    const mult = Math.max(1, Number(multiplier) || 1);
    const readyItems = evaluated.rows
      .filter((r) => r.comp && r.comp.stock_qty > 0)
      .map((r) => ({
        component: r.comp,
        qty: Math.min(r.reqQty, r.comp.stock_qty)
      }));
    if (readyItems.length > 0) {
      onSendToBilling(readyItems, `${kitName} (${mult}x)`);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Layers className="w-6 h-6 text-blue-600" /> BOM & Kit Estimator
          </h1>
          <p className="text-sm text-slate-500">
            Verify component stock for engineering BOMs, calculate kit margins, and bill in 1 click
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowPaste(!showPaste)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" /> Paste BOM List
          </button>
          <button
            onClick={handleSaveKit}
            disabled={saving || bomItems.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Kit'}
          </button>
        </div>
      </div>

      {/* Saved Kits Pills */}
      {kits.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase text-slate-400 mr-1">Saved Kits:</span>
          {kits.map((k) => (
            <div key={k.id} className="inline-flex items-center bg-white border border-slate-200 rounded-full pl-3 pr-1.5 py-1 text-xs shadow-2xs">
              <button
                onClick={() => {
                  setKitName(k.name);
                  setKitDesc(k.description || '');
                  setBomItems(k.items || []);
                }}
                className="font-medium text-slate-800 hover:text-blue-600 cursor-pointer mr-2"
              >
                {k.name} ({(k.items || []).length} parts)
              </button>
              <button
                onClick={async () => {
                  await api.deleteBomKit(k.id);
                  await load();
                }}
                className="p-0.5 text-slate-400 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {showPaste && (
        <div className="bg-white p-4 rounded-xl border border-blue-200 shadow-xs space-y-3">
          <div className="text-xs font-semibold text-slate-700">
            Paste BOM lines (format: <span className="font-mono">SKU_or_MPN, qty</span> per line)
          </div>
          <textarea
            rows={4}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder={'ESP32-WROOM-32E-N4, 2\nEL-RES-001, 10\nLM2596S-ADJ, 1'}
            className="w-full p-2.5 text-xs font-mono border border-slate-300 rounded-lg"
          />
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowPaste(false)} className="px-3 py-1.5 text-xs text-slate-600 cursor-pointer">
              Cancel
            </button>
            <button onClick={handleParsePaste} className="px-3 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-lg cursor-pointer">
              Import Lines
            </button>
          </div>
        </div>
      )}

      {/* Kit Header & Summary Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-500 mb-1">Kit / Project Name</label>
              <input
                value={kitName}
                onChange={(e) => setKitName(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-semibold border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Build Qty (Kits)</label>
              <input
                type="number"
                min="1"
                value={multiplier}
                onChange={(e) => setMultiplier(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-bold text-center border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <select
              value={selectedSku}
              onChange={(e) => setSelectedSku(e.target.value)}
              className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="">Select component to add...</option>
              {components.map((c) => (
                <option key={c.id} value={c.sku}>
                  {c.name} ({c.sku}) — {c.stock_qty} in stock
                </option>
              ))}
            </select>
            <button
              onClick={handleAddPart}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-[11px] font-semibold uppercase text-slate-400">Max Buildable</div>
            <div className={`text-2xl font-bold mt-1 ${evaluated.maxKits > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              {evaluated.maxKits} kits
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">from current stock</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-[11px] font-semibold uppercase text-slate-400">BOM Cost</div>
            <div className="text-xl font-bold text-slate-900 mt-1">{formatMoney(evaluated.totalCost, cur)}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">for {multiplier}x kit(s)</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-[11px] font-semibold uppercase text-slate-400">Selling Quote</div>
            <div className="text-xl font-bold text-blue-600 mt-1">{formatMoney(evaluated.totalSell, cur)}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">excl. GST</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-[11px] font-semibold uppercase text-slate-400">Est. Margin</div>
            <div className="text-xl font-bold text-emerald-600 mt-1">{evaluated.marginPct.toFixed(1)}%</div>
            <div className="text-[11px] text-slate-500 mt-0.5">+{formatMoney(evaluated.profit, cur)}</div>
          </div>
        </div>
      </div>

      {/* BOM Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Component / MPN</th>
                <th className="px-4 py-3 text-right">Per Kit</th>
                <th className="px-4 py-3 text-right">Required ({multiplier}x)</th>
                <th className="px-4 py-3 text-right">In Stock</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Line Quote</th>
                <th className="px-4 py-3 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {evaluated.rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    Add components or paste a BOM list to analyze stock & pricing.
                  </td>
                </tr>
              ) : (
                evaluated.rows.map((r) => (
                  <tr key={r.idx} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      {r.comp ? (
                        <>
                          <div className="font-semibold text-slate-900">{r.comp.name}</div>
                          <div className="text-xs text-slate-500 font-mono">
                            {r.comp.sku} {r.comp.mpn ? `• ${r.comp.mpn}` : ''} {r.comp.bin_location ? `• ${r.comp.bin_location}` : ''}
                          </div>
                        </>
                      ) : (
                        <div className="text-rose-600 font-mono text-xs">Unmatched: {r.sku}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <input
                        type="number"
                        min="1"
                        value={r.perKit}
                        onChange={(e) =>
                          setBomItems((prev) =>
                            prev.map((it, i) => (i === r.idx ? { ...it, qty: Math.max(1, Number(e.target.value) || 1) } : it))
                          )
                        }
                        className="w-16 text-right px-2 py-1 text-xs border border-slate-300 rounded"
                      />
                    </td>
                    <td className="px-4 py-3 text-right font-semibold">{r.reqQty}</td>
                    <td className="px-4 py-3 text-right text-slate-600">{r.comp ? r.comp.stock_qty : 0}</td>
                    <td className="px-4 py-3 text-center">
                      {r.status === 'READY' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                          <CheckCircle2 className="w-3 h-3" /> Ready
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-700">
                          <AlertTriangle className="w-3 h-3" /> Short {r.shortfall}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold">
                      {r.comp ? formatMoney(r.lineSell, cur) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setBomItems((prev) => prev.filter((_, i) => i !== r.idx))}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {evaluated.rows.length > 0 && (
          <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-500">
              {evaluated.hasShortfall
                ? 'Some items have shortfalls — available quantities will be loaded into POS.'
                : 'All BOM components are in stock and ready to bill!'}
            </div>
            <button
              onClick={handleSendToPOS}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 shadow-xs cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" /> Send to Billing / POS
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

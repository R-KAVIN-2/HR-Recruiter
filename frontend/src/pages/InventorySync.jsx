import { useEffect, useState } from 'react';
import axios from 'axios';
import { Pill, FlaskConical, AlertTriangle, Clock3, PackagePlus, RefreshCw, Beaker, ShieldAlert, Boxes } from 'lucide-react';

const API = 'http://localhost:5000';

const stColor = {
  'in stock': 'bg-emerald-50 text-emerald-700',
  low: 'bg-amber-50 text-amber-700',
  out: 'bg-red-50 text-red-700'
};

export default function InventorySync() {
  const [items, setItems] = useState([]);
  const [alerts, setAlerts] = useState(null);
  const [reorders, setReorders] = useState([]);
  const [rx, setRx] = useState('');
  const [rxResult, setRxResult] = useState(null);
  const [tab, setTab] = useState('all');
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const load = async () => {
      try {
        const [i, a, r] = await Promise.all([
          axios.get(`${API}/api/inventory`),
          axios.get(`${API}/api/inventory/alerts`),
          axios.get(`${API}/api/inventory/reorders`)
        ]);
        setItems(i.data); setAlerts(a.data); setReorders(r.data);
      } catch { /* noop */ }
    };
    load();
  }, [tick]);

  const refresh = () => setTick((t) => t + 1);

  const reorder = async (id) => {
    try {
      await axios.post(`${API}/api/inventory/reorder`, { item_id: id });
      refresh();
    } catch { /* noop */ }
  };

  const updateStock = async (id, qty) => {
    try {
      await axios.patch(`${API}/api/inventory/${id}`, { stock_quantity: Number(qty) });
      refresh();
    } catch { /* noop */ }
  };

  const checkRx = async () => {
    const lines = rx.split('\n').map((l) => l.trim()).filter(Boolean);
    const itemsList = lines.map((l) => {
      const m = l.match(/^([A-Za-z0-9 .-]+?)\s+(\d+)\s*$/);
      const q = l.match(/(\d+)\s*$/);
      const name = m ? m[1].trim() : l.split(/\s\d+\s*$/)[0].trim();
      return { name, quantity: Number((q && q[1]) || 1) };
    });
    try {
      const res = await axios.post(`${API}/api/inventory/check-prescription`, { items: itemsList });
      setRxResult(res.data);
    } catch { /* noop */ }
  };

  const filtered = tab === 'all' ? items : items.filter((i) => i.category === tab);
  const stocks = { pharmacy: items.filter((i) => i.category === 'pharmacy').length, lab: items.filter((i) => i.category === 'lab').length };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Inventory Sync</h1>
          <p className="text-slate-500 text-sm">Module F — Pharmacy & lab stock with shortage alerts, expiry tracking, and auto re-order</p>
        </div>
        <button onClick={refresh} className="flex items-center gap-2 border border-slate-300 text-slate-600 hover:bg-slate-50 px-4 py-2 rounded-lg font-medium transition-colors text-sm">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </header>

      <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 ${alerts ? '' : ''}`}>
        {alerts && (
          <>
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <h3 className="font-semibold text-slate-800 flex items-center gap-2 mb-3">
                <AlertTriangle className="w-4 h-4 text-amber-500" /> Shortages / low stock
                <span className="ml-auto text-xs font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">{alerts.shortages.length}</span>
              </h3>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {alerts.shortages.map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-2 border border-slate-100 rounded-lg px-3 py-2 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-700 truncate">{s.name}</p>
                      <p className="text-xs text-slate-400">{s.stock_quantity} {s.unit} left · {s.reason}</p>
                    </div>
                    <button onClick={() => reorder(s.id)} className="shrink-0 flex items-center gap-1 bg-slate-900 hover:bg-slate-700 text-white text-xs px-2.5 py-1.5 rounded-lg">
                      <PackagePlus className="w-3 h-3" /> Re-order {s.suggested_reorder_qty}
                    </button>
                  </div>
                ))}
                {alerts.shortages.length === 0 && <p className="text-sm text-slate-400 text-center py-4">No shortages.</p>}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <h3 className="font-semibold text-slate-800 flex items-center gap-2 mb-3">
                <Clock3 className="w-4 h-4 text-orange-500" /> Expiring lots
                <span className="ml-auto text-xs font-bold bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">{alerts.expiringLots.length}</span>
              </h3>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {alerts.expiringLots.map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-2 border border-slate-100 rounded-lg px-3 py-2 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-700 truncate">{s.name}</p>
                      <p className="text-xs text-slate-400">Batch {s.batch_number} · {s.reason}</p>
                    </div>
                    <span className={`shrink-0 text-xs font-bold px-2 py-1 rounded-full ${s.days_until_expiry < 0 ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'}`}>
                      {s.days_until_expiry < 0 ? 'Expired' : `${s.days_until_expiry}d`}
                    </span>
                  </div>
                ))}
                {alerts.expiringLots.length === 0 && <p className="text-sm text-slate-400 text-center py-4">No expiring lots.</p>}
              </div>
            </div>
          </>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="font-semibold text-slate-800">Live stock board</h3>
          <div className="flex gap-1 bg-slate-100 rounded-lg p-1 text-sm">
            {['all', 'pharmacy', 'lab'].map((t) => (
              <button key={t} onClick={() => setTab(t)} className={`px-3 py-1 rounded-md font-medium capitalize transition-colors ${tab === t ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500'}`}>
                {t} {t !== 'all' && `(${stocks[t]})`}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-slate-700 font-medium border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Batch</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Reorder level</th>
                <th className="px-4 py-3">Expiry</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((it) => (
                <tr key={it.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-3 font-medium text-slate-800">
                    <span className="flex items-center gap-2">
                      {it.category === 'pharmacy' ? <Pill className="w-4 h-4 text-emerald-500" /> : <FlaskConical className="w-4 h-4 text-indigo-500" />}
                      {it.name}
                    </span>
                  </td>
                  <td className="px-4 py-3 capitalize">{it.category}</td>
                  <td className="px-4 py-3 font-mono text-xs">{it.batch_number}</td>
                  <td className="px-4 py-3">
                    <span className="font-bold text-slate-700">{it.stock_quantity}</span>
                    <span className="text-xs text-slate-400"> {it.unit}</span>
                  </td>
                  <td className="px-4 py-3">{it.reorder_level}</td>
                  <td className="px-4 py-3">
                    {it.expiry_date ? (
                      <span className={it.expiring ? 'text-orange-600 font-medium' : 'text-slate-500'}>{it.expiry_date.slice(0, 10)}</span>
                    ) : <span className="text-slate-400">—</span>}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${stColor[it.status]}`}>{it.status}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        defaultValue={''}
                        placeholder="+qty"
                        onKeyDown={(e) => { if (e.key === 'Enter') updateStock(it.id, e.target.value); }}
                        className="w-16 border border-slate-200 rounded-md px-2 py-1 text-xs focus:outline-none"
                      />
                      <button onClick={() => reorder(it.id)} className="text-xs text-primary hover:underline font-medium">re-order</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2 mb-2">
            <Beaker className="w-4 h-4 text-indigo-500" /> Prescription stock check
          </h3>
          <p className="text-xs text-slate-400 mb-3">Auto-check prescriptions against inventory before order confirmation. One item per line: <code className="bg-slate-100 px-1 rounded">Name 100</code></p>
          <textarea value={rx} onChange={(e) => setRx(e.target.value)} rows={4} placeholder={'Amoxicillin 250mg 45\nMorphine 10mg 10\nCiprofloxacin 500mg 5'} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-primary/50" />
          <button onClick={checkRx} className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-lg font-medium text-sm">
            <Boxes className="w-4 h-4" /> Check availability
          </button>
          {rxResult && (
            <div className="mt-4">
              <div className={`rounded-xl px-4 py-2.5 text-sm font-medium mb-3 ${rxResult.confirmable ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                {rxResult.confirmable ? 'Order can be confirmed ✓' : 'Order blocked — restock required before confirmation'}
              </div>
              <div className="space-y-2">
                {rxResult.items.map((it, i) => (
                  <div key={i} className="flex items-center justify-between text-sm border border-slate-100 rounded-lg px-3 py-2">
                    <span className="font-medium text-slate-700">{it.name} × {it.quantity}</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${stColor[it.status] || 'bg-slate-100 text-slate-600'}`}>{it.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2 mb-3">
            <PackagePlus className="w-4 h-4 text-emerald-500" /> Re-order orders
          </h3>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {reorders.map((r) => (
              <div key={r.id} className="flex items-center justify-between border border-slate-100 rounded-lg px-3 py-2 text-sm">
                <div>
                  <p className="font-medium text-slate-700">{r.name}</p>
                  <p className="text-xs text-slate-400">{r.quantity} units · {r.created_at?.slice(0, 16).replace('T', ' ')}</p>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${r.status === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>{r.status}</span>
              </div>
            ))}
            {reorders.length === 0 && <p className="text-sm text-slate-400 text-center py-6">No re-orders yet.</p>}
          </div>
          <div className="mt-4 flex items-start gap-2 bg-slate-50 rounded-xl px-4 py-3">
            <ShieldAlert className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
            <p className="text-xs text-slate-500">Inventory thresholds and expiry alerts drive automated re-ordering. Medication administration remains subject to licensed provider verification.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
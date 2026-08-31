import { useEffect, useState } from 'react';
import axios from 'axios';
import { RefreshCw, FlaskConical, TestTube2, Plus, ClipboardList, Save } from 'lucide-react';

const API = 'http://localhost:5000';

const stBadge = {
  completed: 'bg-emerald-100 text-emerald-700',
  pending: 'bg-amber-100 text-amber-700'
};

export default function Lab() {
  const [tests, setTests] = useState([]);
  const [orders, setOrders] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [tick, setTick] = useState(0);
  const [orderForm, setOrderForm] = useState({ patient_id: '', test_id: '', doctor_id: '', sample_type: 'Blood' });
  const [newTest, setNewTest] = useState({ name: '', description: '', cost: '' });
  const [results, setResults] = useState({});
  const [ok, setOk] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [t, o, p, d] = await Promise.all([
          axios.get(`${API}/api/lab/tests`),
          axios.get(`${API}/api/lab/orders`),
          axios.get(`${API}/api/patients`),
          axios.get(`${API}/api/doctors`)
        ]);
        setTests(t.data);
        setOrders(o.data);
        setPatients(p.data);
        setDoctors(d.data);
      } catch { /* noop */ }
    };
    load();
  }, [tick]);

  const refresh = () => setTick((t) => t + 1);

  const createOrder = async () => {
    if (!orderForm.patient_id || !orderForm.test_id) { setErr('Select both patient and test'); setOk(null); return; }
    try {
      await axios.post(`${API}/api/lab/orders`, {
        ...orderForm,
        patient_id: Number(orderForm.patient_id),
        test_id: Number(orderForm.test_id),
        doctor_id: orderForm.doctor_id ? Number(orderForm.doctor_id) : null
      });
      setOrderForm({ patient_id: '', test_id: '', doctor_id: '', sample_type: 'Blood' });
      setOk('Lab order created and billed');
      setErr(null);
      refresh();
    } catch (e) {
      setErr(e.response?.data?.message || 'Failed to create lab order');
      setOk(null);
    }
  };

  const addTest = async () => {
    if (!newTest.name) { setErr('Enter a test name'); setOk(null); return; }
    try {
      await axios.post(`${API}/api/lab/tests`, { ...newTest, cost: Number(newTest.cost) || 0 });
      setNewTest({ name: '', description: '', cost: '' });
      setOk(`${newTest.name} added to catalog`);
      setErr(null);
      refresh();
    } catch (e) {
      setErr(e.response?.data?.message || 'Failed to add test');
      setOk(null);
    }
  };

  const completeOrder = async (id) => {
    try {
      await axios.put(`${API}/api/lab/orders/${id}/complete`, { result_text: results[id] || null });
      setOk('Result saved');
      setErr(null);
      refresh();
    } catch (e) {
      setErr(e.response?.data?.message || 'Failed to save result');
      setOk(null);
    }
  };

  const pendingCount = orders.filter((o) => o.status === 'pending').length;

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Laboratory</h1>
          <p className="text-slate-500 text-sm">Module H — Test catalog, orders, and result capture</p>
        </div>
        <button onClick={refresh} className="flex items-center gap-2 border border-slate-300 text-slate-600 hover:bg-slate-50 px-4 py-2 rounded-lg font-medium transition-colors text-sm">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </header>

      {ok && <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-2.5">{ok}</div>}
      {err && <div className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-4 py-2.5">{err}</div>}

      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <ClipboardList className="w-4 h-4 text-primary" /> Orders ({orders.length} · {pendingCount} pending)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-slate-700 font-medium border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Test</th>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3">Requested by</th>
                <th className="px-4 py-3">Sample</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50/80 transition-colors align-top">
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-800">{o.test_name}</p>
                    <p className="text-xs text-slate-400">{o.bill_number} · {o.created_at?.slice(0, 10)}</p>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-700">{o.patient_name}</td>
                  <td className="px-4 py-3">{o.doctor_name || <span className="text-slate-400">—</span>}</td>
                  <td className="px-4 py-3">{o.sample_type}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${stBadge[o.status]}`}>{o.status}</span>
                  </td>
                  <td className="px-4 py-3">
                    {o.status === 'completed' ? (
                      <p className="text-xs text-slate-600 whitespace-pre-wrap max-w-xs">{o.result_text || '—'}</p>
                    ) : (
                      <div className="space-y-2">
                        <textarea
                          value={results[o.id] || ''}
                          onChange={(e) => setResults((r) => ({ ...r, [o.id]: e.target.value }))}
                          rows={2}
                          placeholder="Enter result..."
                          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
                        />
                        <button onClick={() => completeOrder(o.id)} className="flex items-center gap-1.5 text-xs bg-primary hover:bg-primary/90 text-white px-3 py-1.5 rounded-lg font-medium">
                          <Save className="w-3 h-3" /> Save result
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">No lab orders yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-4">New order</h3>
          <div className="space-y-3">
            <select value={orderForm.patient_id} onChange={(e) => setOrderForm((f) => ({ ...f, patient_id: e.target.value }))} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none">
              <option value="">Patient...</option>
              {patients.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select value={orderForm.test_id} onChange={(e) => setOrderForm((f) => ({ ...f, test_id: e.target.value }))} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none">
              <option value="">Test...</option>
              {tests.map((t) => <option key={t.id} value={t.id}>{t.name} — ${Number(t.cost).toFixed(2)}</option>)}
            </select>
            <select value={orderForm.doctor_id} onChange={(e) => setOrderForm((f) => ({ ...f, doctor_id: e.target.value }))} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none">
              <option value="">Requesting doctor (optional)</option>
              {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <select value={orderForm.sample_type} onChange={(e) => setOrderForm((f) => ({ ...f, sample_type: e.target.value }))} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none">
              {['Blood', 'Serum', 'Urine', 'Swab', 'Sputum', 'Stool'].map((s) => <option key={s}>{s}</option>)}
            </select>
            <button onClick={createOrder} className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-lg font-medium text-sm">
              <Plus className="w-4 h-4" /> Order test (auto-bill ${tests.find((t) => Number(t.id) === Number(orderForm.test_id)) ? Number(tests.find((t) => Number(t.id) === Number(orderForm.test_id)).cost).toFixed(2) : '0.00'})
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-indigo-500" /> Test catalog ({tests.length})
          </h3>
          <div className="overflow-x-auto max-h-56">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-slate-700 font-medium border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2">Test</th>
                  <th className="px-3 py-2">Description</th>
                  <th className="px-3 py-2">Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tests.map((t) => (
                  <tr key={t.id}>
                    <td className="px-3 py-2 font-medium text-slate-800">{t.name}</td>
                    <td className="px-3 py-2 text-slate-500 text-xs">{t.description || '—'}</td>
                    <td className="px-3 py-2 font-medium">${Number(t.cost).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100">
            <p className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-1.5">
              <TestTube2 className="w-4 h-4 text-slate-400" /> Add test
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input value={newTest.name} onChange={(e) => setNewTest((t) => ({ ...t, name: e.target.value }))} placeholder="Test name" className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none" />
              <input value={newTest.cost} onChange={(e) => setNewTest((t) => ({ ...t, cost: e.target.value }))} type="number" step="0.01" placeholder="Cost $" className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none" />
              <input value={newTest.description} onChange={(e) => setNewTest((t) => ({ ...t, description: e.target.value }))} placeholder="Description" className="col-span-2 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none" />
              <button onClick={addTest} className="col-span-2 bg-slate-900 hover:bg-slate-700 text-white rounded-lg font-medium text-sm py-2">Add test</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
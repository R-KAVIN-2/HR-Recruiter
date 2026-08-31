import { useEffect, useState } from 'react';
import axios from 'axios';
import { RefreshCw, FileText, CheckCircle2, Wallet, ReceiptText, Plus, Trash2 } from 'lucide-react';

const API = 'http://localhost:5000';

const statusBadge = {
  paid: 'bg-emerald-100 text-emerald-700',
  unpaid: 'bg-amber-100 text-amber-700'
};

const blankLine = { description: '', quantity: 1, unit_price: '' };

export default function Billing() {
  const [bills, setBills] = useState([]);
  const [patients, setPatients] = useState([]);
  const [tick, setTick] = useState(0);
  const [form, setForm] = useState({ patient_id: '', description: '', lines: [{ ...blankLine }] });
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [b, p] = await Promise.all([
          axios.get(`${API}/api/bills`),
          axios.get(`${API}/api/patients`)
        ]);
        setBills(b.data);
        setPatients(p.data);
      } catch { /* noop */ }
    };
    load();
  }, [tick]);

  const refresh = () => setTick((t) => t + 1);

  const pay = async (id, method) => {
    try {
      await axios.put(`${API}/api/bills/${id}/pay`, { payment_method: method });
      setMsg(`Bill ${id} marked as paid (${method})`);
      setErr(null);
      refresh();
    } catch (e) {
      setErr(e.response?.data?.message || 'Failed to mark bill as paid');
      setMsg(null);
    }
  };

  const setLine = (i, key, value) => {
    setForm((f) => ({
      ...f,
      lines: f.lines.map((l, idx) => (idx === i ? { ...l, [key]: value } : l))
    }));
  };

  const addLine = () => setForm((f) => ({ ...f, lines: [...f.lines, { ...blankLine }] }));
  const removeLine = (i) => setForm((f) => ({ ...f, lines: f.lines.filter((_, idx) => idx !== i) }));

  const computedTotal = form.lines.reduce((sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.unit_price) || 0), 0);

  const createBill = async () => {
    if (!form.patient_id) { setErr('Select a patient'); setMsg(null); return; }
    try {
      await axios.post(`${API}/api/bills`, {
        patient_id: Number(form.patient_id),
        description: form.description || 'Hospital charges',
        lines: form.lines.filter((l) => l.description.trim())
      });
      setForm({ patient_id: '', description: '', lines: [{ ...blankLine }] });
      setMsg('Bill created');
      setErr(null);
      refresh();
    } catch (e) {
      setErr(e.response?.data?.message || 'Failed to create bill');
      setMsg(null);
    }
  };

  const totalBilled = bills.reduce((s, b) => s + Number(b.total_amount), 0);
  const outstanding = bills.filter((b) => b.status === 'unpaid').reduce((s, b) => s + Number(b.total_amount), 0);
  const collected = bills.filter((b) => b.status === 'paid').reduce((s, b) => s + Number(b.total_amount), 0);

  const summary = [
    { label: 'Total billed', value: `$${totalBilled.toFixed(2)}`, icon: ReceiptText, color: 'bg-blue-50 text-blue-600' },
    { label: 'Collected', value: `$${collected.toFixed(2)}`, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Outstanding', value: `$${outstanding.toFixed(2)}`, icon: Wallet, color: 'bg-amber-50 text-amber-600' }
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Billing</h1>
          <p className="text-slate-500 text-sm">Module H — Itemized bills, invoicing, and payment capture</p>
        </div>
        <button onClick={refresh} className="flex items-center gap-2 border border-slate-300 text-slate-600 hover:bg-slate-50 px-4 py-2 rounded-lg font-medium transition-colors text-sm">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </header>

      {msg && <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-2.5">{msg}</div>}
      {err && <div className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-4 py-2.5">{err}</div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {summary.map((s) => (
          <div key={s.label} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${s.color}`}>
              <s.icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-slate-500 text-sm font-medium">{s.label}</p>
              <p className="text-xl font-bold text-slate-800">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <FileText className="w-4 h-4 text-primary" /> Bills ({bills.length})
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-slate-700 font-medium border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Bill #</th>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Payment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bills.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs font-medium text-slate-800">{b.bill_number}</td>
                  <td className="px-4 py-3 font-medium text-slate-700">{b.patient_name}</td>
                  <td className="px-4 py-3 text-slate-500">{b.description}</td>
                  <td className="px-4 py-3 text-slate-500">{b.created_at?.slice(0, 10)}</td>
                  <td className="px-4 py-3 font-bold text-slate-800">${Number(b.total_amount).toFixed(2)}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${statusBadge[b.status]}`}>{b.status}</span>
                  </td>
                  <td className="px-4 py-3">
                    {b.status === 'paid' ? (
                      <span className="text-xs text-slate-500">{b.payment_method}</span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {['Cash', 'Card', 'UPI', 'Insurance'].map((m) => (
                          <button key={m} onClick={() => pay(b.id, m)} className="text-[11px] font-medium border border-slate-200 hover:border-primary hover:text-primary px-2 py-0.5 rounded-md transition-colors">
                            {m}
                          </button>
                        ))}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {bills.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">No bills yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <Plus className="w-4 h-4 text-emerald-500" /> New bill
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Patient</label>
            <select value={form.patient_id} onChange={(e) => setForm((f) => ({ ...f, patient_id: e.target.value }))} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/50">
              <option value="">Select patient...</option>
              {patients.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
            <input value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="e.g. Consultation + pharmacy" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
          </div>
        </div>

        <div className="space-y-2 mb-4">
          {form.lines.map((l, i) => (
            <div key={i} className="grid grid-cols-[1fr_90px_120px_40px] gap-2 items-center">
              <input value={l.description} onChange={(e) => setLine(i, 'description', e.target.value)} placeholder="Line item description" className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
              <input type="number" min="1" value={l.quantity} onChange={(e) => setLine(i, 'quantity', e.target.value)} placeholder="Qty" className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
              <input type="number" min="0" step="0.01" value={l.unit_price} onChange={(e) => setLine(i, 'unit_price', e.target.value)} placeholder="Unit $"
                className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
              <button onClick={() => removeLine(i)} disabled={form.lines.length === 1} className="flex items-center justify-center text-slate-400 hover:text-red-500 disabled:opacity-30">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button onClick={addLine} className="text-sm text-primary hover:underline font-medium">+ Add line item</button>
          <div className="flex items-center gap-4">
            <p className="text-sm text-slate-600">Total: <span className="text-lg font-bold text-slate-800">${computedTotal.toFixed(2)}</span></p>
            <button onClick={createBill} className="bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-lg font-medium text-sm">Create bill</button>
          </div>
        </div>
      </div>
    </div>
  );
}
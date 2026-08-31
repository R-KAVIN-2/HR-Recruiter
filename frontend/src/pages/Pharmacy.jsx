import { useEffect, useState } from 'react';
import axios from 'axios';
import { Pill, ClipboardPlus, RefreshCw, PackagePlus, ShieldAlert, Plus, Trash2 } from 'lucide-react';

const API = 'http://localhost:5000';

const stColor = {
  'in stock': 'bg-emerald-100 text-emerald-700',
  low: 'bg-amber-100 text-amber-700',
  out: 'bg-red-100 text-red-700'
};

const blankItem = { medicine_id: '', quantity: 1, dosage: '', frequency: '', duration: '' };

export default function Pharmacy() {
  const [medicines, setMedicines] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [tick, setTick] = useState(0);
  const [tab, setTab] = useState('medicines');
  const [error, setError] = useState(null);
  const [ok, setOk] = useState(null);
  const [newMed, setNewMed] = useState({ name: '', stock_quantity: '', price: '', batch_number: '', expiry_date: '', reorder_level: '' });
  const [rx, setRx] = useState({ patient_id: '', doctor_id: '', notes: '', items: [{ ...blankItem }] });

  useEffect(() => {
    const load = async () => {
      try {
        const [m, p, pat, doc] = await Promise.all([
          axios.get(`${API}/api/pharmacy/medicines`),
          axios.get(`${API}/api/pharmacy/prescriptions`),
          axios.get(`${API}/api/patients`),
          axios.get(`${API}/api/doctors`)
        ]);
        setMedicines(m.data);
        setPrescriptions(p.data);
        setPatients(pat.data);
        setDoctors(doc.data);
      } catch { /* noop */ }
    };
    load();
  }, [tick]);

  const refresh = () => setTick((t) => t + 1);

  const addMedicine = async () => {
    if (!newMed.name) { setError('Enter a medicine name'); setOk(null); return; }
    try {
      await axios.post(`${API}/api/pharmacy/medicines`, {
        ...newMed,
        stock_quantity: Number(newMed.stock_quantity) || 0,
        price: Number(newMed.price) || 0,
        reorder_level: Number(newMed.reorder_level) || 10
      });
      setNewMed({ name: '', stock_quantity: '', price: '', batch_number: '', expiry_date: '', reorder_level: '' });
      setOk(`${newMed.name} added`);
      setError(null);
      refresh();
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to add medicine');
      setOk(null);
    }
  };

  const updateStock = async (id, qty) => {
    try {
      await axios.patch(`${API}/api/pharmacy/medicines/${id}`, { stock_quantity: Number(qty) });
      setOk('Stock updated');
      setError(null);
      refresh();
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to update stock');
      setOk(null);
    }
  };

  const setRxLine = (i, key, value) => {
    setRx((r) => ({ ...r, items: r.items.map((it, idx) => (idx === i ? { ...it, [key]: value } : it)) }));
  };

  const addRxLine = () => setRx((r) => ({ ...r, items: [...r.items, { ...blankItem }] }));
  const removeRxLine = (i) => setRx((r) => ({ ...r, items: r.items.filter((_, idx) => idx !== i) }));

  const createRx = async () => {
    setError(null);
    setOk(null);
    if (!rx.patient_id || !rx.doctor_id) { setError('Select both patient and doctor'); return; }
    try {
      await axios.post(`${API}/api/pharmacy/prescriptions`, {
        patient_id: Number(rx.patient_id),
        doctor_id: Number(rx.doctor_id),
        notes: rx.notes || null,
        items: rx.items.filter((it) => it.medicine_id).map((it) => ({ ...it, medicine_id: Number(it.medicine_id), quantity: Number(it.quantity) || 1 }))
      });
      setRx({ patient_id: '', doctor_id: '', notes: '', items: [{ ...blankItem }] });
      setOk('Prescription dispensed and billed');
      refresh();
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to create prescription');
      setOk(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Pharmacy</h1>
          <p className="text-slate-500 text-sm">Module H — Medicine stock, prescriptions, and dispensing with stock validation</p>
        </div>
        <button onClick={refresh} className="flex items-center gap-2 border border-slate-300 text-slate-600 hover:bg-slate-50 px-4 py-2 rounded-lg font-medium transition-colors text-sm">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </header>

      <div className="flex gap-1 bg-slate-100 rounded-lg p-1 text-sm w-fit">
        <button onClick={() => setTab('medicines')} className={`px-3 py-1 rounded-md font-medium transition-colors ${tab === 'medicines' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500'}`}>Medicines ({medicines.length})</button>
        <button onClick={() => setTab('prescriptions')} className={`px-3 py-1 rounded-md font-medium transition-colors ${tab === 'prescriptions' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500'}`}>Prescriptions ({prescriptions.length})</button>
      </div>

      {ok && (
        <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-2.5">{ok}</div>
      )}
      {error && (
        <div className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-4 py-2.5 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      {tab === 'medicines' && (
        <>
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <PackagePlus className="w-4 h-4 text-emerald-500" /> Add medicine
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
              <input value={newMed.name} onChange={(e) => setNewMed((m) => ({ ...m, name: e.target.value }))} placeholder="Name" className="md:col-span-2 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none" />
              <input value={newMed.stock_quantity} onChange={(e) => setNewMed((m) => ({ ...m, stock_quantity: e.target.value }))} type="number" placeholder="Stock" className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none" />
              <input value={newMed.price} onChange={(e) => setNewMed((m) => ({ ...m, price: e.target.value }))} type="number" step="0.01" placeholder="Price $" className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none" />
              <input value={newMed.batch_number} onChange={(e) => setNewMed((m) => ({ ...m, batch_number: e.target.value }))} placeholder="Batch" className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none" />
              <input value={newMed.expiry_date} onChange={(e) => setNewMed((m) => ({ ...m, expiry_date: e.target.value }))} type="date" className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none" />
              <button onClick={addMedicine} className="bg-primary hover:bg-primary/90 text-white rounded-lg font-medium text-sm py-2 md:col-span-6 w-fit px-6">Add</button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-slate-50 text-slate-700 font-medium border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Medicine</th>
                    <th className="px-4 py-3">Batch</th>
                    <th className="px-4 py-3">Expiry</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Stock</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Adjust</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {medicines.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3 font-medium text-slate-800">
                        <span className="flex items-center gap-2">
                          <Pill className="w-4 h-4 text-emerald-500" /> {m.name}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{m.batch_number}</td>
                      <td className="px-4 py-3 text-slate-500">{m.expiry_date ? m.expiry_date.slice(0, 10) : '—'}</td>
                      <td className="px-4 py-3 font-medium text-slate-700">${Number(m.price).toFixed(2)}</td>
                      <td className="px-4 py-3 font-bold text-slate-700">{m.stock_quantity}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${stColor[m.status] || 'bg-slate-100 text-slate-600'}`}>{m.status}</span>
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          defaultValue=""
                          placeholder="+qty"
                          onKeyDown={(e) => { if (e.key === 'Enter') updateStock(m.id, e.target.value); }}
                          className="w-16 border border-slate-200 rounded-md px-2 py-1 text-xs focus:outline-none"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {tab === 'prescriptions' && (
        <>
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <ClipboardPlus className="w-4 h-4 text-indigo-500" /> New prescription
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <select value={rx.patient_id} onChange={(e) => setRx((r) => ({ ...r, patient_id: e.target.value }))} className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none">
                <option value="">Patient...</option>
                {patients.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <select value={rx.doctor_id} onChange={(e) => setRx((r) => ({ ...r, doctor_id: e.target.value }))} className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none">
                <option value="">Doctor...</option>
                {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <input value={rx.notes} onChange={(e) => setRx((r) => ({ ...r, notes: e.target.value }))} placeholder="Clinical notes (optional)" className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none" />
            </div>

            <div className="space-y-2 mb-4">
              {rx.items.map((it, i) => (
                <div key={i} className="grid grid-cols-2 md:grid-cols-[2fr_60px_90px_110px_110px_32px] gap-2 items-center">
                  <select value={it.medicine_id} onChange={(e) => setRxLine(i, 'medicine_id', e.target.value)} className="border border-slate-200 rounded-lg px-2 py-2 text-sm bg-white focus:outline-none">
                    <option value="">Medicine...</option>
                    {medicines.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.stock_quantity} left)</option>)}
                  </select>
                  <input type="number" min="1" value={it.quantity} onChange={(e) => setRxLine(i, 'quantity', e.target.value)} placeholder="Qty" className="border border-slate-200 rounded-lg px-2 py-2 text-sm focus:outline-none" />
                  <input value={it.dosage} onChange={(e) => setRxLine(i, 'dosage', e.target.value)} placeholder="Dose" className="border border-slate-200 rounded-lg px-2 py-2 text-sm focus:outline-none" />
                  <input value={it.frequency} onChange={(e) => setRxLine(i, 'frequency', e.target.value)} placeholder="Frequency" className="border border-slate-200 rounded-lg px-2 py-2 text-sm focus:outline-none" />
                  <input value={it.duration} onChange={(e) => setRxLine(i, 'duration', e.target.value)} placeholder="Duration" className="border border-slate-200 rounded-lg px-2 py-2 text-sm focus:outline-none" />
                  <button onClick={() => removeRxLine(i)} disabled={rx.items.length === 1} className="flex items-center justify-center text-slate-400 hover:text-red-500 disabled:opacity-30">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button onClick={addRxLine} className="text-sm text-primary hover:underline font-medium">+ Add item</button>
              <button onClick={createRx} className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-lg font-medium text-sm">
                <Plus className="w-4 h-4" /> Dispense & bill
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <h3 className="font-semibold text-slate-800 mb-4">Prescription history ({prescriptions.length})</h3>
            <div className="space-y-3">
              {prescriptions.map((pr) => (
                <div key={pr.id} className="border border-slate-100 rounded-xl p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <p className="font-semibold text-slate-800">{pr.patient_name} <span className="text-xs text-slate-400 font-normal">by {pr.doctor_name}</span></p>
                    <span className="text-xs font-mono text-slate-500">{pr.bill_number || '—'}</span>
                  </div>
                  {pr.notes && <p className="text-xs text-slate-500 mb-2">{pr.notes}</p>}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {pr.items.map((it, idx) => (
                      <div key={idx} className="bg-slate-50 rounded-lg px-3 py-2 text-xs">
                        <p className="font-medium text-slate-700">{it.medicine_name} × {it.quantity}</p>
                        <p className="text-slate-500 mt-0.5">{it.dosage || ''} {it.frequency || ''} · {it.duration || '—'}</p>
                      </div>
                    ))}
                    {pr.items.length === 0 && <p className="text-xs text-slate-400">No items.</p>}
                  </div>
                </div>
              ))}
              {prescriptions.length === 0 && <p className="text-sm text-slate-400 text-center py-6">No prescriptions yet.</p>}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
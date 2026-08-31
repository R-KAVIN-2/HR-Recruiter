import { useEffect, useState } from 'react';
import axios from 'axios';
import { HeartPulse, ClipboardList, UserPlus, ShieldAlert, CheckCircle2 } from 'lucide-react';

const API = 'http://localhost:5000';

const VITAL_FIELDS = [
  { key: 'hr', label: 'HR (bpm)' },
  { key: 'rr', label: 'RR (/min)' },
  { key: 'spo2', label: 'SpO2 (%)' },
  { key: 'sbp', label: 'SBP (mmHg)' },
  { key: 'dbp', label: 'DBP (mmHg)' },
  { key: 'temp', label: 'Temp (°C)' }
];

const esiColor = (lvl) =>
  lvl === 1 ? 'bg-red-100 text-red-700' :
  lvl === 2 ? 'bg-orange-100 text-orange-700' :
  lvl === 3 ? 'bg-amber-100 text-amber-700' :
  lvl === 4 ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700';

const scoreColor = (s) =>
  s >= 85 ? 'text-red-600' : s >= 70 ? 'text-orange-600' : s >= 55 ? 'text-amber-600' : 'text-emerald-600';

export default function TriageQueue() {
  const [patients, setPatients] = useState([]);
  const [queue, setQueue] = useState([]);
  const [tick, setTick] = useState(0);
  const [form, setForm] = useState({ patient_id: '', chiefComplaint: '', age: '', conditions: '', vitals: { hr: '', rr: '', spo2: '', sbp: '', dbp: '', temp: '' } });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API}/api/triage/queue`);
        setQueue(res.data);
      } catch { /* noop */ }
    };
    load();
  }, [tick]);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API}/api/patients`);
        setPatients(res.data);
      } catch { /* noop */ }
    };
    load();
  }, []);

  const setVital = (key, val) => setForm((f) => ({ ...f, vitals: { ...f.vitals, [key]: val } }));

  const evaluate = async () => {
    if (!form.chiefComplaint.trim()) { setError('Chief complaint is required.'); return; }
    setError(''); setLoading(true); setResult(null);
    try {
      const payload = { ...form, patient_id: form.patient_id || null, age: form.age ? Number(form.age) : null };
      const parsedVitals = {};
      Object.entries(form.vitals).forEach(([k, v]) => { parsedVitals[k] = v === '' ? null : Number(v); });
      payload.vitals = parsedVitals;
      const res = await axios.post(`${API}/api/triage/evaluate`, payload);
      setResult(res.data);
      setForm({ patient_id: '', chiefComplaint: '', age: '', conditions: '', vitals: { hr: '', rr: '', spo2: '', sbp: '', dbp: '', temp: '' } });
      setTick((t) => t + 1);
    } catch (e) {
      setError(e.response?.data?.message || 'Triage evaluation failed.');
    } finally {
      setLoading(false);
    }
  };

  const markDone = async (id) => {
    try {
      await axios.patch(`${API}/api/triage/${id}/status`, { status: 'discharged' });
      setTick((t) => t + 1);
    } catch { /* noop */ }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">Smart Triage & Queue</h1>
        <p className="text-slate-500 text-sm">Module C — ESI-based priority scoring with dynamic queue re-ordering and bed recommendation</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-primary" /> New Triage Encounter
          </h3>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Patient</label>
            <select value={form.patient_id} onChange={(e) => setForm({ ...form, patient_id: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50">
              <option value="">Unlinked</option>
              {patients.map((p) => <option key={p.id} value={p.id}>#{String(p.id).padStart(4, '0')} — {p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Chief complaint</label>
            <textarea value={form.chiefComplaint} onChange={(e) => setForm({ ...form, chiefComplaint: e.target.value })} rows={2} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" placeholder="e.g. Chest pain, difficulty breathing…" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Age (years)</label>
              <input type="number" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Pre-existing conditions</label>
              <input value={form.conditions} onChange={(e) => setForm({ ...form, conditions: e.target.value })} placeholder="diabetes, copd, htn…" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Vital signs</label>
            <div className="grid grid-cols-3 gap-2">
              {VITAL_FIELDS.map((v) => (
                <div key={v.key}>
                  <label className="block text-xs text-slate-500 mb-1">{v.label}</label>
                  <input type="number" value={form.vitals[v.key]} onChange={(e) => setVital(v.key, e.target.value)} className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
                </div>
              ))}
            </div>
          </div>

          <button onClick={evaluate} disabled={loading} className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-white px-4 py-2.5 rounded-lg font-medium transition-colors shadow-sm disabled:opacity-60">
            <HeartPulse className="w-4 h-4" /> {loading ? 'Evaluating…' : 'Score & Enqueue'}
          </button>
          {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">⚠ {error}</p>}

          {result && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <p className="text-sm text-slate-500 mb-2">Result:</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white rounded-lg border border-slate-200 p-3 text-center">
                  <p className="text-[11px] text-slate-400 font-medium uppercase">Priority</p>
                  <p className={`text-2xl font-bold ${scoreColor(result.priorityScore)}`}>{result.priorityScore}</p>
                </div>
                <div className="bg-white rounded-lg border border-slate-200 p-3 text-center">
                  <p className="text-[11px] text-slate-400 font-medium uppercase">ESI Level</p>
                  <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-sm font-bold ${esiColor(result.esiLevel)}`}>ESI {result.esiLevel}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 mt-3">
                <div className="bg-white rounded-lg border border-slate-200 p-3">
                  <p className="text-[11px] text-slate-400 font-medium uppercase">Band</p>
                  <p className="text-sm font-semibold text-slate-700">{result.band}</p>
                </div>
                <div className="bg-white rounded-lg border border-slate-200 p-3">
                  <p className="text-[11px] text-slate-400 font-medium uppercase">Recommended bed</p>
                  <p className="text-sm font-semibold text-slate-700">{result.bedRecommendation}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-primary" /> Waiting Queue
            </h3>
            <span className="text-xs font-medium text-slate-500 bg-white border border-slate-200 px-2.5 py-1 rounded-full">{queue.length} waiting</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-slate-700 font-medium border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Pos</th>
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Complaint</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">ESI</th>
                  <th className="px-4 py-3">Waiting</th>
                  <th className="px-4 py-3">Bed Rec.</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {queue.length === 0 ? (
                  <tr><td colSpan="8" className="px-4 py-10 text-center text-slate-400">Queue is empty.</td></tr>
                ) : queue.map((q) => (
                  <tr key={q.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3 font-bold text-slate-900">{q.position}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{q.patient_name || 'Walk-in'}</p>
                      {q.patient_id && <p className="text-xs text-slate-400">#{String(q.patient_id).padStart(4, '0')}</p>}
                    </td>
                    <td className="px-4 py-3 max-w-[200px]"><p className="truncate" title={q.chief_complaint}>{q.chief_complaint}</p></td>
                    <td className="px-4 py-3"><span className={`font-bold text-lg ${scoreColor(q.priority_score)}`}>{q.priority_score}</span></td>
                    <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-bold ${esiColor(q.esi_level)}`}>ESI {q.esi_level}</span></td>
                    <td className="px-4 py-3"><span className={q.waiting_minutes > 45 ? 'text-red-600 font-medium' : ''}>{q.waiting_minutes}m</span></td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-600">{q.bed_recommendation}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => markDone(q.id)} className="text-slate-400 hover:text-emerald-600" title="Mark done">
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/50 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
            <p className="text-xs text-slate-500">AI-generated triage output for clinical decision support. Requires licensed provider verification prior to clinical execution.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
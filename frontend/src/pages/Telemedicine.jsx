import { useEffect, useState } from 'react';
import axios from 'axios';
import { Video, PlusCircle, KeyRound, Link2, Stethoscope, ShieldCheck, FileText, Quote } from 'lucide-react';
import { format } from 'date-fns';

const API = 'http://localhost:5000';

const stColor = {
  scheduled: 'bg-blue-100 text-blue-700',
  in_progress: 'bg-amber-100 text-amber-700',
  completed: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-red-100 text-red-700'
};

export default function Telemedicine() {
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [form, setForm] = useState({ patient_id: '', doctor_id: '' });
  const [msg, setMsg] = useState('');
  const [activeTranscript, setActiveTranscript] = useState(null);
  const [transcript, setTranscript] = useState('');
  const [draft, setDraft] = useState(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const load = async () => {
      try {
        const [p, d, s] = await Promise.all([
          axios.get(`${API}/api/patients`),
          axios.get(`${API}/api/doctors`),
          axios.get(`${API}/api/telemedicine/sessions`)
        ]);
        setPatients(p.data); setDoctors(d.data); setSessions(s.data);
      } catch { /* noop */ }
    };
    load();
  }, [tick]);

  const refresh = () => setTick((t) => t + 1);

  const create = async () => {
    if (!form.patient_id) return;
    try {
      const res = await axios.post(`${API}/api/telemedicine/sessions`, { patient_id: Number(form.patient_id), doctor_id: form.doctor_id ? Number(form.doctor_id) : null });
      setMsg(`Session created — token ${res.data.token.slice(0, 8)}…`);
      setForm({ patient_id: '', doctor_id: '' });
      refresh();
      setTimeout(() => setMsg(''), 5000);
    } catch (e) {
      setMsg(e.response?.data?.message || 'Creation failed.');
    }
  };

  const setStatus = async (id, status) => {
    try {
      await axios.patch(`${API}/api/telemedicine/sessions/${id}/status`, { status });
      refresh();
    } catch { /* noop */ }
  };

  const openTranscript = (s) => { setActiveTranscript(s); setTranscript(s.transcript || ''); setDraft(null); };

  const saveTranscript = async () => {
    try {
      const res = await axios.post(`${API}/api/telemedicine/sessions/${activeTranscript.id}/transcript`, { transcript });
      setDraft(res.data);
      refresh();
    } catch { /* noop */ }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">Telemedicine HD Video Engine</h1>
        <p className="text-slate-500 text-sm">Module G — Secure consultation tokens embedded in the EHR with live transcription & note drafting</p>
      </header>

      {msg && <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm px-4 py-2.5 rounded-xl">✓ {msg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2 mb-4">
            <PlusCircle className="w-4 h-4 text-primary" /> New consultation session
          </h3>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Patient</label>
              <select value={form.patient_id} onChange={(e) => setForm({ ...form, patient_id: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50">
                <option value="">Select patient…</option>
                {patients.map((p) => <option key={p.id} value={p.id}>#{String(p.id).padStart(4, '0')} — {p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Clinician (optional)</label>
              <select value={form.doctor_id} onChange={(e) => setForm({ ...form, doctor_id: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50">
                <option value="">Assign later</option>
                {doctors.map((d) => <option key={d.id} value={d.id}>{d.name} — {d.specialization}</option>)}
              </select>
            </div>
            <button onClick={create} disabled={!form.patient_id} className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-white px-4 py-2.5 rounded-lg font-medium transition-colors shadow-sm disabled:opacity-50">
              <Video className="w-4 h-4" /> Generate secure meeting token
            </button>
            <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
              <p className="text-xs text-slate-500">WebRTC-based conference with end-to-end encryption. Meeting tokens and join links are embedded automatically in the patient's EHR portal.</p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50/50">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <Video className="w-4 h-4 text-primary" /> Sessions
            </h3>
          </div>
          <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
            {sessions.length === 0 && <p className="text-sm text-slate-400 text-center py-10">No sessions yet.</p>}
            {sessions.map((s) => (
              <div key={s.id} className="p-4 hover:bg-slate-50/60 transition-colors">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800 truncate">{s.patient_name || 'Patient #' + s.patient_id}</p>
                    <p className="text-xs text-slate-400">
                      {format(new Date(s.created_at), 'MMM dd, yyyy HH:mm')}
                      {s.doctor_specialization ? ` · ${s.doctor_specialization}` : ''}
                    </p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${stColor[s.status]}`}>{s.status}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2 items-center text-xs">
                  <span className="flex items-center gap-1 bg-slate-100 text-slate-600 px-2 py-1 rounded-md font-mono"><KeyRound className="w-3 h-3" /> {s.token?.slice(0, 14)}…</span>
                  <span className="flex items-center gap-1 bg-slate-100 text-slate-600 px-2 py-1 rounded-md font-mono truncate max-w-[240px]"><Link2 className="w-3 h-3" /> {s.meeting_url}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button onClick={() => openTranscript(s)} className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"><Quote className="w-3 h-3" /> {s.transcript ? 'View / redraft note' : 'Draft note from transcript'}</button>
                  {s.status === 'scheduled' && <button onClick={() => setStatus(s.id, 'in_progress')} className="text-xs font-medium text-amber-600 hover:underline">start</button>}
                  {s.status !== 'completed' && <button onClick={() => setStatus(s.id, 'completed')} className="text-xs font-medium text-emerald-600 hover:underline">complete</button>}
                  {s.status !== 'cancelled' && <button onClick={() => setStatus(s.id, 'cancelled')} className="text-xs font-medium text-red-500 hover:underline">cancel</button>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {activeTranscript && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setActiveTranscript(null)}>
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-bold text-slate-800 flex items-center gap-2 mb-1">
              <Stethoscope className="w-5 h-5 text-primary" /> Live transcription & note drafting
            </h3>
            <p className="text-sm text-slate-500 mb-4">Session #{activeTranscript.id} · {activeTranscript.patient_name || 'Patient ' + activeTranscript.patient_id}</p>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Transcript</label>
            <textarea value={transcript} onChange={(e) => setTranscript(e.target.value)} rows={7}
              placeholder="Live transcription feed writes here…"
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 mb-3" />
            <button onClick={saveTranscript} className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-lg font-medium text-sm mb-4">
              <FileText className="w-4 h-4" /> Save transcript & auto-draft note
            </button>

            {draft && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Auto-drafted clinical note (SOAP-style)</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div><p className="font-medium text-slate-700">Subjective</p><p className="text-slate-600">{draft.subjective}</p></div>
                  <div><p className="font-medium text-slate-700">Assessment</p><p className="text-slate-600">{draft.assessment}</p></div>
                  <div className="sm:col-span-2"><p className="font-medium text-slate-700">Plan</p><p className="text-slate-600">{draft.plan}</p></div>
                </div>
                <p className="text-xs text-slate-400">{draft.meta?.disclaimer}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
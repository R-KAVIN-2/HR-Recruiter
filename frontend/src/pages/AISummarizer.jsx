import { useEffect, useState } from 'react';
import axios from 'axios';
import { FileText, Sparkles, AlertTriangle, Pill, ListChecks, Stethoscope, History, Search, ShieldAlert } from 'lucide-react';

const API = 'http://localhost:5000';

const Section = ({ icon: Icon, title, color, items = [], mono }) => (
  <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
    <div className="flex items-center gap-2 mb-3">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${color}`}>
        <Icon className="w-4 h-4" />
      </div>
      <h3 className="font-semibold text-slate-800">{title}</h3>
    </div>
    {items.length === 0 ? (
      <p className="text-sm text-slate-400 italic">None detected</p>
    ) : (
      <ul className="space-y-1.5">
        {items.map((it, i) => (
          <li key={i} className={`text-sm text-slate-600 ${mono ? 'font-mono text-xs' : ''}`}>
            <span className="text-slate-400">{mono ? '' : '• '}</span>{it}
          </li>
        ))}
      </ul>
    )}
  </div>
);

export default function AISummarizer() {
  const [patients, setPatients] = useState([]);
  const [clinicalText, setClinicalText] = useState('');
  const [patientId, setPatientId] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { axios.get(`${API}/api/patients`).then((res) => setPatients(res.data)).catch(() => {}); }, []);

  const generate = async () => {
    if (!clinicalText.trim()) { setError('Paste clinical notes to summarize.'); return; }
    setError(''); setLoading(true); setResult(null);
    try {
      const res = await axios.post(`${API}/api/ai/summarize`, {
        clinical_text: clinicalText,
        patient_id: patientId || null
      });
      setResult(res.data);
    } catch (e) {
      setError(e.response?.data?.message || 'Summarization failed.');
    } finally {
      setLoading(false);
    }
  };

  const loadSample = () => {
    setClinicalText(
      `Chief complaint: acute onset chest pain radiating to left arm with sweating for 40 minutes. Presenting to ER. Past history of hypertension for 8 years and type 2 diabetes on metformin 500mg. Known allergy to penicillin - developed rash previously. Examination reveals BP 170/100, HR 112, RR 26, SpO2 92%. ECG shows ST elevation in anterior leads. Labs: troponin elevated, blood glucose elevated. Impression: acute coronary syndrome. Suggested: admit to ICU, monitor cardiac enzymes, oxygen support, cardiology consult, avoid penicillin group antibiotics.`
    );
  };

  const stats = result ? {
    alerts: result['Critical Alerts']?.length || 0,
    meds: result['Active Medications']?.length || 0,
    actions: result['Suggested Next Actions']?.length || 0,
    words: result?.wordCount || 0
  } : null;

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">AI Report Summarizer</h1>
          <p className="text-slate-500 text-sm">Module A — Standardized clinical summary for rapid physician review</p>
        </div>
        <button onClick={loadSample} className="flex items-center gap-2 border border-slate-300 text-slate-600 hover:bg-slate-50 px-4 py-2 rounded-lg font-medium transition-colors text-sm">
          <FileText className="w-4 h-4" /> Load sample note
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Link patient (optional)</label>
            <select
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option value="">Unlinked / walk-in</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>#{String(p.id).padStart(4, '0')} — {p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Unstructured clinical note</label>
            <textarea
              value={clinicalText}
              onChange={(e) => setClinicalText(e.target.value)}
              rows={14}
              placeholder="Paste clinic/ER notes, lab results, discharge summaries…"
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-y"
            />
          </div>
          <button
            onClick={generate}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-white px-4 py-2.5 rounded-lg font-medium transition-colors shadow-sm disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            {loading ? 'Generating summary…' : 'Generate AI Summary'}
          </button>
          {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">⚠ {error}</p>}
        </div>

        <div className="lg:col-span-3 space-y-4">
          {!result && !loading && (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 shadow-sm text-center">
              <Stethoscope className="w-12 h-12 mx-auto text-primary/40 mb-3" />
              <h3 className="font-semibold text-slate-700 mb-1">Tap “Generate AI Summary”</h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                Structured extraction of the chief complaint, history, key findings, medications, critical alerts, and next actions — with a ≤150-word bullet brief for rounds.
              </p>
            </div>
          )}

          {loading && (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 shadow-sm text-center animate-pulse">
              <Sparkles className="w-10 h-10 mx-auto text-primary/40 mb-3" />
              <p className="text-sm text-slate-500">Parsing clinical text and extracting entities…</p>
            </div>
          )}

          {result && (
            <>
              {stats.alerts > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3">
                  <ShieldAlert className="w-5 h-5 text-red-600 mt-0.5" />
                  <div>
                    <p className="font-semibold text-red-700 text-sm">Critical alerts detected ({stats.alerts})</p>
                    <ul className="text-sm text-red-600 mt-1 space-y-0.5">
                      {result['Critical Alerts'].map((a, i) => <li key={i}>• {a}</li>)}
                    </ul>
                  </div>
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center gap-2 mb-2">
                  <Stethoscope className="w-4 h-4 text-primary" />
                  <h3 className="font-semibold text-slate-800">Chief Complaint</h3>
                </div>
                <p className="text-slate-700">{result['Chief Complaint']}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Section icon={History} title="Relevant History" color="bg-indigo-50 text-indigo-600" items={result['Relevant History']} />
                <Section icon={Search} title="Key Findings" color="bg-blue-50 text-blue-600" items={result['Key Findings']} />
                <Section icon={Pill} title="Active Medications" color="bg-emerald-50 text-emerald-600" items={result['Active Medications']} mono />
                <Section icon={ListChecks} title="Suggested Next Actions" color="bg-orange-50 text-orange-600" items={result['Suggested Next Actions']} />
              </div>

              <Section icon={AlertTriangle} title="Physician Review Brief" color="bg-amber-50 text-amber-600" items={result.Summary} />

              <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
                <p className="text-xs text-slate-500 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  {result.metadata?.disclaimer}
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
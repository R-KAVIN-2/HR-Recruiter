import { useEffect, useState } from 'react';
import axios from 'axios';
import { Hash, Sparkles, ShieldQuestion, ShieldAlert, FileText } from 'lucide-react';

const API = 'http://localhost:5000';

const confColor = (c) =>
  c >= 0.8 ? 'bg-emerald-100 text-emerald-700' : c >= 0.65 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700';

export default function MedicalCoding() {
  const [patients, setPatients] = useState([]);
  const [patientId, setPatientId] = useState('');
  const [document, setDocument] = useState('');
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const [p, h] = await Promise.all([
          axios.get(`${API}/api/patients`),
          axios.get(`${API}/api/coding/jobs`)
        ]);
        setPatients(p.data);
        setHistory(h.data);
      } catch { /* noop */ }
    };
    load();
  }, []);

  const analyze = async () => {
    if (!document.trim()) { setError('Enter clinical documentation.'); return; }
    setError(''); setLoading(true); setResult(null);
    try {
      const res = await axios.post(`${API}/api/coding/analyze`, { document, patient_id: patientId || null });
      setResult(res.data);
      axios.get(`${API}/api/coding/jobs`).then((r) => setHistory(r.data)).catch(() => {});
    } catch (e) {
      setError(e.response?.data?.message || 'Coding analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  const loadSample = () => {
    setDocument(
      'Follow-up for a 65-year-old with type 2 diabetes and essential hypertension. Presents with chest pain and ST elevation on ECG. Suspected acute myocardial infarction. Rule out pulmonary embolism. On metformin and atorvastatin.'
    );
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">ICD-11 Automated Coding</h1>
          <p className="text-slate-500 text-sm">Module E — Clinical documentation → ICD-11 code mapping with confidence & clarification flags</p>
        </div>
        <button onClick={loadSample} className="flex items-center gap-2 border border-slate-300 text-slate-600 hover:bg-slate-50 px-4 py-2 rounded-lg font-medium transition-colors text-sm">
          <FileText className="w-4 h-4" /> Load sample
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Patient (optional)</label>
            <select value={patientId} onChange={(e) => setPatientId(e.target.value)} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50">
              <option value="">Unlinked</option>
              {patients.map((p) => <option key={p.id} value={p.id}>#{String(p.id).padStart(4, '0')} — {p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Clinical documentation</label>
            <textarea value={document} onChange={(e) => setDocument(e.target.value)} rows={12}
              placeholder="Paste progress notes, discharge summaries, or encounter documentation for automated coding…"
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-y" />
          </div>
          <button onClick={analyze} disabled={loading} className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-white px-4 py-2.5 rounded-lg font-medium transition-colors shadow-sm disabled:opacity-60">
            <Sparkles className="w-4 h-4" /> {loading ? 'Mapping codes…' : 'Map to ICD-11'}
          </button>
          {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">⚠ {error}</p>}

          <h3 className="font-semibold text-slate-700 pt-2 border-t border-slate-100 text-sm">Coding history</h3>
          <div className="space-y-2 max-h-52 overflow-y-auto">
            {history.map((h) => (
              <div key={h.id} className="border border-slate-100 rounded-lg px-3 py-2 flex items-center justify-between text-sm">
                <div className="min-w-0">
                  <p className="text-slate-700 font-medium truncate">{h.patient_name || 'Unlinked'}</p>
                  <p className="text-xs text-slate-400 truncate">{h.document?.slice(0, 80)}</p>
                </div>
                <div className="text-right shrink-0 ml-3">
                  <span className="font-mono text-xs font-bold text-slate-700">{h.code_count} codes</span>
                  {Number(h.requires_clarification) === 1 && <ShieldQuestion className="w-4 h-4 text-amber-500 ml-1 inline" />}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {!result && !loading && (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 shadow-sm text-center">
              <Hash className="w-12 h-12 mx-auto text-primary/40 mb-3" />
              <h3 className="font-semibold text-slate-700 mb-1">Mapping engine ready</h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto">Produces candidate entities with confidence scores and flags ambiguous documentation that requires physician clarification before billing submission.</p>
            </div>
          )}

          {result && (
            <>
              {result.requiresClarification && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
                  <ShieldQuestion className="w-5 h-5 text-amber-600 mt-0.5" />
                  <div>
                    <p className="font-semibold text-amber-700 text-sm">Requires physician clarification before billing</p>
                    <ul className="text-sm text-amber-700 mt-1 space-y-0.5">
                      {result.flags.map((f, i) => <li key={i}>• {f}</li>)}
                    </ul>
                  </div>
                </div>
              )}
              {!result.requiresClarification && result.codes.length > 0 && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-sm text-emerald-700 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
                  No clarification flags. Average confidence {result.totalConfidence.toFixed(2)}.
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <h3 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                  <Hash className="w-4 h-4 text-primary" /> Mapped ICD-11 codes
                </h3>
                <div className="space-y-2">
                  {result.codes.map((c, i) => (
                    <div key={i} className="flex items-center justify-between gap-3 border border-slate-100 rounded-xl p-3">
                      <div className="min-w-0">
                        <p className="font-mono text-sm font-bold text-slate-800">{c.code}</p>
                        <p className="text-sm text-slate-600">{c.label}</p>
                        <p className="text-xs text-slate-400 mt-0.5">matched: “{c.evidence}”</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${confColor(c.confidence)}`}>{c.confidence.toFixed(2)}</span>
                        <p className="text-[11px] text-slate-400 mt-1">{c.status}</p>
                      </div>
                    </div>
                  ))}
                  {result.codes.length === 0 && <p className="text-sm text-slate-400 py-4 text-center">No candidate codes identified.</p>}
                </div>
              </div>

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
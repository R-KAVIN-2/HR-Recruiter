import { useEffect, useState } from 'react';
import axios from 'axios';
import { ScanLine, Sparkles, Siren, Target, ShieldAlert } from 'lucide-react';

const API = 'http://localhost:5000';

const MODALITIES = ['CT', 'XRAY', 'MRI', 'US', 'PET'];
const BODY_PARTS = ['Head', 'Chest', 'Abdomen', 'Thorax', 'Pelvis', 'Spine', 'Extremity', 'Neck'];

const severityColors = {
  critical: 'bg-red-100 text-red-700',
  high: 'bg-orange-100 text-orange-700',
  moderate: 'bg-amber-100 text-amber-700',
  low: 'bg-emerald-100 text-emerald-700'
};

function HeatmapView({ heatmap }) {
  const [show, setShow] = useState(true);
  if (!heatmap || heatmap.length === 0) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-primary" />
          <h3 className="font-semibold text-slate-800">Predicted findings overlay</h3>
        </div>
        <button onClick={() => setShow(!show)} className="text-xs text-slate-500 hover:text-slate-800 font-medium">
          {show ? 'Hide overlay' : 'Show overlay'}
        </button>
      </div>
      {show && (
        <div className="flex flex-wrap gap-4">
          <div className="relative w-80 h-72 bg-slate-900 rounded-xl overflow-hidden">
            <div className="absolute inset-0 flex items-center justify-center text-slate-600 text-sm font-medium tracking-widest">
              IMAGE
            </div>
            <div className="absolute inset-0 opacity-20 bg-gradient-to-br from-slate-700 to-slate-900" />
            {heatmap.map((f, i) => f.boundingBox && (
              <div
                key={i}
                className={`absolute border-2 ${f.severity === 'critical' ? 'border-red-500' : f.severity === 'high' ? 'border-orange-400' : 'border-amber-300'} bg-red-500/20`}
                style={{
                  left: `${(f.boundingBox.x) * 100}%`,
                  top: `${(f.boundingBox.y) * 100}%`,
                  width: `${f.boundingBox.w * 100}%`,
                  height: `${f.boundingBox.h * 100}%`
                }}
              >
                <span className="absolute -top-5 left-0 text-[10px] font-bold text-white bg-slate-800/80 px-1 rounded">
                  {f.name} {(f.probability * 100).toFixed(0)}%
                </span>
              </div>
            ))}
          </div>
          <div className="space-y-2 flex-1 min-w-[220px]">
            {heatmap.map((f, i) => (
              <div key={i} className="flex items-center justify-between text-sm border border-slate-100 rounded-lg px-3 py-2">
                <span className="font-medium text-slate-700">{f.name}</span>
                <span className="font-mono text-xs text-slate-500">
                  box ({f.boundingBox.x.toFixed(2)}, {f.boundingBox.y.toFixed(2)}, {f.boundingBox.w.toFixed(2)}, {f.boundingBox.h.toFixed(2)})
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AIImaging() {
  const [patients, setPatients] = useState([]);
  const [patientId, setPatientId] = useState('');
  const [modality, setModality] = useState('CT');
  const [bodyPart, setBodyPart] = useState('Chest');
  const [reportText, setReportText] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    axios.get(`${API}/api/patients`).then((res) => setPatients(res.data)).catch(() => {});
  }, []);

  const preScreen = async () => {
    if (!reportText.trim()) { setError('Enter the imaging report text.'); return; }
    setError(''); setLoading(true); setResult(null);
    try {
      const res = await axios.post(`${API}/api/ai/pre-screen`, {
        reportText, modality, bodyPart, patient_id: patientId || null,
        metadata: { modality, bodyPart }
      });
      setResult(res.data);
    } catch (e) {
      setError(e.response?.data?.message || 'Pre-screening failed.');
    } finally {
      setLoading(false);
    }
  };

  const loadSample = () => {
    setModality('CT'); setBodyPart('Head');
    setReportText('Non-contrast CT of the head. Acute subarachnoid hemorrhage along the basal cisterns. No midline shift. No acute fracture. No hydrocephalus.');
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">AI Imaging Pre-Screening</h1>
          <p className="text-slate-500 text-sm">Module B — Triage assistant for urgent radiograph/CT abnormalities</p>
        </div>
        <button onClick={loadSample} className="flex items-center gap-2 border border-slate-300 text-slate-600 hover:bg-slate-50 px-4 py-2 rounded-lg font-medium transition-colors text-sm">
          <ScanLine className="w-4 h-4" /> Load sample report
        </button>
      </header>

      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-700 flex items-start gap-2">
        <Siren className="w-4 h-4 mt-0.5 shrink-0" />
        <span>This module functions strictly as a <b>triage assistant</b>, never as a primary diagnostic authority. Probability scores require radiologist confirmation before clinical action.</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Modality</label>
              <select value={modality} onChange={(e) => setModality(e.target.value)} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50">
                {MODALITIES.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Body part</label>
              <select value={bodyPart} onChange={(e) => setBodyPart(e.target.value)} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50">
                {BODY_PARTS.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Patient (optional)</label>
            <select value={patientId} onChange={(e) => setPatientId(e.target.value)} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50">
              <option value="">Unlinked</option>
              {patients.map((p) => <option key={p.id} value={p.id}>#{String(p.id).padStart(4, '0')} — {p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Radiology report text / DICOM impression</label>
            <textarea value={reportText} onChange={(e) => setReportText(e.target.value)} rows={10}
              placeholder="Paste the radiologist report or auto-retrieved DICOM study impression…"
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-y" />
          </div>
          <button onClick={preScreen} disabled={loading} className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-white px-4 py-2.5 rounded-lg font-medium transition-colors shadow-sm disabled:opacity-60">
            <Sparkles className="w-4 h-4" /> {loading ? 'Screening…' : 'Run Pre-Screening'}
          </button>
          {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">⚠ {error}</p>}
        </div>

        <div className="space-y-4">
          {!result && !loading && (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 shadow-sm text-center">
              <ScanLine className="w-12 h-12 mx-auto text-primary/40 mb-3" />
              <h3 className="font-semibold text-slate-700 mb-1">Awaiting report analysis</h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto">Detects pneumothorax, intracranial hemorrhage, acute fractures, PE, aortic dissection and more — with severity probability scores (0.00–1.00) and localized boxes.</p>
            </div>
          )}

          {result && (
            <>
              {result.overall.escalated && (
                <div className={`border rounded-2xl p-4 flex items-start gap-3 ${result.overall.severity === 'critical' ? 'bg-red-50 border-red-200' : 'bg-orange-50 border-orange-200'}`}>
                  <Siren className="w-5 h-5 text-red-600 mt-0.5" />
                  <div>
                    <p className={`font-semibold text-sm ${result.overall.severity === 'critical' ? 'text-red-700' : 'text-orange-700'}`}>
                      {result.overall.severity === 'critical' ? 'Priority escalation triggered' : 'High-risk flag escalated'}
                    </p>
                    <p className="text-sm text-slate-600 mt-0.5">{result.overall.priorityEscalation}</p>
                  </div>
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <h3 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                  <Target className="w-4 h-4 text-primary" /> Findings
                </h3>
                <div className="space-y-3">
                  {result.findings.map((f, i) => (
                    <div key={i} className="flex items-center justify-between gap-3 border border-slate-100 rounded-xl p-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-800">{f.name}</p>
                        <div className="flex flex-wrap gap-2 mt-1">
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${severityColors[f.severity]}`}>{f.severity}</span>
                          {f.evidence?.slice(0, 2).map((ev, j) => (
                            <span key={j} className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-mono text-[11px]">"{ev}"</span>
                          ))}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-lg font-bold text-slate-800">{f.probability.toFixed(2)}</p>
                        <div className="w-24 h-1.5 bg-slate-100 rounded-full mt-1 overflow-hidden">
                          <div className={`h-full rounded-full ${f.severity === 'critical' ? 'bg-red-500' : f.severity === 'high' ? 'bg-orange-400' : f.severity === 'moderate' ? 'bg-amber-400' : 'bg-emerald-500'}`} style={{ width: `${f.probability * 100}%` }} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <HeatmapView heatmap={result.heatmap} />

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
import { useEffect, useState } from 'react';
import axios from 'axios';
import { BedDouble, RefreshCw, DoorOpen, UserCheck, ShieldAlert } from 'lucide-react';

const API = 'http://localhost:5000';

const statusStyle = {
  'Available': { bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700', dot: 'bg-emerald-500' },
  'Occupied': { bg: 'bg-red-50 border-red-200', text: 'text-red-700', dot: 'bg-red-500' },
  'Cleaning In Progress': { bg: 'bg-amber-50 border-amber-200', text: 'text-amber-700', dot: 'bg-amber-500' },
  'Reserved': { bg: 'bg-blue-50 border-blue-200', text: 'text-blue-700', dot: 'bg-blue-500' }
};

const Stat = ({ label, value, color }) => (
  <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
    <p className="text-xs text-slate-400 font-medium uppercase">{label}</p>
    <p className={`text-2xl font-bold ${color}`}>{value}</p>
  </div>
);

export default function BedManagement() {
  const [beds, setBeds] = useState([]);
  const [stats, setStats] = useState(null);
  const [patients, setPatients] = useState([]);
  const [tick, setTick] = useState(0);
  const [modal, setModal] = useState(null);
  const [assignPatientId, setAssignPatientId] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const [b, s, p] = await Promise.all([
          axios.get(`${API}/api/beds`),
          axios.get(`${API}/api/beds/statistics`),
          axios.get(`${API}/api/patients`)
        ]);
        setBeds(b.data); setStats(s.data); setPatients(p.data);
      } catch { /* noop */ }
    };
    load();
  }, [tick]);

  const refresh = () => setTick((t) => t + 1);

  const setStatus = async (bed, status) => {
    await axios.patch(`${API}/api/beds/${bed.id}/status`, { status });
    refresh();
  };

  const assign = async (bed) => {
    if (!assignPatientId) return;
    try {
      const res = await axios.post(`${API}/api/beds/assign`, { patient_id: Number(assignPatientId), bed_id: bed.id });
      setMsg(res.data.message);
      setModal(null); setAssignPatientId('');
      refresh();
      setTimeout(() => setMsg(''), 4000);
    } catch (e) {
      setMsg(e.response?.data?.message || 'Assignment failed.');
    }
  };

  const release = async (bed) => {
    await axios.patch(`${API}/api/beds/${bed.id}/release`);
    refresh();
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Bed Allocation & Capacity</h1>
          <p className="text-slate-500 text-sm">Module D — Real-time bed board with isolation & staffing-aware assignment</p>
        </div>
        <button onClick={refresh} className="flex items-center gap-2 border border-slate-300 text-slate-600 hover:bg-slate-50 px-4 py-2 rounded-lg font-medium transition-colors text-sm">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </header>

      {msg && <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm px-4 py-2.5 rounded-xl">✓ {msg}</div>}

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Stat label="Total beds" value={stats.total} color="text-slate-800" />
          <Stat label="Available" value={stats.available} color="text-emerald-600" />
          <Stat label="Occupied" value={stats.occupied} color="text-red-600" />
          <Stat label="Cleaning" value={stats.cleaning} color="text-amber-600" />
          <Stat label="Reserved" value={stats.reserved} color="text-blue-600" />
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {beds.map((bed) => {
          const s = statusStyle[bed.status] || statusStyle.Available;
          return (
            <div key={bed.id} className={`border rounded-2xl p-4 shadow-sm ${s.bg} ${s.text}`}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <BedDouble className="w-4 h-4" />
                  <span className="font-bold">{bed.room} · {bed.bed_number}</span>
                </div>
                <span className={`w-2.5 h-2.5 rounded-full ${s.dot}`} />
              </div>
              <div className="flex flex-wrap gap-1.5 mb-2">
                <span className="px-2 py-0.5 rounded-full bg-white/70 text-xs font-semibold">{bed.bed_type}</span>
                {bed.isolation !== 'None' && (
                  <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-xs font-semibold">{bed.isolation}</span>
                )}
                {bed.unit && <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs">{bed.unit}</span>}
              </div>
              <p className="text-xs font-medium mb-3">{bed.status}</p>
              {bed.patient ? (
                <p className="text-xs bg-white/70 rounded-lg px-2 py-1 mb-2 truncate">👤 {bed.patient.patient_name}</p>
              ) : (
                <p className="text-xs bg-white/50 rounded-lg px-2 py-1 mb-2 text-slate-500">No patient</p>
              )}
              <div className="flex gap-2">
                {bed.status === 'Available' && (
                  <button
                    onClick={() => setModal(bed)}
                    className="flex-1 flex items-center justify-center gap-1 bg-slate-900 hover:bg-slate-700 text-white text-xs font-medium px-2 py-1.5 rounded-lg transition-colors"
                  >
                    <UserCheck className="w-3 h-3" /> Assign
                  </button>
                )}
                {bed.status === 'Occupied' && (
                  <button
                    onClick={() => release(bed)}
                    className="flex-1 flex items-center justify-center gap-1 bg-white hover:bg-slate-100 border border-slate-300 text-slate-600 text-xs font-medium px-2 py-1.5 rounded-lg transition-colors"
                  >
                    <DoorOpen className="w-3 h-3" /> Release
                  </button>
                )}
                {bed.status === 'Cleaning In Progress' && (
                  <button
                    onClick={() => setStatus(bed, 'Available')}
                    className="flex-1 bg-white hover:bg-slate-100 border border-slate-300 text-slate-600 text-xs font-medium px-2 py-1.5 rounded-lg transition-colors"
                  >
                    Mark Available
                  </button>
                )}
                {bed.status === 'Reserved' && (
                  <button
                    onClick={() => setStatus(bed, 'Available')}
                    className="flex-1 bg-white hover:bg-slate-100 border border-slate-300 text-slate-600 text-xs font-medium px-2 py-1.5 rounded-lg transition-colors"
                  >
                    Open Bed
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {stats?.byType && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-3">Capacity by care type</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {Object.entries(stats.byType).map(([type, c]) => (
              <div key={type} className="border border-slate-100 rounded-xl p-3">
                <p className="text-sm font-semibold text-slate-700">{type}</p>
                <div className="mt-2 h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: `${c.total ? (c.occupied / c.total) * 100 : 0}%` }} />
                </div>
                <p className="text-xs text-slate-500 mt-1.5">
                  {c.available} avail · {c.occupied} occ · {c.cleaning} clean · {c.reserved} res
                </p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-start gap-2 bg-slate-50 rounded-xl px-4 py-3">
            <ShieldAlert className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
            <p className="text-xs text-slate-500">Isolation-aware matching (e.g. negative-pressure rooms for airborne pathogens) and staffing ratios should be governed by hospital policy. AI output requires licensed provider verification.</p>
          </div>
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setModal(null)}>
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-bold text-slate-800 mb-1">Assign patient to bed</h3>
            <p className="text-sm text-slate-500 mb-4">{modal.room} · {modal.bed_number} · {modal.bed_type} {modal.isolation !== 'None' ? `· ${modal.isolation}` : ''}</p>
            <select
              value={assignPatientId}
              onChange={(e) => setAssignPatientId(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option value="">Select patient…</option>
              {patients.map((p) => <option key={p.id} value={p.id}>#{String(p.id).padStart(4, '0')} — {p.name}</option>)}
            </select>
            <div className="flex gap-2">
              <button onClick={() => setModal(null)} className="flex-1 border border-slate-300 text-slate-600 px-4 py-2 rounded-lg font-medium">Cancel</button>
              <button onClick={() => assign(modal)} disabled={!assignPatientId} className="flex-1 bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-lg font-medium disabled:opacity-50">Assign</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
import { useEffect, useState } from 'react';
import axios from 'axios';
import { UserPlus, Search, MoreVertical } from 'lucide-react';
import { format } from 'date-fns';
import Modal from '../components/Modal';

const API = 'http://localhost:5000';

export default function Patients() {
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', contact: '', dob: '', gender: 'Male', address: '', medical_history: '', doctor_id: '' });
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [p, d] = await Promise.all([
          axios.get(`${API}/api/patients`),
          axios.get(`${API}/api/doctors`)
        ]);
        setPatients(p.data);
        setDoctors(d.data);
      } catch { /* noop */ }
      finally {
        setLoading(false);
      }
    };
    load();
  }, [tick]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const createPatient = async () => {
    setErr(null);
    setMsg(null);
    if (!form.name.trim() || !form.contact.trim() || !form.dob) {
      setErr('Name, contact and date of birth are required');
      return;
    }
    try {
      await axios.post(`${API}/api/patients`, { ...form, doctor_id: form.doctor_id ? Number(form.doctor_id) : null });
      setForm({ name: '', contact: '', dob: '', gender: 'Male', address: '', medical_history: '', doctor_id: '' });
      setShowModal(false);
      setMsg('Patient added');
      setTick((t) => t + 1);
    } catch (e) {
      setErr(e.response?.data?.message || 'Failed to add patient');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Patients</h1>
          <p className="text-slate-500 text-sm">Manage hospital patient records</p>
        </div>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-lg font-medium transition-colors shadow-sm">
          <UserPlus className="w-4 h-4" />
          Add Patient
        </button>
      </div>

      {msg && <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-2.5">{msg}</div>}
      {err && <div className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-4 py-2.5">{err}</div>}

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
          <div className="relative w-full max-w-md">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search patients by name or contact..."
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-slate-700 font-medium border-b border-slate-200">
              <tr>
                <th className="px-6 py-4">ID</th>
                <th className="px-6 py-4">Name</th>
                <th className="px-6 py-4">Contact</th>
                <th className="px-6 py-4">Gender</th>
                <th className="px-6 py-4">DOB</th>
                <th className="px-6 py-4">Doctor</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="px-6 py-8 text-center text-slate-500">Loading patients...</td>
                </tr>
              ) : patients.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-8 text-center text-slate-500">No patients found.</td>
                </tr>
              ) : (
                patients.map(patient => (
                  <tr key={patient.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-900">#P{patient.id.toString().padStart(4, '0')}</td>
                    <td className="px-6 py-4 font-medium text-slate-800">{patient.name}</td>
                    <td className="px-6 py-4">{patient.contact}</td>
                    <td className="px-6 py-4">{patient.gender}</td>
                    <td className="px-6 py-4">{format(new Date(patient.dob), 'MMM dd, yyyy')}</td>
                    <td className="px-6 py-4">{patient.doctor_name || '—'}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                        patient.status === 'active' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {patient.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <button className="text-slate-400 hover:text-slate-600">
                        <MoreVertical className="w-5 h-5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={showModal} title="Add Patient" onClose={() => setShowModal(false)}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name *</label>
            <input type="text" value={form.name} onChange={set('name')} placeholder="e.g. John Doe"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Date of Birth *</label>
              <input type="date" value={form.dob} onChange={set('dob')}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Gender</label>
              <select value={form.gender} onChange={set('gender')}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50">
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Attending Doctor</label>
            <select value={form.doctor_id} onChange={set('doctor_id')}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50">
              <option value="">No doctor assigned</option>
              {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Contact *</label>
            <input type="text" value={form.contact} onChange={set('contact')} placeholder="Phone or email"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
            <input type="text" value={form.address} onChange={set('address')} placeholder="Street, city"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Medical History</label>
            <textarea rows="3" value={form.medical_history} onChange={set('medical_history')} placeholder="Allergies, conditions, notes"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none" />
          </div>
          {err && <div className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-4 py-2.5">{err}</div>}
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setShowModal(false)} className="px-4 py-2 border border-slate-300 text-slate-600 hover:bg-slate-50 rounded-lg font-medium transition-colors text-sm">
              Cancel
            </button>
            <button onClick={createPatient} className="px-4 py-2 bg-primary hover:bg-primary/90 text-white rounded-lg font-medium transition-colors text-sm">
              Save Patient
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
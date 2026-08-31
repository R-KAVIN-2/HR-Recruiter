import { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Search, MoreVertical, Plus } from 'lucide-react';
import Modal from '../components/Modal';

const API = 'http://localhost:5000';

export default function Doctors() {
  const { user } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: '', email: '', password: 'password123', department_id: '',
    qualification: '', specialization: '', experience: '', contact: '', consultation_fee: ''
  });
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [d, dep] = await Promise.all([
          axios.get(`${API}/api/doctors`),
          axios.get(`${API}/api/departments`)
        ]);
        setDoctors(d.data);
        setDepartments(dep.data);
      } catch { /* noop */ }
      finally {
        setLoading(false);
      }
    };
    load();
  }, [tick]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const createDoctor = async () => {
    setErr(null);
    setMsg(null);
    if (!form.name.trim() || !form.email.trim() || !form.department_id || !form.contact.trim()) {
      setErr('Name, email, department and contact are required');
      return;
    }
    setSubmitting(true);
    try {
      const u = await axios.post(`${API}/api/users`, { name: form.name, email: form.email, password: form.password, role: 'doctor' });
      await axios.post(`${API}/api/doctors`, {
        user_id: u.data.id,
        department_id: Number(form.department_id),
        qualification: form.qualification,
        specialization: form.specialization,
        experience: Number(form.experience) || 0,
        contact: form.contact,
        consultation_fee: Number(form.consultation_fee) || 0,
        availability: []
      });
      setForm({ name: '', email: '', password: 'password123', department_id: '', qualification: '', specialization: '', experience: '', contact: '', consultation_fee: '' });
      setShowModal(false);
      setMsg(`${form.name} added to medical staff`);
      setTick((t) => t + 1);
    } catch (e) {
      setErr(e.response?.data?.message || 'Failed to add doctor');
    } finally {
      setSubmitting(false);
    }
  };

  const isAdmin = user?.role === 'admin';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Doctors</h1>
          <p className="text-slate-500 text-sm">Manage hospital medical staff</p>
        </div>
        {isAdmin && (
          <button onClick={() => setShowModal(true)} className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-lg font-medium transition-colors shadow-sm">
            <Plus className="w-4 h-4" />
            Add Doctor
          </button>
        )}
      </div>

      {msg && <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-2.5">{msg}</div>}
      {err && <div className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-4 py-2.5">{err}</div>}

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/50">
          <div className="relative w-full max-w-md">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search doctors..."
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-slate-700 font-medium border-b border-slate-200">
              <tr>
                <th className="px-6 py-4">Doctor</th>
                <th className="px-6 py-4">Department</th>
                <th className="px-6 py-4">Specialization</th>
                <th className="px-6 py-4">Experience</th>
                <th className="px-6 py-4">Contact</th>
                <th className="px-6 py-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-slate-500">Loading doctors...</td>
                </tr>
              ) : doctors.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-slate-500">No doctors found.</td>
                </tr>
              ) : (
                doctors.map(doctor => (
                  <tr key={doctor.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold">
                          {doctor.name.charAt(0)}
                        </div>
                        <div>
                          <div className="font-medium text-slate-900">{doctor.name}</div>
                          <div className="text-xs text-slate-500">{doctor.qualification}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-700">{doctor.department_name}</td>
                    <td className="px-6 py-4">{doctor.specialization}</td>
                    <td className="px-6 py-4">{doctor.experience} years</td>
                    <td className="px-6 py-4">{doctor.contact}</td>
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

      <Modal open={showModal} title="Add Doctor" onClose={() => setShowModal(false)}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name *</label>
            <input type="text" value={form.name} onChange={set('name')} placeholder="e.g. Dr. Emily Carter"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email *</label>
              <input type="email" value={form.email} onChange={set('email')} placeholder="doctor@hams.com"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Initial Password</label>
              <input type="text" value={form.password} onChange={set('password')}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Department *</label>
              <select value={form.department_id} onChange={set('department_id')}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50">
                <option value="">Select department</option>
                {departments.map((dep) => <option key={dep.id} value={dep.id}>{dep.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Experience (years)</label>
              <input type="number" min="0" value={form.experience} onChange={set('experience')} placeholder="0"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Qualification</label>
            <input type="text" value={form.qualification} onChange={set('qualification')} placeholder="e.g. MD, DM Cardiology"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Specialization</label>
            <input type="text" value={form.specialization} onChange={set('specialization')} placeholder="e.g. Interventional Cardiology"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Contact</label>
              <input type="text" value={form.contact} onChange={set('contact')} placeholder="Phone"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Consultation Fee (₹)</label>
              <input type="number" min="0" value={form.consultation_fee} onChange={set('consultation_fee')} placeholder="0"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
            </div>
          </div>
          {err && <div className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-4 py-2.5">{err}</div>}
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setShowModal(false)} className="px-4 py-2 border border-slate-300 text-slate-600 hover:bg-slate-50 rounded-lg font-medium transition-colors text-sm">
              Cancel
            </button>
            <button onClick={createDoctor} disabled={submitting} className="px-4 py-2 bg-primary hover:bg-primary/90 disabled:opacity-60 text-white rounded-lg font-medium transition-colors text-sm">
              {submitting ? 'Creating...' : 'Add Doctor'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
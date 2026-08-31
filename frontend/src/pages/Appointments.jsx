import { useEffect, useState } from 'react';
import axios from 'axios';
import { Calendar, Plus, MoreVertical, Search, CheckCircle, XCircle, Clock } from 'lucide-react';
import { format } from 'date-fns';
import Modal from '../components/Modal';

const API = 'http://localhost:5000';

const TIME_SLOTS = [
  '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '12:00 PM', '12:30 PM',
  '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM', '04:00 PM', '04:30 PM', '05:00 PM'
];

export default function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ patient_id: '', doctor_id: '', department_id: '', appointment_date: '', time_slot: TIME_SLOTS[0] });
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [a, p, d, dep] = await Promise.all([
          axios.get(`${API}/api/appointments`),
          axios.get(`${API}/api/patients`),
          axios.get(`${API}/api/doctors`),
          axios.get(`${API}/api/departments`)
        ]);
        setAppointments(a.data);
        setPatients(p.data);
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

  const createAppointment = async () => {
    setErr(null);
    setMsg(null);
    if (!form.patient_id || !form.doctor_id || !form.department_id || !form.appointment_date) {
      setErr('Patient, doctor, department and date are required');
      return;
    }
    try {
      await axios.post(`${API}/api/appointments`, {
        ...form,
        patient_id: Number(form.patient_id),
        doctor_id: Number(form.doctor_id),
        department_id: Number(form.department_id)
      });
      setForm({ patient_id: '', doctor_id: '', department_id: '', appointment_date: '', time_slot: TIME_SLOTS[0] });
      setShowModal(false);
      setMsg('Appointment booked');
      setTick((t) => t + 1);
    } catch (e) {
      setErr(e.response?.data?.message || 'Failed to book appointment');
    }
  };

  const StatusBadge = ({ status }) => {
    switch(status) {
      case 'confirmed':
        return <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-600 border border-emerald-100"><CheckCircle className="w-3.5 h-3.5" /> Confirmed</span>;
      case 'pending':
        return <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-yellow-50 text-yellow-600 border border-yellow-100"><Clock className="w-3.5 h-3.5" /> Pending</span>;
      case 'cancelled':
        return <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-red-50 text-red-600 border border-red-100"><XCircle className="w-3.5 h-3.5" /> Cancelled</span>;
      default:
        return <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-50 text-slate-600 border border-slate-200">{status}</span>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Appointments</h1>
          <p className="text-slate-500 text-sm">Manage scheduled consultations</p>
        </div>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-lg font-medium transition-colors shadow-sm">
          <Plus className="w-4 h-4" />
          Book Appointment
        </button>
      </div>

      {msg && <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-2.5">{msg}</div>}
      {err && <div className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-4 py-2.5">{err}</div>}

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-4 justify-between bg-slate-50/50">
          <div className="relative w-full max-w-md">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search appointments..."
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
            />
          </div>
          <div className="flex gap-2">
            <select className="border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-600 focus:outline-none focus:ring-2 focus:ring-primary/50">
              <option>All Statuses</option>
              <option>Confirmed</option>
              <option>Pending</option>
              <option>Cancelled</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-slate-700 font-medium border-b border-slate-200">
              <tr>
                <th className="px-6 py-4">ID</th>
                <th className="px-6 py-4">Patient</th>
                <th className="px-6 py-4">Doctor</th>
                <th className="px-6 py-4">Date & Time</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-slate-500">Loading appointments...</td>
                </tr>
              ) : appointments.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-slate-500">No appointments found.</td>
                </tr>
              ) : (
                appointments.map(apt => (
                  <tr key={apt.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-900">#A{apt.id.toString().padStart(4, '0')}</td>
                    <td className="px-6 py-4 font-medium text-slate-800">{apt.patient_name}</td>
                    <td className="px-6 py-4">
                      <div className="text-slate-800 font-medium">{apt.doctor_name}</div>
                      <div className="text-xs text-slate-500">{apt.specialization}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-slate-400" />
                        <span className="font-medium text-slate-700">{format(new Date(apt.appointment_date), 'MMM dd, yyyy')}</span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 ml-6">{apt.time_slot}</div>
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={apt.status} />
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

      <Modal open={showModal} title="Book Appointment" onClose={() => setShowModal(false)}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Patient *</label>
            <select value={form.patient_id} onChange={set('patient_id')}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50">
              <option value="">Select patient</option>
              {patients.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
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
              <label className="block text-sm font-medium text-slate-700 mb-1">Doctor *</label>
              <select value={form.doctor_id} onChange={set('doctor_id')}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50">
                <option value="">Select doctor</option>
                {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Date *</label>
              <input type="date" value={form.appointment_date} onChange={set('appointment_date')}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Time Slot</label>
              <select value={form.time_slot} onChange={set('time_slot')}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50">
                {TIME_SLOTS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
          {err && <div className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-4 py-2.5">{err}</div>}
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setShowModal(false)} className="px-4 py-2 border border-slate-300 text-slate-600 hover:bg-slate-50 rounded-lg font-medium transition-colors text-sm">
              Cancel
            </button>
            <button onClick={createAppointment} className="px-4 py-2 bg-primary hover:bg-primary/90 text-white rounded-lg font-medium transition-colors text-sm">
              Book Appointment
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
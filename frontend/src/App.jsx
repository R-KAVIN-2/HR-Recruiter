import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import DashboardLayout from './layouts/DashboardLayout';
import DashboardHome from './pages/DashboardHome';
import Patients from './pages/Patients';
import Doctors from './pages/Doctors';
import Departments from './pages/Departments';
import Appointments from './pages/Appointments';
import AISummarizer from './pages/AISummarizer';
import AIImaging from './pages/AIImaging';
import TriageQueue from './pages/TriageQueue';
import BedManagement from './pages/BedManagement';
import MedicalCoding from './pages/MedicalCoding';
import InventorySync from './pages/InventorySync';
import Telemedicine from './pages/Telemedicine';
import Billing from './pages/Billing';
import Pharmacy from './pages/Pharmacy';
import Lab from './pages/Lab';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        
        {/* Protected Dashboard Routes */}
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<DashboardHome />} />
          <Route path="patients" element={<Patients />} />
          <Route path="doctors" element={<Doctors />} />
          <Route path="departments" element={<Departments />} />
          <Route path="appointments" element={<Appointments />} />
          <Route path="ai-summarizer" element={<AISummarizer />} />
          <Route path="imaging" element={<AIImaging />} />
          <Route path="triage" element={<TriageQueue />} />
          <Route path="beds" element={<BedManagement />} />
          <Route path="coding" element={<MedicalCoding />} />
          <Route path="inventory" element={<InventorySync />} />
          <Route path="telemedicine" element={<Telemedicine />} />
          <Route path="billing" element={<Billing />} />
          <Route path="pharmacy" element={<Pharmacy />} />
          <Route path="lab" element={<Lab />} />
          {/* Fallback inside dashboard */}
          <Route path="*" element={<div className="p-8 text-slate-500">Page under construction...</div>} />
        </Route>
        
        {/* Fallback */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}

export default App;

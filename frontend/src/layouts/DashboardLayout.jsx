import { Outlet, Navigate, useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  LayoutDashboard, UserRound, Stethoscope, 
  Building2, Calendar, FileText, Pill, FlaskConical,
  LogOut, Menu, Sparkles, ScanLine, HeartPulse,
  BedDouble, Hash, Boxes, Video
} from 'lucide-react';
import { motion } from 'framer-motion';

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const menuItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, roles: ['admin', 'doctor', 'receptionist', 'patient'] },
    { name: 'Patients', path: '/dashboard/patients', icon: UserRound, roles: ['admin', 'receptionist', 'doctor'] },
    { name: 'Doctors', path: '/dashboard/doctors', icon: Stethoscope, roles: ['admin', 'receptionist'] },
    { name: 'Departments', path: '/dashboard/departments', icon: Building2, roles: ['admin'] },
    { name: 'Appointments', path: '/dashboard/appointments', icon: Calendar, roles: ['admin', 'doctor', 'receptionist', 'patient'] },
    { name: 'Billing', path: '/dashboard/billing', icon: FileText, roles: ['admin', 'receptionist'] },
    { name: 'Pharmacy', path: '/dashboard/pharmacy', icon: Pill, roles: ['admin', 'doctor', 'receptionist'] },
    { name: 'Laboratory', path: '/dashboard/lab', icon: FlaskConical, roles: ['admin', 'doctor'] },
    { name: 'AI Summarizer', path: '/dashboard/ai-summarizer', icon: Sparkles, roles: ['admin', 'doctor', 'receptionist'] },
    { name: 'Imaging Pre-Screen', path: '/dashboard/imaging', icon: ScanLine, roles: ['admin', 'doctor', 'receptionist'] },
    { name: 'Smart Triage', path: '/dashboard/triage', icon: HeartPulse, roles: ['admin', 'doctor', 'receptionist'] },
    { name: 'Bed Allocation', path: '/dashboard/beds', icon: BedDouble, roles: ['admin', 'receptionist'] },
    { name: 'ICD-11 Coding', path: '/dashboard/coding', icon: Hash, roles: ['admin', 'receptionist'] },
    { name: 'Inventory Sync', path: '/dashboard/inventory', icon: Boxes, roles: ['admin', 'receptionist'] },
    { name: 'Telemedicine', path: '/dashboard/telemedicine', icon: Video, roles: ['admin', 'doctor', 'patient'] },
  ];

  const filteredMenu = menuItems.filter(item => item.roles.includes(user.role));

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 hidden md:flex flex-col sticky top-0 h-screen">
        <div className="h-16 flex items-center px-6 border-b border-slate-100">
<div className="flex items-center gap-2 text-primary font-bold text-xl">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                <Stethoscope className="w-5 h-5 text-white" />
              </div>
              AegisHealth OS
            </div>
        </div>
        
        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {filteredMenu.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-colors ${
                  isActive 
                  ? 'bg-primary/10 text-primary' 
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-primary' : 'text-slate-400'}`} />
                {item.name}
              </Link>
            );
          })}
        </div>

        <div className="p-4 border-t border-slate-100">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold uppercase">
              {user.name.charAt(0)}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-medium text-slate-900 truncate">{user.name}</p>
              <p className="text-xs text-slate-500 capitalize">{user.role}</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors font-medium"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-screen overflow-hidden">
        {/* Mobile Header (simplified) */}
        <header className="h-16 bg-white border-b border-slate-200 md:hidden flex items-center justify-between px-4 sticky top-0 z-20">
          <div className="flex items-center gap-2 text-primary font-bold">
            HAMS
          </div>
          <button className="text-slate-500">
            <Menu className="w-6 h-6" />
          </button>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-auto p-4 md:p-8">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <Outlet />
          </motion.div>
        </div>
      </main>
    </div>
  );
}

import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Users, Calendar, Stethoscope, DollarSign, TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';

const StatCard = ({ title, value, icon: Icon, trend, colorClass }) => (
  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
    <div className="flex items-center justify-between mb-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colorClass}`}>
        <Icon className="w-6 h-6" />
      </div>
      {trend && (
        <span className="flex items-center text-sm font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
          <TrendingUp className="w-3 h-3 mr-1" /> {trend}
        </span>
      )}
    </div>
    <h3 className="text-slate-500 font-medium text-sm">{title}</h3>
    <h2 className="text-3xl font-bold text-slate-800 mt-1">{value}</h2>
  </div>
);

export default function DashboardHome() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard Overview</h1>
        <p className="text-slate-500">Welcome back, {user?.name}. Here's what's happening today.</p>
      </header>

      {user?.role === 'admin' && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          <StatCard 
            title="Total Patients" 
            value="1,284" 
            icon={Users} 
            trend="+12%" 
            colorClass="bg-blue-50 text-blue-600" 
          />
          <StatCard 
            title="Total Doctors" 
            value="42" 
            icon={Stethoscope} 
            trend="+2" 
            colorClass="bg-indigo-50 text-indigo-600" 
          />
          <StatCard 
            title="Today's Appointments" 
            value="156" 
            icon={Calendar} 
            trend="+5%" 
            colorClass="bg-orange-50 text-orange-600" 
          />
          <StatCard 
            title="Total Revenue" 
            value="$45,231" 
            icon={DollarSign} 
            trend="+8%" 
            colorClass="bg-emerald-50 text-emerald-600" 
          />
        </motion.div>
      )}

      {/* Add more sections like recent appointments, charts, etc. */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm min-h-[400px]">
           <h3 className="text-lg font-bold text-slate-800 mb-4">Revenue Analytics</h3>
           {/* Chart placeholder */}
           <div className="h-64 flex items-center justify-center border-2 border-dashed border-slate-100 rounded-xl bg-slate-50">
             <span className="text-slate-400 font-medium">Chart Area (Recharts)</span>
           </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm min-h-[400px]">
           <h3 className="text-lg font-bold text-slate-800 mb-4">Recent Appointments</h3>
           <div className="space-y-4">
             {/* List placeholder */}
             {[1, 2, 3, 4].map((i) => (
               <div key={i} className="flex items-center gap-4 p-3 rounded-xl hover:bg-slate-50 transition-colors">
                 <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center">
                   <Users className="w-5 h-5 text-slate-500" />
                 </div>
                 <div className="flex-1">
                   <h4 className="text-sm font-semibold text-slate-800">Patient Name</h4>
                   <p className="text-xs text-slate-500">Cardiology • 10:30 AM</p>
                 </div>
                 <div className="px-2 py-1 bg-yellow-50 text-yellow-600 text-xs font-medium rounded-md">
                   Pending
                 </div>
               </div>
             ))}
           </div>
        </div>
      </div>
    </div>
  );
}

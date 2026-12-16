import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { 
  ShieldCheck, LayoutDashboard, Wrench, Package, Calendar, LogOut, Cpu, QrCode, ShieldAlert, Moon, Sun, PieChart, History, Menu, X
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import NotificationBell from './NotificationBell';

const MainLayout = () => {
  const location = useLocation();
  const { user, logout } = useAuth();
  const { isDarkMode, toggleTheme } = useTheme();
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);

  const handleLogout = () => {
    logout();
  };

  const navItems = [
    { path: '/dashboard', icon: <LayoutDashboard size={18} />, label: 'Dashboard & ML' },
    { path: '/job-requests', icon: <Wrench size={18} />, label: 'İş İstekleri & Arıza' },
    { path: '/stock', icon: <Package size={18} />, label: 'Kritik Stok' },
    { path: '/periodic', icon: <Calendar size={18} />, label: 'Periyodik Bakım' },
    { path: '/equipment', icon: <Cpu size={18} />, label: 'Ekipmanlar & QR' },
    { path: '/qr-scanner', icon: <QrCode size={18} />, label: 'QR Kod Okut' },
    // Admin ve Yönetici Raporları görebilir
    ...((user?.role === 'ADMIN' || user?.role === 'YONETICI') ? [{ path: '/reports', icon: <PieChart size={18} />, label: 'Raporlar & Analiz' }] : []),
    { path: '/maintenance-records', icon: <History size={18} />, label: 'Bakım Geçmişi' },
    // Admin menü öğesi — sadece ADMIN rolündeyse görünür
    ...(user?.role === 'ADMIN' ? [{ path: '/admin', icon: <ShieldAlert size={18} />, label: 'Admin Paneli', adminOnly: true }] : []),
  ];


  return (
    <div className="flex min-h-screen overflow-x-hidden bg-slate-50 dark:bg-[#0b1120] text-slate-900 dark:text-slate-100 font-sans transition-colors duration-300">
       
      {/* MOBİL ÜST BAR (TOPBAR) */}
      <header className="lg:hidden fixed top-0 w-full z-40 bg-slate-950/95 backdrop-blur-xl border-b border-slate-800 flex items-center justify-between px-4 h-16 shadow-lg">
        <div className="flex items-center space-x-2">
          <div className="p-1.5 bg-blue-500/10 text-blue-400 rounded-lg"><ShieldCheck size={24} /></div>
          <h1 className="font-bold text-white text-lg tracking-wide">Adient BYS</h1>
        </div>
        <button 
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="text-slate-300 hover:text-white p-2"
        >
          {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </header>

      {/* KARANLIK ARKA PLAN (OVERLAY) */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* SOL MENÜ (SIDEBAR) - Her zaman koyu renk */}
      <aside className={`w-64 bg-slate-950/95 backdrop-blur-xl border-r border-slate-800 flex flex-col fixed h-screen z-50 shadow-2xl transition-transform duration-300 ease-in-out lg:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6 flex items-center space-x-3 mb-2 h-16 lg:h-auto">
          <div className="p-2 bg-blue-500/10 text-blue-400 rounded-xl hidden lg:block"><ShieldCheck size={28} /></div>
          <div>
            <h1 className="font-bold text-white leading-tight tracking-wide hidden lg:block">Adient BYS</h1>
            <p className="text-[10px] text-slate-500 uppercase font-semibold tracking-wider hidden lg:block">Kestirimci Bakım</p>
          </div>
          {/* Mobil ekranlarda sidebar içindeki kapatma butonu opsiyonel */}
          <div className="lg:hidden flex items-center justify-between w-full">
            <span className="text-white font-bold tracking-wide">Menü</span>
            <button onClick={() => setIsSidebarOpen(false)} className="text-slate-400 hover:text-white"><X size={24}/></button>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-2 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location.pathname.startsWith(item.path);
            return (
              <Link 
                key={item.path} 
                to={item.path} 
                onClick={() => setIsSidebarOpen(false)}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  isActive 
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' 
                    : 'text-slate-400 hover:bg-slate-900/50 hover:text-indigo-300'
                }`}
              >
                {item.icon}<span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 bg-slate-950">
          
          {/* Tema Değiştirme */}
          <button 
            onClick={toggleTheme}
            className="flex items-center space-x-3 w-full px-4 py-2 mb-2 rounded-xl text-sm font-medium text-slate-400 hover:text-amber-300 hover:bg-slate-900 transition-colors"
          >
            {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
            <span>{isDarkMode ? 'Açık Tema' : 'Karanlık Tema'}</span>
          </button>

          <div className="flex items-center justify-between mb-3 px-2">
            <div className="flex items-center space-x-3 overflow-hidden">
              <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-indigo-400 font-bold text-sm shrink-0">
                {user?.adSoyad ? user.adSoyad.split(' ').map(n=>n[0]).join('').substring(0,2) : 'IK'}
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-bold text-white truncate">{user?.adSoyad || 'İklime Kurt'}</p>
                <p className="text-xs text-indigo-400 font-semibold">{user?.role || 'ADMIN'}</p>
              </div>
            </div>
            <NotificationBell />
          </div>
          <button 
            onClick={handleLogout} 
            className="flex items-center space-x-3 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 w-full px-4 py-2.5 rounded-xl text-sm font-medium transition-colors"
          >
            <LogOut size={18} /><span>Sistemden Çık</span>
          </button>
        </div>
      </aside>

      {/* SAĞ İÇERİK ALANI */}
      <main className="flex-1 min-w-0 max-w-full lg:ml-64 p-3 lg:p-8 mt-16 lg:mt-0 transition-colors duration-300">
        <Outlet />
      </main>

    </div>
  );
};

export default MainLayout;
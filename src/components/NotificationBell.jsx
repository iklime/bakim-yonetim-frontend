import React, { useState, useEffect, useRef } from 'react';
import { Bell, Check, Info, AlertTriangle, AlertCircle, RefreshCw } from 'lucide-react';
import axiosInstance from '../services/axiosInstance';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const NotificationBell = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef(null);

  const fetchUnreadNotifications = async () => {
    if (!user) return;
    try {
      setLoading(true);
      const res = await axiosInstance.get('/notifications/unread');
      setNotifications(res.data);
    } catch (err) {
      console.warn("Bildirimler yüklenemedi:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUnreadNotifications();
    // 1 dakikada bir kontrol et
    const interval = setInterval(fetchUnreadNotifications, 60000);
    return () => clearInterval(interval);
  }, [user]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMarkAsRead = async (id, e) => {
    e.stopPropagation();
    try {
      await axiosInstance.put(`/notifications/${id}/read`);
      // Listeden çıkar
      setNotifications(prev => prev.filter(n => n.id !== id));
    } catch (err) {
      console.warn("Bildirim okundu işaretlenemedi:", err);
    }
  };

  const markAllAsRead = async () => {
    for (const notif of notifications) {
      try {
        await axiosInstance.put(`/notifications/${notif.id}/read`);
      } catch (e) {
        // ignore
      }
    }
    setNotifications([]);
  };

  const getIconForType = (type) => {
    switch (type) {
      case 'IS_ISTEGI': return <Info size={16} className="text-blue-500" />;
      case 'ARIZA': return <AlertTriangle size={16} className="text-rose-500" />;
      case 'PERIYODIK_BAKIM': return <RefreshCw size={16} className="text-emerald-500" />;
      case 'KRITIK_STOK': return <AlertCircle size={16} className="text-amber-500" />;
      default: return <Info size={16} className="text-indigo-500" />;
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleString('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  };

  const handleNotificationClick = (notif) => {
    setIsOpen(false); // Close dropdown
    // Yönlendirme mantığı (notif.tip üzerinden Enum isimleriyle eşleşir)
    if (notif.tip === 'IS_ISTEGI' || notif.tip === 'ARIZA') {
      navigate('/job-requests');
    } else if (notif.tip === 'PERIYODIK_BAKIM') {
      navigate('/periodic');
    } else if (notif.tip === 'KRITIK_STOK') {
      navigate('/stock');
    }
  };

  if (!user) return null;

  return (
    <div className="relative" ref={dropdownRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl transition-colors"
      >
        <Bell size={20} />
        {notifications.length > 0 && (
          <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full animate-pulse border border-slate-50 dark:border-slate-950"></span>
        )}
      </button>

      {isOpen && (
        <div className="absolute left-0 sm:left-0 bottom-full mb-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl z-[9999] overflow-hidden transform opacity-100 scale-100 transition-all origin-bottom-left">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50">
            <h3 className="font-bold text-slate-800 dark:text-white text-sm">Bildirimler</h3>
            {notifications.length > 0 && (
              <button 
                onClick={markAllAsRead}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500"
              >
                Tümünü Okundu İşaretle
              </button>
            )}
          </div>
          
          <div className="max-h-96 overflow-y-auto">
            {loading && notifications.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">Yükleniyor...</div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center text-slate-500 dark:text-slate-400">
                <Bell size={32} className="mx-auto mb-3 opacity-20" />
                <p className="text-sm">Yeni bildiriminiz yok.</p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {notifications.map((notif) => (
                  <li 
                    key={notif.id} 
                    onClick={() => handleNotificationClick(notif)}
                    className="p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors flex items-start gap-3 group cursor-pointer"
                  >
                    <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0">
                      {getIconForType(notif.tip)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 dark:text-white truncate">{notif.baslik}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">{notif.mesaj}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">{formatDate(notif.olusturmaTarihi)}</p>
                        {notif.ilgiliKayitId && (
                          <span className="text-[9px] bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-1.5 py-0.5 rounded-sm font-mono">
                            ID: {notif.ilgiliKayitId}
                          </span>
                        )}
                      </div>
                    </div>
                    <button 
                      onClick={(e) => handleMarkAsRead(notif.id, e)}
                      title="Okundu İşaretle"
                      className="opacity-0 group-hover:opacity-100 p-1.5 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 rounded-lg transition-all shrink-0"
                    >
                      <Check size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;

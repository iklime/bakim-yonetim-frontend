import React, { useState, useEffect, useCallback } from 'react';
import {
  Users, Building2, Factory, Plus, Pencil, PowerOff, Power,
  Trash2, X, Loader2, ShieldAlert, CheckCircle2, AlertCircle,
  ChevronDown, Search
} from 'lucide-react';
import axiosInstance from '../services/axiosInstance';

// ─── Sabitler ────────────────────────────────────────────────────────────────
const ROL_CONFIG = {
  ADMIN:      { label: 'Admin',      color: 'bg-red-500/10 text-red-400 border-red-500/20' },
  SEF:        { label: 'Şef',        color: 'bg-orange-500/10 text-orange-400 border-orange-500/20' },
  YONETICI:   { label: 'Yönetici',   color: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' },
  TEKNISYEN:  { label: 'Teknisyen',  color: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
  OPERATOR:   { label: 'Operatör',   color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
};
const ALL_ROLES = ['ADMIN', 'SEF', 'YONETICI', 'TEKNISYEN', 'OPERATOR'];

// ─── Toast Bileşeni ──────────────────────────────────────────────────────────
const Toast = ({ msg, type, onClose }) => {
  useEffect(() => { const t = setTimeout(onClose, 3500); return () => clearTimeout(t); }, [onClose]);
  return (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-2xl shadow-xl border text-sm font-medium animate-pulse ${
      type === 'success' ? 'bg-emerald-900/80 border-emerald-500/30 text-emerald-300' : 'bg-red-900/80 border-red-500/30 text-red-300'
    }`}>
      {type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
      {msg}
      <button onClick={onClose} className="ml-2 opacity-60 hover:opacity-100"><X size={14} /></button>
    </div>
  );
};

// ─── Modal Bileşeni ──────────────────────────────────────────────────────────
const Modal = ({ title, onClose, children }) => (
  <div className="fixed inset-0 z-40 bg-slate-900/30 dark:bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl w-full max-w-lg shadow-2xl">
      <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-800">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors"><X size={20} /></button>
      </div>
      <div className="p-6">{children}</div>
    </div>
  </div>
);

// ─── Form Input ─────────────────────────────────────────────────────────────
const FormInput = ({ label, error, ...props }) => (
  <div>
    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">{label}</label>
    <input
      className={`w-full bg-slate-50 dark:bg-slate-950 border rounded-xl px-4 py-2.5 text-slate-800 dark:text-white text-sm focus:outline-none focus:border-indigo-500 transition-colors ${error ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'}`}
      {...props}
    />
    {error && <p className="text-red-500 dark:text-red-400 text-xs mt-1">{error}</p>}
  </div>
);

// ─── Form Select ─────────────────────────────────────────────────────────────
const FormSelect = ({ label, error, children, ...props }) => (
  <div>
    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">{label}</label>
    <div className="relative">
      <select
        className={`w-full bg-slate-50 dark:bg-slate-950 border rounded-xl px-4 py-2.5 text-slate-800 dark:text-white text-sm focus:outline-none focus:border-indigo-500 transition-colors appearance-none ${error ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'}`}
        {...props}
      >
        {children}
      </select>
      <ChevronDown size={16} className="absolute right-3 top-3 text-slate-400 pointer-events-none" />
    </div>
    {error && <p className="text-red-500 dark:text-red-400 text-xs mt-1">{error}</p>}
  </div>
);

// ─── Ana Sayfa ───────────────────────────────────────────────────────────────
const AdminPanelPage = () => {
  const [activeTab, setActiveTab] = useState('users');
  const [toast, setToast] = useState(null);
  const showToast = (msg, type = 'success') => setToast({ msg, type });

  // ── Kullanıcılar state ──
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [entities, setEntities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [userModal, setUserModal] = useState(null); // null | 'create' | {user}
  const [userDetailModal, setUserDetailModal] = useState(null); // null | {user}
  const [userForm, setUserForm] = useState({ kullaniciKodu: '', ad: '', soyad: '', email: '', rol: 'TEKNISYEN', entityId: '', departmentId: '' });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // ── Departman state ──
  const [deptModal, setDeptModal] = useState(false);
  const [deptForm, setDeptForm] = useState({ ad: '', entityId: '' });
  const [deptSaving, setDeptSaving] = useState(false);

  // ── Tesis state ──
  const [entityModal, setEntityModal] = useState(false);
  const [entityForm, setEntityForm] = useState({ ad: '' });
  const [entitySaving, setEntitySaving] = useState(false);

  // ── Silme Onay state ──
  const [deleteConfirm, setDeleteConfirm] = useState(null); // { type: 'dept'|'entity', id: null }

  // ─── Veri Yükleme ────────────────────────────────────────────────────────
  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [usersRes, deptsRes, entitiesRes] = await Promise.all([
        axiosInstance.get('/users'),
        axiosInstance.get('/departments'),
        axiosInstance.get('/entities'),
      ]);
      setUsers(Array.isArray(usersRes.data) ? usersRes.data : []);
      setDepartments(Array.isArray(deptsRes.data) ? deptsRes.data : []);
      setEntities(Array.isArray(entitiesRes.data) ? entitiesRes.data : []);
    } catch (e) {
      showToast('Veriler yüklenirken hata oluştu.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // ─── Kullanıcı İşlemleri ─────────────────────────────────────────────────
  const openCreateUser = () => {
    setUserForm({ kullaniciKodu: '', ad: '', soyad: '', email: '', rol: 'TEKNISYEN', entityId: entities[0]?.id || '', departmentId: '' });
    setFormErrors({});
    setUserModal('create');
  };

  const openEditUser = (u) => {
    setUserForm({ ad: u.ad, soyad: u.soyad, email: u.email, rol: u.rol, departmentId: u.departmentId || '' });
    setFormErrors({});
    setUserModal(u);
  };

  const validateUserForm = (isCreate) => {
    const errs = {};
    if (isCreate && !userForm.kullaniciKodu.trim()) errs.kullaniciKodu = 'Zorunlu alan.';
    if (!userForm.ad.trim()) errs.ad = 'Zorunlu alan.';
    if (!userForm.soyad.trim()) errs.soyad = 'Zorunlu alan.';
    if (!userForm.email.trim() || !userForm.email.includes('@')) errs.email = 'Geçerli e-posta giriniz.';
    if (isCreate && !userForm.entityId) errs.entityId = 'Tesis seçiniz.';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveUser = async () => {
    const isCreate = userModal === 'create';
    if (!validateUserForm(isCreate)) return;
    setSaving(true);
    try {
      const parsedEntityId = parseInt(userForm.entityId, 10);
      const parsedDeptId   = userForm.departmentId ? parseInt(userForm.departmentId, 10) : null;

      if (isCreate && (!parsedEntityId || isNaN(parsedEntityId))) {
        showToast('Lütfen geçerli bir tesis seçiniz.', 'error');
        setSaving(false);
        return;
      }

      const payload = isCreate
        ? { kullaniciKodu: userForm.kullaniciKodu, ad: userForm.ad, soyad: userForm.soyad, email: userForm.email, rol: userForm.rol, entityId: parsedEntityId, departmentId: (!parsedDeptId || isNaN(parsedDeptId)) ? null : parsedDeptId }
        : { ad: userForm.ad, soyad: userForm.soyad, email: userForm.email, rol: userForm.rol, departmentId: (!parsedDeptId || isNaN(parsedDeptId)) ? null : parsedDeptId };

      if (isCreate) {
        await axiosInstance.post('/users', payload);
        showToast('Personel başarıyla eklendi.');
      } else {
        await axiosInstance.put(`/users/${userModal.id}`, payload);
        showToast('Personel güncellendi.');
      }
      setUserModal(null);
      fetchAll();
    } catch (e) {
      const msg = e.response?.data?.message || e.response?.data || 'Kayıt sırasında hata oluştu.';
      showToast(String(msg), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (u) => {
    try {
      await axiosInstance.patch(`/users/${u.id}/toggle-active`);
      showToast(`${u.ad} ${u.soyad} ${u.isActive ? 'pasife alındı' : 'aktifleştirildi'}.`);
      fetchAll();
    } catch {
      showToast('İşlem sırasında hata oluştu.', 'error');
    }
  };

  // ─── Departman İşlemleri ──────────────────────────────────────────────────
  const handleSaveDept = async () => {
    if (!deptForm.ad.trim() || !deptForm.entityId) { showToast('Ad ve tesis zorunludur.', 'error'); return; }
    setDeptSaving(true);
    try {
      const payload = {
        ad: deptForm.ad,
        factoryEntity: { id: Number(deptForm.entityId) },
        sef: deptForm.sefId ? { id: Number(deptForm.sefId) } : null,
        yonetici: deptForm.yoneticiId ? { id: Number(deptForm.yoneticiId) } : null
      };

      if (deptForm.id) {
        await axiosInstance.put(`/departments/${deptForm.id}`, payload);
        showToast('Departman güncellendi.');
      } else {
        await axiosInstance.post('/departments', payload);
        showToast('Departman eklendi.');
      }
      
      setDeptModal(false);
      setDeptForm({ ad: '', entityId: '', sefId: '', yoneticiId: '' });
      fetchAll();
    } catch (e) {
      showToast(e.response?.data?.message || 'Hata oluştu.', 'error');
    } finally { setDeptSaving(false); }
  };

  const confirmDeleteDept = (id) => setDeleteConfirm({ type: 'dept', id });

  // ─── Tesis İşlemleri ─────────────────────────────────────────────────────
  const handleSaveEntity = async () => {
    if (!entityForm.ad.trim()) { showToast('Tesis adı zorunludur.', 'error'); return; }
    setEntitySaving(true);
    try {
      await axiosInstance.post('/entities', { ad: entityForm.ad });
      showToast('Tesis eklendi.');
      setEntityModal(false);
      setEntityForm({ ad: '' });
      fetchAll();
    } catch (e) {
      showToast(e.response?.data?.message || 'Hata oluştu.', 'error');
    } finally { setEntitySaving(false); }
  };

  const confirmDeleteEntity = (id) => setDeleteConfirm({ type: 'entity', id });

  const executeDelete = async () => {
    if (!deleteConfirm) return;
    try {
      if (deleteConfirm.type === 'dept') {
        await axiosInstance.delete(`/departments/${deleteConfirm.id}`);
        showToast('Departman başarıyla silindi.');
      } else if (deleteConfirm.type === 'entity') {
        await axiosInstance.delete(`/entities/${deleteConfirm.id}`);
        showToast('Tesis başarıyla silindi.');
      }
      fetchAll();
    } catch (err) {
      showToast('Bu kayıt kullanımda olduğu için silinemez.', 'error');
    } finally {
      setDeleteConfirm(null);
    }
  };

  // ─── Filtrelenmiş kullanıcı listesi ──────────────────────────────────────
  const filteredUsers = users.filter(u =>
    `${u.ad} ${u.soyad} ${u.kullaniciKodu} ${u.email}`.toLowerCase().includes(search.toLowerCase())
  );

  // ─── Sekmeler ─────────────────────────────────────────────────────────────
  const tabs = [
    { id: 'users',      icon: <Users size={16} />,     label: `Personel (${users.length})` },
    { id: 'departments',icon: <Building2 size={16} />, label: `Departmanlar (${departments.length})` },
    { id: 'entities',   icon: <Factory size={16} />,   label: `Tesisler (${entities.length})` },
  ];

  return (
    <div className="space-y-6">

      {/* ── Başlık ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-red-100 dark:bg-red-500/10 text-red-600 dark:text-red-400 rounded-2xl border border-red-200 dark:border-red-500/20">
            <ShieldAlert size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Admin Paneli</h1>
            <p className="text-slate-500 text-sm">Personel, departman ve tesis yönetimi</p>
          </div>
        </div>
      </div>

      {/* ── Sekmeler ── */}
      <div className="flex gap-2 bg-slate-100 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 p-1.5 rounded-2xl w-fit">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              activeTab === tab.id
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* ══════════════════════ PERSONEL SEKMESİ ══════════════════════ */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            {/* Arama */}
            <div className="relative flex-1 max-w-sm">
              <Search size={16} className="absolute left-3 top-3 text-slate-400" />
              <input
                placeholder="Ad, kod veya e-posta ile ara..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-4 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <button
              onClick={openCreateUser}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-all shadow-lg shadow-indigo-600/20"
            >
              <Plus size={16} /> Yeni Personel Ekle
            </button>
          </div>

          {/* Tablo */}
          <div className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
            {loading ? (
              <div className="flex items-center justify-center py-16 text-slate-500">
                <Loader2 className="animate-spin mr-2" size={20} /> Yükleniyor...
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center py-16 text-slate-500">
                <Users size={40} className="mx-auto mb-3 opacity-30" />
                <p>Kayıtlı personel bulunamadı.</p>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 text-slate-500 text-xs uppercase tracking-wider">
                    <th className="text-left px-5 py-3">Personel</th>
                    <th className="text-left px-5 py-3">Kullanıcı Kodu</th>
                    <th className="text-left px-5 py-3">Rol</th>
                    <th className="text-left px-5 py-3">Departman</th>
                    <th className="text-left px-5 py-3">Tesis</th>
                    <th className="text-left px-5 py-3">Kayıt Tarihi</th>
                    <th className="text-left px-5 py-3">Durum</th>
                    <th className="text-center px-5 py-3">İşlemler</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u, i) => (
                    <tr key={u.id} className={`border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors ${i % 2 === 0 ? '' : 'bg-slate-50/50 dark:bg-slate-900/30'}`}>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-xs font-bold text-indigo-500 dark:text-indigo-400">
                            {u.ad?.[0]}{u.soyad?.[0]}
                          </div>
                          <div>
                            <p className="font-medium text-slate-800 dark:text-white">{u.ad} {u.soyad}</p>
                            <p className="text-xs text-slate-500">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-slate-700 dark:text-slate-300">{u.kullaniciKodu}</td>
                      <td className="px-5 py-3.5">
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${ROL_CONFIG[u.rol]?.color || 'bg-slate-100 dark:bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-500/20'}`}>
                          {ROL_CONFIG[u.rol]?.label || u.rol}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 dark:text-slate-400">{u.departmentAdi || '—'}</td>
                      <td className="px-5 py-3.5 text-slate-600 dark:text-slate-400">{u.factoryEntityAdi || '—'}</td>
                      <td className="px-5 py-3.5 text-slate-500 font-mono text-xs">{u.olusturmaTarihi ? new Date(u.olusturmaTarihi).toLocaleDateString('tr-TR') : '—'}</td>
                      <td className="px-5 py-3.5">
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${u.isActive ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20' : 'bg-slate-100 dark:bg-slate-700/50 text-slate-500 border border-slate-200 dark:border-slate-700'}`}>
                          {u.isActive ? 'Aktif' : 'Pasif'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setUserDetailModal(u)}
                            title="İncele"
                            className="p-1.5 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 rounded-lg transition-colors"
                          >
                            <Search size={15} />
                          </button>
                          <button
                            onClick={() => openEditUser(u)}
                            title="Düzenle"
                            className="p-1.5 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 rounded-lg transition-colors"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => handleToggleActive(u)}
                            title={u.isActive ? 'Pasife Al' : 'Aktifleştir'}
                            className={`p-1.5 rounded-lg transition-colors ${u.isActive ? 'text-slate-400 hover:text-orange-500 hover:bg-orange-50 dark:hover:text-orange-400 dark:hover:bg-orange-500/10' : 'text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 dark:hover:text-emerald-400 dark:hover:bg-emerald-500/10'}`}
                          >
                            {u.isActive ? <PowerOff size={15} /> : <Power size={15} />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════ DEPARTMAN SEKMESİ ══════════════════════ */}
      {activeTab === 'departments' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => { setDeptForm({ ad: '', entityId: entities[0]?.id || '' }); setDeptModal(true); }}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-all shadow-lg"
            >
              <Plus size={16} /> Yeni Departman
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {departments.map(d => (
              <div key={d.id} className="bg-white dark:bg-slate-900/60 shadow-sm border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-xl"><Building2 size={18} /></div>
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-white">{d.ad}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{d.factoryEntity?.ad || '—'}</p>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button onClick={() => { 
                      setDeptForm({ 
                        id: d.id, 
                        ad: d.ad, 
                        entityId: d.factoryEntity?.id || '',
                        sefId: d.sef?.id || '',
                        yoneticiId: d.yonetici?.id || ''
                      }); 
                      setDeptModal(true); 
                    }} className="p-1.5 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 rounded-lg transition-colors">
                      <Pencil size={15} />
                    </button>
                    <button onClick={() => confirmDeleteDept(d.id)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
                {(d.sef || d.yonetici) && (
                  <div className="mt-3 pt-3 border-t border-slate-800 space-y-1">
                    {d.sef && <p className="text-xs text-slate-500">Şef: <span className="text-slate-300">{d.sef.ad} {d.sef.soyad}</span></p>}
                    {d.yonetici && <p className="text-xs text-slate-500">Yönetici: <span className="text-slate-300">{d.yonetici.ad} {d.yonetici.soyad}</span></p>}
                  </div>
                )}
              </div>
            ))}
            {departments.length === 0 && !loading && (
              <div className="col-span-3 text-center py-12 text-slate-500">
                <Building2 size={40} className="mx-auto mb-3 opacity-30" />
                <p>Henüz departman tanımlanmamış.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════ TESİS SEKMESİ ══════════════════════ */}
      {activeTab === 'entities' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => { setEntityForm({ ad: '' }); setEntityModal(true); }}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-all shadow-lg"
            >
              <Plus size={16} /> Yeni Tesis
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {entities.map(e => (
              <div key={e.id} className="bg-white dark:bg-slate-900/60 shadow-sm border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-xl"><Factory size={18} /></div>
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-white">{e.ad}</p>
                      <p className="text-xs text-slate-500">Tesis ID: #{e.id}</p>
                    </div>
                  </div>
                  <button onClick={() => confirmDeleteEntity(e.id)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors self-start">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
            {entities.length === 0 && !loading && (
              <div className="col-span-3 text-center py-12 text-slate-500">
                <Factory size={40} className="mx-auto mb-3 opacity-30" />
                <p>Henüz tesis tanımlanmamış.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════ KULLANICI MODAL ══════════════════════ */}
      {userModal && (
        <Modal
          title={userModal === 'create' ? 'Yeni Personel Ekle' : `Personeli Düzenle — ${userModal.ad} ${userModal.soyad}`}
          onClose={() => setUserModal(null)}
        >
          <div className="space-y-4">
            {userModal === 'create' && (
              <FormInput
                label="Kullanıcı / Kurumsal Kod"
                placeholder="Örn: 20231065"
                value={userForm.kullaniciKodu}
                onChange={e => setUserForm(f => ({ ...f, kullaniciKodu: e.target.value }))}
                error={formErrors.kullaniciKodu}
              />
            )}
            <div className="grid grid-cols-2 gap-3">
              <FormInput label="Ad" placeholder="Ad" value={userForm.ad} onChange={e => setUserForm(f => ({ ...f, ad: e.target.value }))} error={formErrors.ad} />
              <FormInput label="Soyad" placeholder="Soyad" value={userForm.soyad} onChange={e => setUserForm(f => ({ ...f, soyad: e.target.value }))} error={formErrors.soyad} />
            </div>
            <FormInput label="E-Posta" type="email" placeholder="isim@sirket.com" value={userForm.email} onChange={e => setUserForm(f => ({ ...f, email: e.target.value }))} error={formErrors.email} />
            <FormSelect label="Rol" value={userForm.rol} onChange={e => setUserForm(f => ({ ...f, rol: e.target.value }))}>
              {ALL_ROLES.map(r => <option key={r} value={r}>{ROL_CONFIG[r]?.label || r}</option>)}
            </FormSelect>
            {userModal === 'create' && (
              <FormSelect
                label="Tesis"
                value={userForm.entityId || (entities[0]?.id ?? '')}
                onChange={e => setUserForm(f => ({ ...f, entityId: e.target.value }))}
                error={formErrors.entityId}
              >
                {entities.length === 0
                  ? <option value="">Yükleniyor...</option>
                  : entities.map(e => <option key={e.id} value={e.id}>{e.ad}</option>)
                }
              </FormSelect>
            )}
            <FormSelect label="Departman (Opsiyonel)" value={userForm.departmentId} onChange={e => setUserForm(f => ({ ...f, departmentId: e.target.value }))}>
              <option value="">— Departman Seçiniz —</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.ad}</option>)}
            </FormSelect>

            <div className="pt-2 flex gap-3">
              <button onClick={() => setUserModal(null)} className="flex-1 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 rounded-xl text-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">İptal</button>
              <button
                onClick={handleSaveUser}
                disabled={saving}
                className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {saving ? <><Loader2 size={16} className="animate-spin" /> Kaydediliyor...</> : 'Kaydet'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ══════════════════════ DEPARTMAN MODAL ══════════════════════ */}
      {deptModal && (
        <Modal title="Yeni Departman Ekle" onClose={() => setDeptModal(false)}>
          <div className="space-y-4">
            <FormInput label="Departman Adı" placeholder="Örn: Mekanik Bakım" value={deptForm.ad} onChange={e => setDeptForm(f => ({ ...f, ad: e.target.value }))} />
            <FormSelect label="Tesis" value={deptForm.entityId} onChange={e => setDeptForm(f => ({ ...f, entityId: e.target.value }))}>
              <option value="">— Tesis Seçiniz —</option>
              {entities.map(e => <option key={e.id} value={e.id}>{e.ad}</option>)}
            </FormSelect>
            <FormSelect label="Departman Şefi (Opsiyonel)" value={deptForm.sefId} onChange={e => setDeptForm(f => ({ ...f, sefId: e.target.value }))}>
              <option value="">— Şef Seçiniz —</option>
              {users.filter(u => u.rol === 'SEF').map(u => <option key={u.id} value={u.id}>{u.ad} {u.soyad}</option>)}
            </FormSelect>
            <FormSelect label="Departman Yöneticisi (Opsiyonel)" value={deptForm.yoneticiId} onChange={e => setDeptForm(f => ({ ...f, yoneticiId: e.target.value }))}>
              <option value="">— Yönetici Seçiniz —</option>
              {users.filter(u => u.rol === 'YONETICI' || u.rol === 'ADMIN').map(u => <option key={u.id} value={u.id}>{u.ad} {u.soyad}</option>)}
            </FormSelect>
            <div className="pt-2 flex gap-3">
              <button onClick={() => setDeptModal(false)} className="flex-1 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 rounded-xl text-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">İptal</button>
              <button onClick={handleSaveDept} disabled={deptSaving} className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                {deptSaving ? <><Loader2 size={16} className="animate-spin" /> Kaydediliyor...</> : 'Kaydet'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ══════════════════════ TESİS MODAL ══════════════════════ */}
      {entityModal && (
        <Modal title="Yeni Tesis Ekle" onClose={() => setEntityModal(false)}>
          <div className="space-y-4">
            <FormInput label="Tesis Adı" placeholder="Örn: Adient Bursa Fabrikası" value={entityForm.ad} onChange={e => setEntityForm(f => ({ ...f, ad: e.target.value }))} />
            <div className="pt-2 flex gap-3">
              <button onClick={() => setEntityModal(false)} className="flex-1 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 rounded-xl text-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">İptal</button>
              <button onClick={handleSaveEntity} disabled={entitySaving} className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                {entitySaving ? <><Loader2 size={16} className="animate-spin" /> Kaydediliyor...</> : 'Kaydet'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ══════════════════════ PERSONEL DETAY MODALI ══════════════════════ */}
      {userDetailModal && (
        <Modal title="Personel Detayı" onClose={() => setUserDetailModal(null)}>
          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-4 mb-4 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="w-12 h-12 rounded-full bg-indigo-100 dark:bg-indigo-900 border border-indigo-200 dark:border-indigo-700 flex items-center justify-center text-lg font-bold text-indigo-600 dark:text-indigo-400">
                {userDetailModal.ad?.[0]}{userDetailModal.soyad?.[0]}
              </div>
              <div>
                <h4 className="text-lg font-bold text-slate-900 dark:text-white">{userDetailModal.ad} {userDetailModal.soyad}</h4>
                <p className="text-slate-500 text-xs">{userDetailModal.email} | {userDetailModal.kullaniciKodu}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Rol</span>
                <span className="font-semibold text-slate-800 dark:text-white">{ROL_CONFIG[userDetailModal.rol]?.label || userDetailModal.rol}</span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Durum</span>
                <span className="font-semibold text-slate-800 dark:text-white">{userDetailModal.isActive ? 'Aktif' : 'Pasif'}</span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Tesis & Departman</span>
                <span className="font-semibold text-slate-800 dark:text-white block truncate" title={`${userDetailModal.factoryEntityAdi || '—'} / ${userDetailModal.departmentAdi || '—'}`}>
                  {userDetailModal.factoryEntityAdi || '—'} / {userDetailModal.departmentAdi || '—'}
                </span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Kayıt Tarihi</span>
                <span className="font-semibold text-slate-800 dark:text-white font-mono">{userDetailModal.olusturmaTarihi ? new Date(userDetailModal.olusturmaTarihi).toLocaleString('tr-TR') : 'Bilinmiyor'}</span>
              </div>
            </div>
            
            <div className="p-3 bg-indigo-50 dark:bg-indigo-500/10 rounded-xl border border-indigo-100 dark:border-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-xs">
              Bu personelin bakım geçmişi ve arıza talepleri (OneToMany ilişkileri) yakında bu ekranda detaylı olarak listelenecektir.
            </div>

            <div className="pt-2">
              <button onClick={() => setUserDetailModal(null)} className="w-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold py-2.5 rounded-xl transition-colors">
                Kapat
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ══════════════════════ SİLME ONAY MODALI ══════════════════════ */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-sm shadow-2xl">
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-rose-500/10 text-rose-500 rounded-full flex items-center justify-center mb-4">
                <AlertCircle size={32} />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Kaydı Sil</h3>
              <p className="text-slate-400 text-sm mb-6">
                Bu {deleteConfirm.type === 'dept' ? 'departmanı' : 'tesisi'} kalıcı olarak silmek istediğinize emin misiniz? Bu işlem geri alınamaz.
              </p>
              <div className="flex w-full gap-3">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 py-3 text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-xl font-semibold transition-colors"
                >
                  İptal
                </button>
                <button
                  onClick={executeDelete}
                  className="flex-1 py-3 text-white bg-rose-600 hover:bg-rose-500 rounded-xl font-semibold transition-colors"
                >
                  Evet, Sil
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Toast Bildirimi ── */}
      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
};

export default AdminPanelPage;

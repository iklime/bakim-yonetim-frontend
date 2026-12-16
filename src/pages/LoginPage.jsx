import React, { useState } from 'react';
import { ShieldCheck, ArrowRight, Loader2, KeyRound, UserCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const LoginPage = () => {
  const { login: authLogin } = useAuth();

  // Adım 1: Kullanıcı kodunu gir → Adım 2: Gelen OTP kodunu gir
  const [step, setStep] = useState(1);
  const [kullaniciKodu, setKullaniciKodu] = useState('');
  const [dogrulamaKodu, setDogrulamaKodu] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // ─── Adım 1: Kurumsal kod ile OTP isteği ────────────────────────────────────
  const handleSendCode = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch(
        `http://localhost:8080/api/auth/send-code?kullaniciKodu=${encodeURIComponent(kullaniciKodu)}`,
        { method: 'POST' }
      );

      if (!response.ok) {
        // GlobalExceptionHandler ApiResponse wrapper içinde { message: '...' } döner
        let msg = 'Kullanıcı kodu geçersiz veya sunucuya ulaşılamıyor.';
        try {
          const body = await response.json();
          if (body?.message) msg = body.message;
        } catch (_) {}
        throw new Error(msg);
      }

      // Başarılı — OTP kodu giriş adımına geç
      setStep(2);
    } catch (err) {
      // ⚠️ Hata durumunda sisteme GİRİŞ YAPILMAZ — sadece mesaj gösterilir
      setError(err.message || 'Bir hata oluştu. Lütfen tekrar deneyiniz.');
    } finally {
      setLoading(false);
    }
  };

  // ─── Adım 2: OTP kodu doğrulama ─────────────────────────────────────────────
  const handleVerifyCode = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch(
        `http://localhost:8080/api/auth/verify-code?kullaniciKodu=${encodeURIComponent(kullaniciKodu)}&kod=${encodeURIComponent(dogrulamaKodu)}`,
        { method: 'POST' }
      );

      if (!response.ok) {
        // GlobalExceptionHandler ApiResponse wrapper içinde { message: '...' } döner
        let msg = 'Hatalı veya süresi dolmuş doğrulama kodu.';
        try {
          const body = await response.json();
          if (body?.message) msg = body.message;
        } catch (_) {}
        throw new Error(msg);
      }

      const data = await response.json(); // { token, email, adSoyad, role }

      // ✅ Sadece gerçek backend cevabı ile giriş yapılıyor
      authLogin(data, data.token);
    } catch (err) {
      // ⚠️ Hata durumunda sisteme GİRİŞ YAPILMAZ — sadece mesaj gösterilir
      setError(err.message || 'Geçersiz doğrulama kodu. Lütfen tekrar deneyiniz.');
    } finally {
      setLoading(false);
    }
  };

  // ─── Tekrar kod iste (Adım 1'e dön) ────────────────────────────────────────
  const handleResendCode = () => {
    setStep(1);
    setDogrulamaKodu('');
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6 text-slate-800 dark:text-slate-100 font-sans">
      <div className="max-w-md w-full bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-8 rounded-3xl shadow-[0_0_40px_rgba(59,130,246,0.1)] backdrop-blur-xl">

        {/* ── Başlık ── */}
        <div className="text-center mb-8">
          <div className="inline-flex p-3 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-2xl mb-4 shadow-inner">
            <ShieldCheck size={32} />
          </div>
          <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-violet-600 dark:from-indigo-400 dark:to-violet-400">
            Bakım Yönetim Sistemi
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Endüstriyel Kestirimci Bakım Platformu</p>
        </div>

        {/* ── Adım Göstergesi ── */}
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold transition-all ${
            step === 1 ? 'bg-indigo-600 text-white' : 'bg-emerald-600 text-white'
          }`}>
            {step === 1 ? '1' : '✓'}
          </div>
          <div className={`h-0.5 w-12 transition-all ${step === 2 ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-700'}`} />
          <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold transition-all ${
            step === 2 ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
          }`}>
            2
          </div>
        </div>

        {/* ── Hata Mesajı ── */}
        {error && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl text-center">
            {error}
          </div>
        )}

        {/* ── ADIM 1: Kurumsal Kod Girişi ── */}
        {step === 1 && (
          <form onSubmit={handleSendCode} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                Kullanıcı / Kurumsal Kod
              </label>
              <div className="relative">
                <UserCircle2 className="absolute left-3 top-3.5 text-slate-400 dark:text-slate-500" size={18} />
                <input
                  type="text"
                  required
                  value={kullaniciKodu}
                  onChange={(e) => setKullaniciKodu(e.target.value)}
                  placeholder="Örn: 20231065"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 pl-10 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition-colors text-sm"
                />
              </div>
              <p className="text-xs text-slate-500 mt-2">
                Sisteme kayıtlı kurumsal kodunuzu giriniz. Doğrulama kodu e-posta adresinize gönderilecektir.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-3 rounded-xl transition-all shadow-lg shadow-indigo-600/20 flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              {loading
                ? <Loader2 className="animate-spin" size={20} />
                : <><span>Doğrulama Kodu Gönder</span><ArrowRight size={18} /></>
              }
            </button>
          </form>
        )}

        {/* ── ADIM 2: OTP Kodu Doğrulama ── */}
        {step === 2 && (
          <form onSubmit={handleVerifyCode} className="space-y-4">
            <div className="p-3 bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 rounded-xl text-center mb-2">
              <p className="text-xs text-indigo-700 dark:text-indigo-300">
                <span className="font-semibold">{kullaniciKodu}</span> koduna bağlı e-posta adresine 6 haneli doğrulama kodu gönderildi.
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                Doğrulama Kodu
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-3.5 text-slate-400 dark:text-slate-500" size={18} />
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={dogrulamaKodu}
                  onChange={(e) => setDogrulamaKodu(e.target.value)}
                  placeholder="123456"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 pl-10 text-center tracking-widest text-lg text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-3 rounded-xl transition-all shadow-lg shadow-emerald-600/20 flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              {loading
                ? <Loader2 className="animate-spin" size={20} />
                : <><span>Kodu Onayla ve Giriş Yap</span><ArrowRight size={18} /></>
              }
            </button>

            <button
              type="button"
              onClick={handleResendCode}
              className="w-full text-slate-500 hover:text-slate-800 dark:hover:text-slate-300 text-sm py-2 transition-colors"
            >
              ← Farklı bir kod ile giriş yap
            </button>
          </form>
        )}

      </div>
    </div>
  );
};

export default LoginPage;
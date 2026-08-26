import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Mail,
  Lock,
  ArrowRight,
  Upload,
  Image as ImageIcon,
  CheckCircle2,
  RefreshCw,
  ArrowLeft,
  MailCheck,
  KeyRound,
  Loader2,
  Eye,
  EyeOff,
  Sparkles,
  LogIn,
  UserPlus,
  Ticket
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { compressImageToBase64, isCustomAvatarImage } from '../utils/imageUtils';
import { UserAvatar, CINEMATIC_AVATARS } from './UserAvatar';

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    authModalMode,
    openAuthModal,
    closeAuthModal,
    login,
    register,
    resetPassword,
    resendVerificationEmail,
    checkVerificationStatus,
    pendingEmail
  } = useAuth();

  const { showToast } = useApp();

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedAvatar, setSelectedAvatar] = useState('av-director');
  const [isLoading, setIsLoading] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resetEmail, setResetEmail] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Body scroll lock — wachnien modal açıkken arka plan hiç scroll olamaz
  useEffect(() => {
    if (isAuthModalOpen) {
      document.body.style.overflow = 'hidden';
      document.body.style.touchAction = 'none';
    }
    return () => {
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
    };
  }, [isAuthModalOpen]);

  if (!isAuthModalOpen) return null;

  const isLogin = authModalMode === 'login';
  const isRegister = authModalMode === 'register';
  const isReset = authModalMode === 'reset_password';
  const isVerify = authModalMode === 'verify_email';

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsLoading(true);
      const base64 = await compressImageToBase64(file, 160, 0.85);
      setSelectedAvatar(base64);
      showToast('Profil fotoğrafı seçildi! 📸', 'success');
    } catch (err: any) {
      setErrorMsg(err.message || 'Fotoğraf yüklenemedi.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsLoading(true);
    try {
      const res = await login(email, password);
      if (res.success) {
        showToast('Giriş başarılı! Hoş geldiniz 👋', 'success');
        closeAuthModal();
      } else {
        setErrorMsg(res.message || 'Giriş yapılamadı.');
      }
    } catch {
      setErrorMsg('Bir hata oluştu, lütfen tekrar deneyin.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsLoading(true);
    try {
      const res = await register(email, name, password, selectedAvatar);
      if (res.success) {
        showToast('Doğrulama bağlantısı e-postanıza gönderildi! 📩', 'success');
      } else {
        setErrorMsg(res.message || 'Kayıt yapılamadı.');
      }
    } catch {
      setErrorMsg('Bir hata oluştu, lütfen tekrar deneyin.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCheckVerification = async () => {
    setIsChecking(true);
    setErrorMsg(null);
    try {
      const res = await checkVerificationStatus();
      if (res.verified) {
        showToast(res.message || 'E-posta doğrulandı! 🎉', 'success');
        closeAuthModal();
      } else {
        setErrorMsg(res.message || 'E-posta henüz doğrulanmamış. Lütfen gelen kutunuzdaki linke tıklayın.');
      }
    } finally {
      setIsChecking(false);
    }
  };

  const handleResendEmail = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await resendVerificationEmail();
      if (res.success) {
        showToast(res.message || 'Yeni doğrulama bağlantısı gönderildi!', 'success');
      } else {
        setErrorMsg(res.message || 'Bağlantı gönderilemedi.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsResetting(true);
    try {
      const res = await resetPassword(resetEmail);
      if (res.success) {
        showToast(res.message || 'Şifre sıfırlama bağlantısı gönderildi! 📩', 'success');
        setResetEmail('');
        setResetSuccess(true);
        // Auto-dismiss success banner after 4 seconds
        setTimeout(() => setResetSuccess(false), 4000);
      } else {
        setErrorMsg(res.message || 'Şifre sıfırlama gönderilemedi.');
      }
    } catch {
      setErrorMsg('Bir hata oluştu, lütfen tekrar deneyin.');
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-in fade-in duration-200 overflow-hidden">
      {/* Film-kadro süslemeli arka plan */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Film perforasyonlar (sadece estetik) */}
        <div className="absolute inset-0 opacity-[0.04]">
          <div className="absolute top-8 left-8 w-[calc(100%-16px)] h-[24px] bg-black rounded-[2px]" />
          <div className="absolute bottom-8 left-8 w-[calc(100%-16px)] h-[24px] bg-black rounded-[2px]" />
        </div>
        {/* gradient glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-gradient-to-br from-red-600/10 via-transparent to-amber-600/10 blur-[120px]" />
      </div>

      {/* Kadro çerçevesi etüt */}
      <div className="relative w-full max-w-lg bg-[#0a0c14]/95 backdrop-blur-xl rounded-3xl border border-white/10 shadow-2xl shadow-red-950/20 overflow-hidden max-h-[95vh] flex flex-col">
        {/* Üst sahne başlığı (film kartı gibi) */}
        <div className="relative h-1 bg-gradient-to-r from-red-600 via-amber-500 to-orange-600 flex-shrink-0" />

        <div className="flex-1 p-6 sm:p-8 space-y-6 overflow-y-auto">

          {/* ─── SAĞ TYİK / KAPANMA BUTONU ─── */}
          <button
            onClick={closeAuthModal}
            className="absolute top-4 right-4 p-2 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {/* ─── KONUBA GÖRE HEADER ─── */}
          {!isVerify && (
            <div className="space-y-3 text-center">
              {/* Mo-vi ikonu */}
              <div className="flex justify-center -mt-1">
                <div className="relative">
                  {/* animasyonlu ring */}
                  <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-red-600/30 to-amber-600/30 animate-pulse" />
                  <div className="relative w-14 h-14 rounded-2xl bg-[#0e1018] border border-white/10 flex items-center justify-center shadow-lg">
                    {isLogin && <LogIn className="w-6 h-6 text-red-400" />}
                    {isRegister && <UserPlus className="w-6 h-6 text-amber-400" />}
                    {isReset && <KeyRound className="w-6 h-6 text-blue-400" />}
                  </div>
                </div>
              </div>

              <h2 className="text-xl sm:text-2xl font-black font-display text-white tracking-tight">
                {isLogin && 'Hoş Geldiniz'}
                {isRegister && 'Yeni Hesap Açın'}
                {isReset && 'Şifrenizi Sıfırlayın'}
              </h2>
              <p className="text-xs text-gray-400 max-w-xs mx-auto leading-relaxed">
                {isLogin && 'E-posta ve şifrenizle giriş yapın.'}
                {isRegister && 'E-postanızla hesap oluşturun ve doğrulayın.'}
                {isReset && 'Şifre sıfırlama bağlantısı almak için e-postanızı girin.'}
              </p>
            </div>
          )}

          {isVerify && (
            <div className="space-y-3 text-center pt-2">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto shadow-lg animate-pulse">
                <MailCheck className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-black text-white">Doğrulama Bağlantısı Gönderildi!</h2>
              <p className="text-xs text-gray-300 mt-1 max-w-xs mx-auto">
                <span className="text-emerald-400 font-bold">{pendingEmail || email}</span> adresinize resmi bağlantı iletildi.
              </p>
            </div>
          )}

          {/* ─── HATA MESAJI ─── */}
          {errorMsg && (
            <div className="flex items-center justify-center gap-2 p-3 rounded-2xl bg-red-950/50 border border-red-500/50 text-red-300 text-xs font-medium animate-in slide-in-from-top-2 duration-200">
              <Ticket className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* ─── GİRİŞ YAPAN KULLANICI ─── */}
          {isLogin && !isVerify && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">

              {/* E-posta */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-gray-400" />
                  E-posta Adresi
                </label>
                <div className="relative group">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-red-400 transition-colors" />
                  <input
                    type="email"
                    placeholder="ornek@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoCapitalize="none"
                    className="w-full pl-9 pr-3 py-3 rounded-xl bg-black/50 border border-white/10 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500/40 transition-all"
                  />
                  {/* glow efekti */}
                  <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-red-600/0 to-red-600/0 group-focus-within:from-red-600/5 group-focus-within:to-red-600/0 transition-all pointer-events-none" />
                </div>
              </div>

              {/* Şifre */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-gray-400" />
                  Şifre
                </label>
                <div className="relative group">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-red-400 transition-colors" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full pl-9 pr-10 py-3 rounded-xl bg-black/50 border border-white/10 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500/40 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-white cursor-pointer transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-red-600/0 to-red-600/0 group-focus-within:from-red-600/5 group-focus-within:to-red-600/0 transition-all pointer-events-none" />
                </div>
              </div>

              {/* Giriş Butonu */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 disabled:from-gray-600 disabled:to-gray-500 text-white font-extrabold text-sm shadow-lg shadow-red-950/50 flex items-center justify-center gap-2 cursor-pointer transition-all hover:scale-[1.01] active:scale-98 disabled:cursor-not-allowed disabled:shadow-none"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Giriş Yapılıyor...</span>
                  </>
                ) : (
                  <>
                    <span>Giriş Yap</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {/* Alt bağlantılar */}
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => { setErrorMsg(null); openAuthModal('reset_password'); }}
                  className="text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1.5 cursor-pointer transition-colors group"
                >
                  <KeyRound className="w-3.5 h-3.5 group-hover:rotate-[-30deg] transition-transform" />
                  <span>Şifremi Sıfırla</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setErrorMsg(null); openAuthModal('register'); }}
                  className="text-gray-400 hover:text-white font-semibold flex items-center gap-1.5 cursor-pointer transition-colors group"
                >
                  <UserPlus className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
                  <span>Kayıt Ol</span>
                </button>
              </div>
            </form>
          )}

          {/* ─── KAYIT OL ─── */}
          {isRegister && !isVerify && (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">

              {/* Avatar */}
              <div className="space-y-2 p-4 rounded-2xl bg-black/40 border border-white/10">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-gray-300 uppercase tracking-wider flex items-center gap-1.5">
                    <span className="text-gray-400">Profil Avatarı</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-gray-400">Seçili:</span>
                    <UserAvatar avatar={selectedAvatar} size="xs" className="ring-1 ring-amber-500" />
                  </div>
                </div>

                {/* 12 Avatar Grid */}
                <div className="grid grid-cols-6 gap-2">
                  {CINEMATIC_AVATARS.map((av) => (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setSelectedAvatar(av.id)}
                      className={`aspect-square rounded-2xl flex items-center justify-center transition-all cursor-pointer p-1 ${
                        selectedAvatar === av.id
                          ? 'ring-2 ring-red-500 scale-105 shadow-lg shadow-red-950/50'
                          : 'hover:opacity-80 opacity-60 hover:scale-105'
                      }`}
                      title={av.name}
                    >
                      <UserAvatar avatar={av.id} size="md" />
                    </button>
                  ))}
                </div>

                {/* Fotoğraf Yükle */}
                <div className="pt-1">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className={`w-full py-2.5 px-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-medium transition-all cursor-pointer ${
                      isCustomAvatarImage(selectedAvatar)
                        ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-300'
                        : 'bg-white/5 hover:bg-white/10 border-white/20 text-gray-300 hover:text-white'
                    }`}
                  >
                    {isCustomAvatarImage(selectedAvatar) ? (
                      <>
                        <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Kendi Fotoğrafın Seçildi (Değiştir)</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-3.5 h-3.5 text-amber-400" />
                        <span>Cihazından Fotoğraf Yükle</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Görünen Ad */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
                  <span className="text-gray-400">Görünen Adınız</span>
                </label>
                <div className="relative group">
                  <input
                    type="text"
                    placeholder="Örn: Ahmet Yılmaz"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full px-3.5 py-3 rounded-xl bg-black/50 border border-white/10 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/40 transition-all"
                  />
                  <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-amber-600/0 to-amber-600/0 group-focus-within:from-amber-600/5 group-focus-within:to-amber-600/0 transition-all pointer-events-none" />
                </div>
              </div>

              {/* E-posta */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-gray-400" />
                  Gerçek E-posta Adresiniz
                </label>
                <div className="relative group">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-amber-400 transition-colors" />
                  <input
                    type="email"
                    placeholder="ornek@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoCapitalize="none"
                    className="w-full pl-9 pr-3 py-3 rounded-xl bg-black/50 border border-white/10 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/40 transition-all"
                  />
                  <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-amber-600/0 to-amber-600/0 group-focus-within:from-amber-600/5 group-focus-within:to-amber-600/0 transition-all pointer-events-none" />
                </div>
              </div>

              {/* Şifre */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-gray-400" />
                  Şifre (En az 6 karakter)
                </label>
                <div className="relative group">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-amber-400 transition-colors" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    className="w-full pl-9 pr-10 py-3 rounded-xl bg-black/50 border border-white/10 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/40 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-white cursor-pointer transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-amber-600/0 to-amber-600/0 group-focus-within:from-amber-600/5 group-focus-within:to-amber-600/0 transition-all pointer-events-none" />
                </div>
              </div>

              {/* Kayıt Butonu */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 disabled:from-gray-600 disabled:to-gray-500 text-white font-extrabold text-sm shadow-lg shadow-amber-950/50 flex items-center justify-center gap-2 cursor-pointer transition-all hover:scale-[1.01] active:scale-98 disabled:cursor-not-allowed disabled:shadow-none"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Hesap Oluşturuluyor...</span>
                  </>
                ) : (
                  <>
                    <span>Kayıt Ol ve Doğrula</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {/* Alt bağlantı */}
              <div className="flex items-center justify-center text-xs">
                <button
                  type="button"
                  onClick={() => { setErrorMsg(null); openAuthModal('login'); }}
                  className="text-gray-400 hover:text-white font-semibold flex items-center gap-1.5 cursor-pointer transition-colors group"
                >
                  <LogIn className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
                  <span>Zaten hesabın var? Giriş Yap</span>
                </button>
              </div>
            </form>
          )}

          {/* ─── ŞİFRESİ FİRLA ─── */}
          {isReset && (
            <form onSubmit={handleResetPasswordSubmit} className="space-y-4">

              {/* Başarı Bannerı */}
              {resetSuccess && (
                <div className="flex items-center gap-3 p-3 rounded-2xl bg-emerald-950/60 border border-emerald-500/50 text-emerald-300 text-sm font-medium animate-in slide-in-from-top-2 duration-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 animate-pulse" />
                  <span>Şifre sıfırlama bağlantısı e-postanıza gönderildi! 📩</span>
                </div>
              )}

              {/* Bilgilendirme */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-950/30 to-blue-900/10 border border-blue-500/20 space-y-2 text-xs text-gray-300 leading-relaxed">
                <div className="flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
                  <span>
                    E-posta adresinizi girerek şifre sıfırlama bağlantısı talep edin.
                    <br />
                    <span className="text-blue-300">Gönderilen bağlantıya tıklayarak yeni şifrenizi belirleyebilirsiniz.</span>
                  </span>
                </div>
              </div>

              {/* E-posta */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-gray-400" />
                  E-posta Adresi
                </label>
                <div className="relative group">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-blue-400 transition-colors" />
                  <input
                    type="email"
                    placeholder="ornek@gmail.com"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    required
                    autoCapitalize="none"
                    className="w-full pl-9 pr-3 py-3 rounded-xl bg-black/50 border border-white/10 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/40 transition-all"
                  />
                  <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-600/0 to-blue-600/0 group-focus-within:from-blue-600/5 group-focus-within:to-blue-600/0 transition-all pointer-events-none" />
                </div>
              </div>

              {/* Sıfırla Butonu */}
              <button
                type="submit"
                disabled={isResetting}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 disabled:from-gray-600 disabled:to-gray-500 text-white font-extrabold text-sm shadow-lg shadow-blue-950/50 flex items-center justify-center gap-2 cursor-pointer transition-all hover:scale-[1.01] active:scale-98 disabled:cursor-not-allowed disabled:shadow-none"
              >
                {isResetting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Gönderiliyor...</span>
                  </>
                ) : (
                  <>
                    <KeyRound className="w-4 h-4" />
                    <span>Şifre Sıfırlama Bağlantısı Gönder</span>
                  </>
                )}
              </button>

              {/* Geri */}
              <div className="flex items-center justify-center text-xs">
                <button
                  type="button"
                  onClick={() => { setErrorMsg(null); openAuthModal('login'); }}
                  className="text-gray-400 hover:text-white font-semibold flex items-center gap-1.5 cursor-pointer transition-colors group"
                >
                  <ArrowLeft className="w-3.5 h-3.5 group-hover:translate-x-[-2px] transition-transform" />
                  <span>Geri — Giriş Ekranına Dön</span>
                </button>
              </div>
            </form>
          )}

          {/* ─── DOĞRULAMA EKRANI ─── */}
          {isVerify && (
            <div className="space-y-4 pt-1">
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2 text-xs text-gray-300 leading-relaxed">
                <p>
                  <strong>1.</strong> E-posta uygulamanızı veya gelen kutunuzu açın.
                </p>
                <p>
                  <strong>2.</strong> Gelen e-postadaki{" "}
                  <span className="text-emerald-400 font-semibold">"Verify your email"</span> bağlantısına tıklayın.
                  (Görünmüyorsa <em>Spam/Gereksiz</em> klasörünü kontrol edin.)
                </p>
                <p>
                  <strong>3.</strong> Bağlantıya tıkladıktan sonra aşağıdaki butonu kullanın.
                </p>
              </div>

              <button
                type="button"
                onClick={handleCheckVerification}
                disabled={isChecking}
                className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-600 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-all hover:scale-[1.01] active:scale-98 disabled:cursor-not-allowed disabled:shadow-none"
              >
                {isChecking ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Kontrol Ediliyor...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Doğrulamayı Kontrol Et & Giriş Yap</span>
                  </>
                )}
              </button>

              {/* Alt işlemler */}
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="text-gray-400 hover:text-white flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Giriş Ekranına Dön</span>
                </button>
                <button
                  type="button"
                  onClick={handleResendEmail}
                  disabled={isLoading}
                  className="text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1.5 cursor-pointer transition-colors disabled:text-gray-500 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>Gönderiliyor...</span>
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Tekrar Bağlantı Gönder</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  LogOut,
  Check,
  Edit2,
  Upload,
  Image as ImageIcon,
  ArrowRight
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { compressImageToBase64, isCustomAvatarImage } from '../utils/imageUtils';
import { UserAvatar, CINEMATIC_AVATARS } from './UserAvatar';

export const ProfileModal: React.FC = () => {
  const {
    currentUser,
    isAdmin,
    isProfileModalOpen,
    closeProfileModal,
    logout,
    updateProfile
  } = useAuth();

  const { showToast, watchlist, watchHistory, setActiveTab } = useApp();

  const [editName, setEditName] = useState(currentUser?.name || '');
  const [selectedAvatar, setSelectedAvatar] = useState(currentUser?.avatar || 'av-director');
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Absolute background lock when modal is open
  useEffect(() => {
    if (isProfileModalOpen) {
      document.body.style.overflow = 'hidden';
      document.body.style.touchAction = 'none';
    }
    return () => {
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
    };
  }, [isProfileModalOpen]);

  if (!isProfileModalOpen || !currentUser) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const base64 = await compressImageToBase64(file, 160, 0.85);
      setSelectedAvatar(base64);
      showToast('Profil fotoğrafı seçildi! 📸', 'success');
    } catch (err: any) {
      showToast(err.message || 'Fotoğraf yüklenemedi.', 'error');
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateProfile(editName, selectedAvatar);
      setIsEditing(false);
      showToast('Profilin başarıyla güncellendi! ✨', 'success');
    } catch {
      showToast('Profil güncellenirken bir hata oluştu.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    showToast('Çıkış yapıldı. Tekrar görüşmek üzere!', 'info');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 animate-in fade-in duration-150 overscroll-contain"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeProfileModal();
      }}
      onTouchMove={(e) => {
        if (e.target === e.currentTarget) e.preventDefault();
      }}
    >
      <div
        className="relative w-full max-w-md bg-[#0c0e17] rounded-3xl border border-white/15 shadow-2xl p-5 sm:p-7 space-y-4 my-auto max-h-[90vh] overflow-y-auto overscroll-contain touch-pan-y"
        onClick={(e) => e.stopPropagation()}
      >
          
          {/* Close Button */}
          <button
            onClick={closeProfileModal}
            className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Profile Card Header */}
          <div className="flex flex-col items-center text-center space-y-2.5 pt-1">
            <div className="relative">
              <div className="w-18 h-18 sm:w-22 sm:h-22 rounded-full bg-gradient-to-tr from-red-600/30 via-white/10 to-amber-500/30 border-2 border-white/20 flex items-center justify-center shadow-xl overflow-hidden">
                <UserAvatar avatar={isEditing ? selectedAvatar : currentUser.avatar} size="2xl" />
              </div>
            </div>

            <div className="space-y-0.5 w-full">
              {isEditing ? (
                <div className="flex items-center justify-center gap-2 pt-1 max-w-xs mx-auto">
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="Görünen Adınız"
                    className="w-full px-3.5 py-1.5 rounded-full bg-black/60 border border-white/20 text-sm text-white font-bold text-center focus:outline-none focus:border-red-500"
                  />
                  <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="p-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer transition-all flex-shrink-0"
                    title="Kaydet"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-1.5">
                  <h3 className="text-lg sm:text-xl font-black text-white">
                    {currentUser.name}
                  </h3>
                  <button
                    onClick={() => {
                      setEditName(currentUser.name);
                      setSelectedAvatar(currentUser.avatar);
                      setIsEditing(true);
                    }}
                    className="p-1.5 text-gray-400 hover:text-white rounded-full hover:bg-white/10 cursor-pointer transition-colors"
                    title="Profili Düzenle"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              {currentUser.email && (
                <p className="text-xs text-gray-400 font-mono">
                  {currentUser.email}
                </p>
              )}
            </div>
          </div>

          {/* Avatar Changer (Visible when editing) */}
          {isEditing && (
            <div className="space-y-2 p-3.5 rounded-2xl bg-black/40 border border-white/10 animate-in fade-in duration-150">
              <label className="text-[10px] font-bold text-gray-300 uppercase tracking-wider block text-center">
                Avatarınızı veya Fotoğrafınızı Değiştirin
              </label>
              <div className="grid grid-cols-6 gap-2">
                {CINEMATIC_AVATARS.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setSelectedAvatar(av.id)}
                    className={`aspect-square rounded-2xl flex items-center justify-center cursor-pointer transition-all p-1 ${
                      selectedAvatar === av.id
                        ? 'ring-2 ring-red-500 scale-105 shadow-lg shadow-red-950/50'
                        : 'hover:opacity-80 opacity-60'
                    }`}
                    title={av.name}
                  >
                    <UserAvatar avatar={av.id} size="md" />
                  </button>
                ))}
              </div>

              {/* Custom Photo Upload */}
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
                  className={`w-full py-2 px-3 rounded-xl border border-dashed flex items-center justify-center gap-2 text-xs font-medium transition-all cursor-pointer ${
                    isCustomAvatarImage(selectedAvatar)
                      ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-300'
                      : 'bg-white/5 hover:bg-white/10 border-white/20 text-gray-300'
                  }`}
                >
                  {isCustomAvatarImage(selectedAvatar) ? (
                    <>
                      <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Kendi Fotoğrafınız Seçili (Değiştir)</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5 text-amber-400" />
                      <span>Cihazınızdan Fotoğraf Yükleyin</span>
                    </>
                  )}
                </button>
              </div>

              <div className="pt-1 flex gap-2">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={isSaving}
                  className="flex-1 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer shadow"
                >
                  {isSaving ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-gray-300 text-xs font-semibold cursor-pointer"
                >
                  İptal
                </button>
              </div>
            </div>
          )}

          {/* User Stats Grid (For Regular Users Only, Hidden for Admin) */}
          {!isAdmin && (
            <div className="grid grid-cols-2 gap-2.5 text-center">
              <div className="p-3 rounded-2xl bg-white/5 border border-white/5 space-y-0.5">
                <span className="text-xs text-gray-400 block">İzleme Listeniz</span>
                <span className="text-lg sm:text-xl font-black text-white">{watchlist.length}</span>
              </div>
              <div className="p-3 rounded-2xl bg-white/5 border border-white/5 space-y-0.5">
                <span className="text-xs text-gray-400 block">İzlenen Yapımlar</span>
                <span className="text-lg sm:text-xl font-black text-white">{watchHistory.length}</span>
              </div>
            </div>
          )}

          {/* İstek Sayfası Butonu — sadece mobil/tablet'te göster (PC'de Navbar'da zaten var) */}
          <button
            type="button"
            onClick={() => {
              closeProfileModal();
              setActiveTab('requests');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="md:hidden w-full p-3 rounded-2xl bg-gradient-to-r from-red-950/40 to-amber-950/20 hover:from-red-900/50 hover:to-amber-900/30 border border-red-500/30 hover:border-red-500/50 transition-all cursor-pointer group flex items-center justify-between shadow-lg active:scale-[0.98]"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-red-600/20 text-red-400 border border-red-500/30 flex items-center justify-center group-hover:scale-110 transition-transform flex-shrink-0">
                <span className="text-base">🎯</span>
              </div>
              <div className="text-left min-w-0">
                <span className="text-xs font-bold text-white group-hover:text-red-300 transition-colors block">
                  İstek Sayfası
                </span>
                <span className="text-[10px] text-gray-400 block">Topluluk istek havuzuna göz at</span>
              </div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-gray-500 group-hover:text-red-300 transition-colors flex-shrink-0" />
          </button>

          {/* Logout Action */}
          <div className="pt-2 border-t border-white/10">
            <button
              onClick={handleLogout}
              className="w-full py-2.5 rounded-full bg-white/5 hover:bg-red-950/50 text-gray-300 hover:text-red-400 border border-white/10 hover:border-red-500/40 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Hesaptan Çıkış Yap</span>
            </button>
          </div>

        </div>
      </div>
  );
};

import React from 'react';
import { PartyPopper, X, Sparkles, Bell } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/**
 * Kişiye özel (target_uid dolu) yeni bir bildirim geldiğinde sağ üst köşede
 * 3-4 saniye görünen şık toast. AuthContext içindeki personalNotificationToast
 * state'ini okur. Otomatik kaybolma AuthContext useEffect'inde zamanlanmıştır.
 */
export const PersonalNotificationToast: React.FC = () => {
  const { personalNotificationToast, dismissPersonalNotificationToast } = useAuth();

  if (!personalNotificationToast) return null;

  const isRequestDone = (personalNotificationToast.tag || '').toLowerCase().includes('istek tamamlandı');

  return (
    <div
      className="fixed top-16 sm:top-20 right-4 z-[60] max-w-sm w-[calc(100vw-32px)] pointer-events-auto"
      role="status"
      aria-live="polite"
    >
      <div
        className={`relative p-3.5 pr-9 rounded-2xl glass-panel border shadow-2xl animate-in slide-in-from-top-4 fade-in duration-300 ${
          isRequestDone
            ? 'border-emerald-400/50 bg-gradient-to-br from-emerald-950/90 via-emerald-900/60 to-[#0e1018] shadow-emerald-950/50'
            : 'border-amber-400/40 bg-gradient-to-br from-amber-950/80 via-[#0e1018] to-[#0e1018] shadow-amber-950/40'
        }`}
      >
        {/* Parlayan kenarlık dekorasyonu */}
        <div
          className={`absolute inset-0 rounded-2xl pointer-events-none ${
            isRequestDone
              ? 'ring-1 ring-emerald-400/30'
              : 'ring-1 ring-amber-400/25'
          }`}
        />
        <div className="flex items-start gap-3 relative">
          <div
            className={`flex-shrink-0 w-9 h-9 rounded-xl border flex items-center justify-center ${
              isRequestDone
                ? 'bg-emerald-500/25 text-emerald-300 border-emerald-400/40 shadow-lg shadow-emerald-950/40'
                : 'bg-amber-500/25 text-amber-300 border-amber-400/40'
            }`}
          >
            {isRequestDone ? <PartyPopper className="w-5 h-5" /> : <Bell className="w-5 h-5" />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <Sparkles
                className={`w-3 h-3 flex-shrink-0 ${
                  isRequestDone ? 'text-emerald-300' : 'text-amber-300'
                }`}
              />
              <span
                className={`text-[10px] font-bold uppercase tracking-wider ${
                  isRequestDone ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {isRequestDone ? 'İsteğin Yüklendi' : 'Yeni Bildirim'}
              </span>
            </div>
            <h4 className="text-sm font-bold text-white mt-0.5 truncate">
              {personalNotificationToast.title}
            </h4>
            <p className="text-[11px] text-gray-200 leading-relaxed mt-0.5 line-clamp-2">
              {personalNotificationToast.message}
            </p>
          </div>
        </div>
        <button
          onClick={dismissPersonalNotificationToast}
          className="absolute top-2.5 right-2.5 text-gray-400 hover:text-white p-1 rounded-md hover:bg-white/10 transition-colors"
          aria-label="Bildirimi kapat"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

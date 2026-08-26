import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Plus, Send, Film, Tv, Check, Sparkles, AlertCircle } from 'lucide-react';
import confetti from 'canvas-confetti';
import { searchTMDB, getImageUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface RequestFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialQuery?: string;
}

interface TMDBSearchResult {
  id: number;
  title: string;
  poster_path: string | null;
  year: string;
  media_type: 'movie' | 'tv';
}

/**
 * Yeni İstek Formu — TMDB canlı arama + seçim + opsiyonel not.
 * Giriş yapılmamışsa AuthModal'a yönlendirir.
 * Aynı tmdb_id zaten varsa mevcut isteğe oy ekler (AuthContext.createRequest hallediyor).
 */
export const RequestFormModal: React.FC<RequestFormModalProps> = ({
  isOpen,
  onClose,
  initialQuery = ''
}) => {
  const { currentUser, openAuthModal, createRequest } = useAuth();

  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<TMDBSearchResult[]>([]);
  const [selected, setSelected] = useState<TMDBSearchResult | null>(null);
  const [note, setNote] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mode, setMode] = useState<'tmdb' | 'manual'>('tmdb');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Modal açıkken body scroll kilidi
  useEffect(() => {
    if (isOpen) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [isOpen]);

  // Açılışta initialQuery'i set et
  useEffect(() => {
    if (isOpen) {
      setQuery(initialQuery);
      setSelected(null);
      setNote('');
      setResults([]);
      setError(null);
      setSuccess(false);
      setMode(initialQuery ? 'manual' : 'tmdb');
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen, initialQuery]);

  // TMDB canlı arama (debounce)
  useEffect(() => {
    if (mode !== 'tmdb' || !query.trim() || selected) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await searchTMDB(query);
        setResults(
          res.slice(0, 8).map((r: any) => ({
            id: r.id || r.tmdb_id,
            title: r.title || r.name || '',
            poster_path: r.poster_path || null,
            year: r.year || r.release_date?.slice(0, 4) || r.first_air_date?.slice(0, 4) || '',
            media_type: r.media_type === 'tv' ? 'tv' : 'movie'
          }))
        );
      } catch {
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 320);
    return () => clearTimeout(timer);
  }, [query, mode, selected]);

  if (!isOpen) return null;

  const handleSelect = (item: TMDBSearchResult) => {
    setSelected(item);
    setQuery(item.title);
    setResults([]);
  };

  const handleClearSelected = () => {
    setSelected(null);
    setQuery('');
  };

  const handleSubmit = async () => {
    if (!currentUser) {
      openAuthModal('login');
      return;
    }

    setError(null);

    if (mode === 'tmdb' && !selected) {
      setError('Lütfen arama sonuçlarından bir yapım seçin.');
      return;
    }
    if (mode === 'manual' && !query.trim()) {
      setError('Lütfen bir başlık girin.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createRequest({
        tmdb_id: mode === 'tmdb' && selected ? selected.id : null,
        title: mode === 'tmdb' && selected ? selected.title : query.trim(),
        poster_path: mode === 'tmdb' && selected ? selected.poster_path : null,
        year: mode === 'tmdb' && selected ? selected.year : '',
        media_type: mode === 'tmdb' && selected ? selected.media_type : 'movie',
        note: note.trim() || undefined
      });

      if (res.success) {
        setSuccess(true);
        try {
          confetti({ particleCount: 80, spread: 75, origin: { y: 0.6 } });
        } catch {}
        setTimeout(() => {
          onClose();
        }, 1500);
      } else if (res.existingRequestId) {
        // Aynı içerik zaten istenmiş — kullanıcıyı bilgilendir
        setError(res.message || 'Bu içerik zaten isteniyor.');
        setTimeout(() => onClose(), 2200);
      } else {
        setError(res.message || 'İstek gönderilemedi.');
      }
    } catch {
      setError('Beklenmeyen bir hata oluştu.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget && !success) onClose();
      }}
    >
      <div
        className="w-full sm:max-w-lg bg-[#0d0f17] border border-white/15 shadow-2xl flex flex-col
          h-[100dvh] sm:h-auto sm:max-h-[88vh]
          rounded-t-3xl sm:rounded-3xl
          overflow-hidden
          animate-in slide-in-from-bottom-4 sm:zoom-in-95 sm:slide-in-from-bottom-0 duration-200
          pb-[env(safe-area-inset-bottom)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-white/10 flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-red-600 to-red-500 border border-red-400/40 flex items-center justify-center flex-shrink-0 shadow-lg shadow-red-950/40">
              <Plus className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black text-white truncate">Yeni İstek</h3>
              <p className="text-[10px] text-gray-400 truncate">TMDB'den ara veya manuel yaz</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 sm:p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer flex-shrink-0"
            aria-label="Kapat"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {success ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3 min-h-[200px]">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center animate-in zoom-in-95">
              <Check className="w-9 h-9 text-emerald-400" />
            </div>
            <h3 className="text-base font-black text-white">İsteğin Alındı! 👍</h3>
            <p className="text-xs text-gray-400 max-w-xs">
              Topluluk oylamaya başladı. Yönetici paneli durumu takip ediyor.
            </p>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col">
            <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4 custom-scrollbar">
              {/* Tab switcher */}
              <div className="flex items-center gap-1 bg-black/30 p-1 rounded-full border border-white/5 w-fit">
                <button
                  type="button"
                  onClick={() => { setMode('tmdb'); setSelected(null); setQuery(''); setResults([]); }}
                  className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold transition-all ${mode === 'tmdb' ? 'bg-white text-black shadow' : 'text-gray-400 hover:text-white'}`}
                >
                  🎬 TMDB'den
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('manual'); setSelected(null); }}
                  className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold transition-all ${mode === 'manual' ? 'bg-white text-black shadow' : 'text-gray-400 hover:text-white'}`}
                >
                  ✍️ Manuel
                </button>
              </div>

              {/* Arama / Başlık */}
              {mode === 'tmdb' ? (
                <div className="relative">
                  <label className="text-[10px] font-bold text-gray-300 block mb-1.5 uppercase tracking-wider">
                    Film veya Dizi Ara
                  </label>
                  <div className="relative">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      ref={inputRef}
                      type="text"
                      placeholder="Örn: Oppenheimer, Breaking Bad..."
                      value={query}
                      onChange={(e) => {
                        if (selected) setSelected(null);
                        setQuery(e.target.value);
                      }}
                      className="w-full pl-9 pr-9 py-3 rounded-2xl bg-black/60 border border-white/15 text-white placeholder-gray-500 focus:outline-none focus:border-red-500 text-sm"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => { setQuery(''); setSelected(null); }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full hover:bg-white/10 text-gray-400"
                        aria-label="Aramayı temizle"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Sonuçlar */}
                  {results.length > 0 && !selected && (
                    <div className="mt-2 rounded-2xl bg-[#121522] border border-white/15 shadow-2xl p-1.5 space-y-1 max-h-60 overflow-y-auto custom-scrollbar">
                      {results.map((item) => (
                        <div
                          key={`${item.media_type}-${item.id}`}
                          onClick={() => handleSelect(item)}
                          className="flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <div className="w-10 h-14 rounded-lg overflow-hidden bg-black flex-shrink-0">
                            {item.poster_path ? (
                              <img
                                src={getImageUrl(item.poster_path, 'w300')}
                                alt={item.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-gray-600">
                                {item.media_type === 'tv' ? <Tv className="w-4 h-4" /> : <Film className="w-4 h-4" />}
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h5 className="text-xs font-bold text-white truncate">{item.title}</h5>
                            <span className="text-[10px] text-gray-400">
                              {item.year || '—'} • {item.media_type === 'tv' ? 'Dizi' : 'Film'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Sonuç yok + "Manuel olarak gönder" önerisi */}
                  {!isSearching && query.trim().length > 1 && results.length === 0 && !selected && (
                    <div className="mt-2 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                        <p className="text-[11px] text-amber-200 leading-snug">
                          "{query}" için sonuç bulunamadı.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setMode('manual')}
                        className="w-full py-2 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>『{query}』 olarak manuel istek gönder</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <label className="text-[10px] font-bold text-gray-300 block mb-1.5 uppercase tracking-wider">
                    Yapım Adı
                  </label>
                  <input
                    ref={inputRef}
                    type="text"
                    placeholder="örn: Bilinmeyen Kısa Film"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-black/60 border border-white/15 text-white placeholder-gray-500 focus:outline-none focus:border-red-500 text-sm"
                  />
                  <p className="text-[10px] text-gray-500 mt-1.5 leading-snug">
                    Manuel isteklerde TMDB eşleşmesi yapılamaz — yönetici paneli başlığı düzenleyebilir.
                  </p>
                </div>
              )}

              {/* Seçilen onay kartı */}
              {selected && (
                <div className="relative flex items-center gap-3 p-3 rounded-2xl bg-gradient-to-br from-red-950/30 to-black/50 border border-red-500/40 animate-in fade-in">
                  <div className="w-14 h-20 rounded-xl overflow-hidden bg-black flex-shrink-0 shadow-lg">
                    {selected.poster_path ? (
                      <img
                        src={getImageUrl(selected.poster_path, 'w300')}
                        alt={selected.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-600">
                        {selected.media_type === 'tv' ? <Tv className="w-5 h-5" /> : <Film className="w-5 h-5" />}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[9px] font-extrabold text-red-400 uppercase tracking-wider">
                      Seçilen Yapım
                    </span>
                    <h4 className="text-sm font-black text-white truncate mt-0.5">{selected.title}</h4>
                    <div className="flex items-center gap-1.5 text-[10px] text-gray-400 mt-0.5 flex-wrap">
                      <span>{selected.year || '—'}</span>
                      <span>•</span>
                      <span>{selected.media_type === 'tv' ? 'TV Dizisi' : 'Sinema Filmi'}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearSelected}
                    className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-gray-300 hover:text-white flex-shrink-0"
                    title="Değiştir"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Not */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-300 block uppercase tracking-wider">
                  Not (İsteğe Bağlı)
                </label>
                <textarea
                  placeholder="1080p Türkçe dublajlı eklerseniz harika olur!"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={3}
                  maxLength={200}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-black/60 border border-white/15 text-white placeholder-gray-500 focus:outline-none focus:border-red-500 text-xs resize-none"
                />
                <div className="flex justify-end">
                  <span className="text-[10px] text-gray-500">{note.length}/200</span>
                </div>
              </div>

              {/* Hata mesajı */}
              {error && (
                <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start gap-2 animate-in fade-in">
                  <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                  <p className="text-[11px] text-red-200 leading-snug">{error}</p>
                </div>
              )}

              {/* Giriş hatırlatma */}
              {!currentUser && (
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                  <p className="text-[11px] text-amber-200 leading-snug">
                    İstek göndermek için giriş yapman gerekiyor. Gönder'e bastığında giriş ekranı açılacak.
                  </p>
                </div>
              )}
            </div>

            {/* Footer sticky */}
            <div className="p-3 sm:p-4 border-t border-white/10 bg-[#0d0f17] flex-shrink-0">
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isSubmitting || (mode === 'tmdb' && !selected) || (mode === 'manual' && !query.trim())}
                className="w-full min-h-[48px] py-3.5 rounded-2xl bg-gradient-to-r from-red-600 via-red-500 to-amber-500 hover:from-red-500 hover:via-red-400 hover:to-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-white font-extrabold text-sm shadow-xl shadow-red-950/70 flex items-center justify-center gap-2 transition-all active:scale-95"
              >
                <Send className="w-4 h-4" />
                <span>{isSubmitting ? 'Gönderiliyor...' : 'İsteği Havuza Ekle 🚀'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

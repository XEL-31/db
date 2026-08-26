import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Search,
  ThumbsUp,
  MessageSquare,
  Film,
  Tv,
  Filter,
  Sparkles,
  Play,
  Flame,
  TrendingUp,
  CalendarClock,
  PartyPopper,
  Eye,
  Settings as SettingsIcon
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { getImageUrl } from '../services/api';
import { UserAvatar } from './UserAvatar';
import { formatRelativeTime } from '../utils/dateUtils';
import type { MovieRequest, RequestStatus } from '../types/auth';
import { RequestFormModal } from './RequestFormModal';
import { RequestCommentsSheet } from './RequestCommentsSheet';

type FilterTab = 'all' | 'movies' | 'series' | 'published';
type SortMode = 'votes' | 'newest';

const STATUS_META: Record<RequestStatus, { label: string; classes: string; icon: React.ComponentType<{ className?: string }> }> = {
  submitted: {
    label: 'İletildi',
    classes: 'bg-slate-500/20 text-slate-200 border border-slate-400/40',
    icon: Filter
  },
  reviewing: {
    label: 'İnceleniyor',
    classes: 'bg-blue-500/25 text-blue-200 border border-blue-400/50',
    icon: Eye
  },
  preparing: {
    label: 'Hazırlanıyor',
    classes: 'bg-amber-500/25 text-amber-200 border border-amber-400/50',
    icon: SettingsIcon
  },
  published: {
    label: 'Yayınlandı',
    classes: 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/50',
    icon: PartyPopper
  }
};

export const RequestsView: React.FC = () => {
  const { currentUser, openAuthModal, requests, toggleUpvoteRequest } = useAuth();
  const { showToast, mediaLibrary, openMediaDetail, playMedia } = useApp();

  // ==========================================
  // STATE
  // ==========================================
  const [showForm, setShowForm] = useState(false);
  const [formInitialQuery, setFormInitialQuery] = useState('');
  const [commentsRequest, setCommentsRequest] = useState<MovieRequest | null>(null);

  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [sortMode, setSortMode] = useState<SortMode>('votes');
  const [searchText, setSearchText] = useState('');

  // Upvote pop animasyonu
  const [upvotePop, setUpvotePop] = useState<Record<string, boolean>>({});
  // "Yeni eklendi" animasyonu için id
  const [justAdded, setJustAdded] = useState<string | null>(null);

  // Önceki istek listesi — yeni eklenenleri animasyonla vurgulamak için
  const [prevRequestIds, setPrevRequestIds] = useState<Set<string>>(new Set(requests.map((r) => r.id)));
  useEffect(() => {
    const newIds = requests.map((r) => r.id);
    const prev = prevRequestIds;
    const fresh = newIds.find((id) => !prev.has(id));
    if (fresh) {
      setJustAdded(fresh);
      setTimeout(() => setJustAdded(null), 1200);
    }
    setPrevRequestIds(new Set(newIds));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requests]);

  // ==========================================
  // GLOBAL EVENT: dışarıdan istek modalı açma
  // Navbar arama, NotFoundView, ProfileModal gibi yerlerden
  // window event ile tetiklenir.
  // ==========================================
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail || {};
      setFormInitialQuery(detail.query || '');
      setShowForm(true);
    };
    window.addEventListener('dbx:open-request-form', handler);
    return () => window.removeEventListener('dbx:open-request-form', handler);
  }, []);

  // ==========================================
  // DERIVED DATA
  // ==========================================
  const tabFiltered = useMemo(() => {
    return requests.filter((r) => {
      if (filterTab === 'movies') return r.media_type === 'movie';
      if (filterTab === 'series') return r.media_type === 'tv';
      if (filterTab === 'published') return r.status === 'published';
      return true;
    });
  }, [requests, filterTab]);

  const searchFiltered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return tabFiltered;
    return tabFiltered.filter(
      (r) => r.title.toLowerCase().includes(q) || (r.note || '').toLowerCase().includes(q)
    );
  }, [tabFiltered, searchText]);

  const sortedRequests = useMemo(() => {
    return [...searchFiltered].sort((a, b) => {
      if (sortMode === 'votes') {
        const diff = (b.upvotes?.length || 0) - (a.upvotes?.length || 0);
        return diff !== 0 ? diff : (b.timestamp || 0) - (a.timestamp || 0);
      }
      return (b.timestamp || 0) - (a.timestamp || 0);
    });
  }, [searchFiltered, sortMode]);

  // Podium: en çok oy alan ilk 3
  const podium = useMemo(() => {
    return [...requests]
      .sort((a, b) => {
        const diff = (b.upvotes?.length || 0) - (a.upvotes?.length || 0);
        return diff !== 0 ? diff : (b.timestamp || 0) - (a.timestamp || 0);
      })
      .slice(0, 3);
  }, [requests]);

  // ==========================================
  // HANDLERS
  // ==========================================
  const handleUpvote = async (requestId: string) => {
    if (!currentUser) {
      openAuthModal('login');
      return;
    }
    setUpvotePop((p) => ({ ...p, [requestId]: true }));
    setTimeout(() => setUpvotePop((p) => ({ ...p, [requestId]: false })), 400);
    const res = await toggleUpvoteRequest(requestId);
    if (!res.success) {
      showToast(res.message || 'Oy verilemedi.', 'info');
    }
  };

  const handleWatch = (req: MovieRequest) => {
    if (req.tmdb_id == null) {
      showToast('Bu manuel istek — kütüphanede eşleşme yok.', 'info');
      return;
    }
    const found = mediaLibrary.mediaMap.get(req.tmdb_id);
    if (!found) {
      showToast('Bu içerik şu an kütüphanemizde bulunmuyor.', 'info');
      return;
    }
    if (req.media_type === 'tv') {
      openMediaDetail(found);
    } else {
      playMedia(found);
    }
  };

  const openForm = () => {
    setFormInitialQuery('');
    setShowForm(true);
  };

  // ==========================================
  // RENDER
  // ==========================================
  return (
    <div className="w-full min-h-screen bg-[#07090e] text-white flex flex-col select-none pt-[64px] sm:pt-[68px]">
      {/* HERO */}
      <section className="relative p-5 sm:p-8 rounded-b-3xl sm:rounded-b-[2rem] bg-gradient-to-br from-red-950/40 via-[#0d0f17] to-[#07090e] border-b border-white/10 overflow-hidden shadow-2xl">
        <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-red-600/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-64 h-64 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
        <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 max-w-7xl mx-auto">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-red-600 to-red-500 text-white border border-red-400/40 flex items-center justify-center shadow-2xl shadow-red-950/60 flex-shrink-0 text-2xl sm:text-3xl">
              🎯
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-tight">
                İstek Havuzu
              </h1>
              <p className="text-xs sm:text-sm text-gray-400 leading-relaxed mt-1">
                Ara, bul, iste — sesini duyur. En çok oy alanlar önce yüklenir.
              </p>
            </div>
          </div>
          <button
            onClick={openForm}
            className="flex-shrink-0 inline-flex items-center gap-2 px-5 sm:px-6 py-3 sm:py-3.5 rounded-2xl bg-gradient-to-r from-red-600 via-red-500 to-amber-500 hover:from-red-500 hover:via-red-400 hover:to-amber-400 text-white font-extrabold text-sm shadow-2xl shadow-red-950/70 transition-all cursor-pointer active:scale-95 whitespace-nowrap self-start sm:self-auto"
          >
            <Plus className="w-5 h-5" />
            <span>＋ İstek Gönder</span>
          </button>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-6 lg:p-8 space-y-5 sm:space-y-7">
        {/* PODIUM */}
        {podium.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-3 sm:mb-4">
              <Flame className="w-4 h-4 text-red-500" />
              <h2 className="text-sm sm:text-base font-black text-white">🔥 En Çok İstenenler</h2>
              <span className="text-[10px] text-gray-500 font-semibold hidden sm:inline">— ilk 3 podium</span>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:gap-4 items-end">
              {podium[1] && <PodiumCard req={podium[1]} rank={2} />}
              {podium[0] && <PodiumCard req={podium[0]} rank={1} />}
              {podium[2] && <PodiumCard req={podium[2]} rank={3} />}
            </div>
          </section>
        )}

        {/* FİLTRE ÇUBUĞU */}
        <section className="p-1.5 sm:p-2.5 rounded-2xl sm:rounded-3xl glass-panel bg-[#0d0f17]/80 border border-white/10 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-1 bg-black/30 p-1 rounded-full border border-white/5 overflow-x-auto no-scrollbar">
              {[
                { id: 'all', label: 'Tümü', icon: null },
                { id: 'movies', label: '🎬 Filmler', icon: null },
                { id: 'series', label: '📺 Diziler', icon: null },
                { id: 'published', label: '✅ Yayınlandı', icon: null }
              ].map((tab) => {
                const isActive = filterTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setFilterTab(tab.id as FilterTab)}
                    className={`flex-shrink-0 px-3 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-white text-black shadow'
                        : 'text-gray-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 bg-black/30 p-1 rounded-full border border-white/5">
              {[
                { id: 'votes', label: 'En Çok Oy', icon: TrendingUp },
                { id: 'newest', label: 'En Yeni', icon: CalendarClock }
              ].map((s) => {
                const Icon = s.icon;
                const isActive = sortMode === s.id;
                return (
                  <button
                    key={s.id}
                    onClick={() => setSortMode(s.id as SortMode)}
                    className={`flex-shrink-0 inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-red-600 text-white shadow'
                        : 'text-gray-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{s.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex-1 min-w-0 sm:min-w-[180px] relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="İsteklerde ara…"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-full bg-black/40 border border-white/10 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-red-500/50 transition-colors"
              />
            </div>
          </div>
        </section>

        {/* İSTEK KARTLARI / BOŞ DURUM */}
        {sortedRequests.length === 0 ? (
          <div className="py-14 sm:py-20 px-6 text-center space-y-4 bg-[#0d0f17] rounded-2xl sm:rounded-3xl border border-dashed border-white/10">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-red-600/20 to-amber-500/20 border border-red-500/30 flex items-center justify-center mx-auto text-red-400 shadow-lg shadow-red-950/40">
              <Sparkles className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h4 className="text-base sm:text-lg font-bold text-white">
                {requests.length === 0
                  ? 'İstek havuzu henüz boş — ilk isteği sen gönder!'
                  : 'Bu kategoride henüz istek yok'}
              </h4>
              <p className="text-xs text-gray-400 max-w-sm mx-auto leading-relaxed">
                Görmek istediğin bir film veya dizi mi var? Aşağıdaki butonla topluluğa ilet, destekçiler oy versin.
              </p>
            </div>
            <button
              onClick={openForm}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-red-600 via-red-500 to-amber-500 hover:from-red-500 hover:via-red-400 hover:to-amber-400 text-white font-extrabold text-xs shadow-xl shadow-red-950/60 cursor-pointer transition-all active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>＋ İlk İsteği Gönder</span>
            </button>
          </div>
        ) : (
          <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {sortedRequests.map((req) => {
              const hasUpvoted = currentUser ? req.upvotes.includes(currentUser.uid) : false;
              const isPublished = req.status === 'published';
              const isInLib = isPublished && req.tmdb_id != null && mediaLibrary.mediaMap.has(req.tmdb_id);
              const meta = STATUS_META[req.status];
              const StatusIcon = meta.icon;
              const isJustAdded = justAdded === req.id;

              return (
                <div
                  key={req.id}
                  className={`group relative rounded-2xl sm:rounded-3xl glass-panel bg-[#0d0f17]/90 border ${
                    isJustAdded
                      ? 'border-emerald-400/70 shadow-emerald-500/30'
                      : 'border-white/10 hover:border-white/20'
                  } transition-all shadow-lg hover:shadow-2xl overflow-hidden flex flex-col animate-in fade-in slide-in-from-bottom-2 duration-300`}
                >
                  {/* Poster */}
                  <div className="relative w-full aspect-[2/3] bg-gradient-to-br from-black/80 via-[#12141c] to-black/80 overflow-hidden">
                    {req.poster_path ? (
                      <img
                        src={getImageUrl(req.poster_path, 'w500')}
                        alt={req.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-gray-500 p-3 text-center">
                        {req.media_type === 'tv' ? (
                          <Tv className="w-10 h-10 mb-2" />
                        ) : (
                          <Film className="w-10 h-10 mb-2" />
                        )}
                        <span className="text-[10px] font-bold line-clamp-2">{req.title}</span>
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-[#0d0f17] via-[#0d0f17]/60 to-transparent pointer-events-none" />

                    {/* Sol üst: medya rozeti */}
                    <div className="absolute top-2 left-2 flex flex-col gap-1.5 items-start">
                      <span
                        className={`px-2 py-1 rounded-full text-[10px] font-extrabold flex items-center gap-1 shadow backdrop-blur-md ${
                          req.media_type === 'tv'
                            ? 'bg-sky-500/30 text-sky-100 border border-sky-300/50'
                            : 'bg-red-600/30 text-red-100 border border-red-300/50'
                        }`}
                      >
                        {req.media_type === 'tv' ? <Tv className="w-3 h-3" /> : <Film className="w-3 h-3" />}
                        <span>{req.media_type === 'tv' ? 'Dizi' : 'Film'}</span>
                      </span>
                    </div>

                    {/* Sağ üst: durum rozeti */}
                    <div className="absolute top-2 right-2">
                      <span className={`px-2 py-1 rounded-full text-[10px] font-extrabold flex items-center gap-1 shadow backdrop-blur-md ${meta.classes}`}>
                        <StatusIcon className="w-3 h-3" />
                        <span>{meta.label}</span>
                      </span>
                    </div>

                    {/* Başlık + yıl (poster altı overlay) */}
                    <div className="absolute inset-x-0 bottom-0 p-2.5">
                      <h3 className="text-xs sm:text-sm font-black text-white line-clamp-2 leading-tight drop-shadow-lg">
                        {req.title}
                      </h3>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        {req.year && <span className="text-[10px] text-gray-300 font-semibold">{req.year}</span>}
                        {req.tmdb_id == null && (
                          <span className="text-[9px] text-amber-300 font-bold">MANUEL</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* İçerik */}
                  <div className="flex-1 p-2.5 sm:p-3 space-y-2 flex flex-col">
                    {/* İsteyen kişi */}
                    <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px]">
                      <UserAvatar avatar={req.requestedBy.avatar} size="xs" />
                      <span className="text-gray-400">👤</span>
                      <span className="font-bold text-gray-200 truncate flex-1 min-w-0">{req.requestedBy.name}</span>
                      <span className="text-gray-500 flex-shrink-0 text-[9px]">{formatRelativeTime(req.timestamp)}</span>
                    </div>

                    {/* Not */}
                    {req.note && (
                      <p className="text-[10px] sm:text-[11px] italic text-gray-300 leading-relaxed line-clamp-2">
                        "{req.note}"
                      </p>
                    )}

                    {/* Aksiyon alanı */}
                    {isPublished ? (
                      isInLib ? (
                        <button
                          onClick={() => handleWatch(req)}
                          className="mt-auto w-full min-h-[44px] py-2.5 rounded-2xl bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-400 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-red-950/50 cursor-pointer transition-all active:scale-95"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>▶ Hemen İzle</span>
                        </button>
                      ) : (
                        <div className="mt-auto w-full min-h-[40px] py-2 rounded-2xl bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 font-extrabold text-[11px] flex items-center justify-center gap-1.5">
                          <PartyPopper className="w-3.5 h-3.5" />
                          <span>✓ Yayınlandı</span>
                        </div>
                      )
                    ) : (
                      <div className="mt-auto flex gap-1.5">
                        <button
                          onClick={() => handleUpvote(req.id)}
                          disabled={hasUpvoted}
                          className={`relative flex-1 min-h-[44px] py-2 rounded-2xl font-extrabold text-[11px] sm:text-xs flex items-center justify-center gap-1 transition-all active:scale-95 border ${
                            hasUpvoted
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40 cursor-default'
                              : 'bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-400 text-white border-red-400/40 shadow-lg shadow-red-950/40 cursor-pointer'
                          }`}
                        >
                          <ThumbsUp
                            className={`w-3.5 h-3.5 transition-transform ${
                              hasUpvoted ? 'fill-emerald-300' : ''
                            } ${upvotePop[req.id] ? 'animate-bounce' : ''}`}
                          />
                          <span className="hidden sm:inline">{hasUpvoted ? '✓ Oy Verdin' : '👍 Oy Ver'}</span>
                          <span className="sm:hidden">{hasUpvoted ? '✓' : '👍'}</span>
                          <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-black/30 text-white text-[10px] font-black font-mono">
                            {req.upvotes?.length || 0}
                          </span>
                        </button>
                        <button
                          onClick={() => setCommentsRequest(req)}
                          className="min-h-[44px] min-w-[44px] py-2 px-3 rounded-2xl bg-white/5 hover:bg-white/10 text-gray-200 border border-white/10 font-extrabold text-[11px] flex items-center justify-center gap-1 cursor-pointer transition-colors"
                          title="Yorumlar"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span className="font-mono">{req.commentCount || 0}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* Alt sticky İstek Gönder CTA (mobilde kullanışlı) */}
        <div className="flex justify-center pt-2 pb-4">
          <button
            onClick={openForm}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/5 hover:bg-white/10 text-gray-200 border border-white/10 text-xs font-bold transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-red-400" />
            <span>Yeni istek gönder</span>
          </button>
        </div>
      </main>

      {/* MODAL — Yeni İstek */}
      {showForm && (
        <RequestFormModal
          isOpen={showForm}
          onClose={() => setShowForm(false)}
          initialQuery={formInitialQuery}
        />
      )}

      {/* SHEET — Yorumlar */}
      {commentsRequest && (
        <RequestCommentsSheet
          isOpen={!!commentsRequest}
          onClose={() => setCommentsRequest(null)}
          request={commentsRequest}
        />
      )}
    </div>
  );
};

// ==========================================
// PODIUM CARD (altın/gümüş/bronz)
// ==========================================
const PodiumCard: React.FC<{ req: MovieRequest; rank: 1 | 2 | 3 }> = ({ req, rank }) => {
  const rankConfig = {
    1: {
      gradient: 'from-yellow-400/30 via-amber-500/20 to-yellow-400/10',
      border: 'border-yellow-400/60',
      ring: 'shadow-yellow-500/40',
      bg: 'bg-yellow-500/15 text-yellow-200',
      size: 'h-44 sm:h-56',
      medalIcon: PartyPopper
    },
    2: {
      gradient: 'from-slate-300/20 via-slate-400/15 to-slate-300/5',
      border: 'border-slate-300/50',
      ring: 'shadow-slate-400/30',
      bg: 'bg-slate-300/15 text-slate-200',
      size: 'h-36 sm:h-48',
      medalIcon: TrendingUp
    },
    3: {
      gradient: 'from-orange-700/25 via-orange-600/15 to-orange-700/5',
      border: 'border-orange-500/50',
      ring: 'shadow-orange-500/30',
      bg: 'bg-orange-500/15 text-orange-200',
      size: 'h-32 sm:h-44',
      medalIcon: CalendarClock
    }
  }[rank];

  const MedalIcon = rankConfig.medalIcon;

  return (
    <div
      className={`relative rounded-2xl bg-gradient-to-br ${rankConfig.gradient} border ${rankConfig.border} ${rankConfig.ring} shadow-xl overflow-hidden flex flex-col`}
    >
      <div className={`relative w-full ${rankConfig.size} bg-black/40 overflow-hidden`}>
        {req.poster_path ? (
          <img
            src={getImageUrl(req.poster_path, 'w500')}
            alt={req.title}
            loading="lazy"
            className="w-full h-full object-cover opacity-90"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-500">
            {req.media_type === 'tv' ? <Tv className="w-8 h-8" /> : <Film className="w-8 h-8" />}
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent" />
        <div
          className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-black backdrop-blur-md ${rankConfig.bg} border border-white/20 flex items-center gap-0.5`}
        >
          <MedalIcon className="w-2.5 h-2.5" />
          <span>{rank}.</span>
        </div>
        <div className="absolute inset-x-0 bottom-0 p-2">
          <h3 className="text-[10px] sm:text-xs font-black text-white line-clamp-2 leading-tight">
            {req.title}
          </h3>
        </div>
      </div>
      <div className="p-2 text-center bg-black/40">
        <div className="text-xl sm:text-2xl font-black font-mono text-yellow-200">
          {req.upvotes?.length || 0}
        </div>
        <div className="text-[9px] text-gray-300 font-bold uppercase tracking-wider">oy</div>
      </div>
    </div>
  );
};

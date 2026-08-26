import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import confetti from 'canvas-confetti';
import type {
  UnifiedMedia,
  ActiveVideoState,
  WatchHistoryItem,
  ToastNotification,
  ActorDetails
} from '../types';
import {
  getEnrichedGitHubLibrary,
  fetchTMDBMovieDetails,
  fetchTMDBTVDetails,
  fetchPersonDetails,
  formatTMDBItem
} from '../services/api';
import {
  auth,
  db,
  doc,
  getDoc,
  setDoc,
  onAuthStateChanged,
  type FirebaseUser
} from '../services/firebase';

export const ADMIN_UID = '1bBkzWiHqkaGaATnrp4mSU6JPQI2';

export interface ShareModalData {
  title: string;
  url: string;
  poster_path?: string | null;
  overview?: string;
}

export type ActiveTabType = 'home' | 'movies' | 'series' | 'explore' | 'watchlist' | 'requests';

interface AppContextType {
  // Navigation & Routing
  activeTab: ActiveTabType;
  setActiveTab: (tab: ActiveTabType) => void;
  isNotFound: boolean;
  notFoundPath: string;
  setIsNotFound: (val: boolean, path?: string) => void;
  goHome: () => void;

  // Catalog data
  mediaLibrary: {
    allMedia: UnifiedMedia[];
    movies: UnifiedMedia[];
    series: UnifiedMedia[];
    mediaMap: Map<number, UnifiedMedia>;
  };
  isLoadingCatalog: boolean;
  reloadCatalog: () => Promise<void>;

  // Search & Filters
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedGenre: number | null;
  setSelectedGenre: (g: number | null) => void;

  // Modals & Active media
  selectedMedia: UnifiedMedia | null;
  openMediaDetail: (media: UnifiedMedia) => Promise<void>;
  closeMediaDetail: () => void;

  selectedActor: ActorDetails | null;
  isLoadingActor: boolean;
  openActorModal: (actorId: number) => Promise<void>;
  closeActorModal: () => void;

  activeVideo: ActiveVideoState | null;
  playMedia: (media: UnifiedMedia, seasonKey?: string, episodeNumber?: number) => void;
  closeVideoPlayer: () => void;

  activeTrailer: { videoKey: string; title: string } | null;
  openTrailer: (videoKey: string, title: string) => void;
  closeTrailer: () => void;

  shareModalData: ShareModalData | null;
  openShareModal: (data: ShareModalData) => void;
  closeShareModal: () => void;

  // Watchlist & Likes (Cloud Synced for Logged-in Users + Local for Guests)
  watchlist: UnifiedMedia[];
  toggleWatchlist: (media: UnifiedMedia) => void;
  isInWatchlist: (mediaId: number) => boolean;

  likedMediaIds: number[];
  toggleLike: (mediaId: number) => void;
  isLiked: (mediaId: number) => boolean;

  // Watch history (Cloud Synced for Logged-in Users + Local for Guests)
  watchHistory: WatchHistoryItem[];
  saveWatchProgress: (progress: Omit<WatchHistoryItem, 'lastWatched'>) => void;
  removeFromHistory: (historyId: string) => void;
  clearHistory: () => void;

  // Notifications
  toasts: ToastNotification[];
  showToast: (message: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  removeToast: (id: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEYS = {
  WATCHLIST: 'dublajbox_watchlist_v2',
  LIKED: 'dublajbox_liked_v2',
  HISTORY: 'dublajbox_history_v2',
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Helper to parse current browser URL / hash for clean routing & 404 detection
  const parseRoute = useCallback(() => {
    if (typeof window === 'undefined') return { is404: false, tab: 'home' as ActiveTabType };

    const rawPath = window.location.pathname;
    const rawHash = window.location.hash;
    const pathname = rawPath.toLowerCase().replace(/\/$/, '') || '/';
    const hash = rawHash.toLowerCase().replace(/^#\/?/, '').trim();
    const fullUrl = (rawPath === '/' ? '' : rawPath) + (rawHash ? rawHash : (rawPath === '/' ? '/' : ''));

    // 1. If there is a hash present, evaluate hash routing
    if (hash) {
      if (hash === '' || hash === 'home' || hash === 'anasayfa') {
        return { is404: false, tab: 'home' as ActiveTabType };
      }
      if (hash === 'filmler' || hash === 'movies' || hash === 'film') {
        return { is404: false, tab: 'movies' as ActiveTabType };
      }
      if (hash === 'diziler' || hash === 'series' || hash === 'dizi') {
        return { is404: false, tab: 'series' as ActiveTabType };
      }
      if (hash === 'kesfet' || hash === 'explore') {
        return { is404: false, tab: 'explore' as ActiveTabType };
      }
      if (hash === 'listem' || hash === 'watchlist') {
        return { is404: false, tab: 'watchlist' as ActiveTabType };
      }
      if (hash.startsWith('media-')) {
        const idNum = parseInt(hash.replace('media-', ''), 10);
        if (idNum && !isNaN(idNum)) {
          return { is404: false, mediaId: idNum };
        }
        return { is404: true, path: fullUrl };
      }
      if (hash === '404' || hash === 'notfound') {
        return { is404: true, path: fullUrl };
      }

      // Any unrecognized hash is 404!
      return { is404: true, path: fullUrl };
    }

    // 2. Pathname based routing
    if (pathname === '/' || pathname === '/home' || pathname === '/anasayfa') {
      return { is404: false, tab: 'home' as ActiveTabType };
    }
    if (pathname === '/filmler' || pathname === '/movies' || pathname === '/film') {
      return { is404: false, tab: 'movies' as ActiveTabType };
    }
    if (pathname === '/diziler' || pathname === '/series' || pathname === '/dizi') {
      return { is404: false, tab: 'series' as ActiveTabType };
    }
    if (pathname === '/kesfet' || pathname === '/explore') {
      return { is404: false, tab: 'explore' as ActiveTabType };
    }
    if (pathname === '/listem' || pathname === '/watchlist') {
      return { is404: false, tab: 'watchlist' as ActiveTabType };
    }
    if (pathname === '/istek' || pathname === '/istekler' || pathname === '/requests') {
      return { is404: false, tab: 'requests' as ActiveTabType };
    }

    const mediaPathMatch = pathname.match(/^\/(film|dizi|media)\/(\d+)$/);
    if (mediaPathMatch) {
      const idNum = parseInt(mediaPathMatch[2], 10);
      if (idNum && !isNaN(idNum)) {
        return { is404: false, mediaId: idNum };
      }
    }

    // Any other pathname is 404!
    return {
      is404: true,
      path: fullUrl || pathname
    };
  }, []);

  const initialRoute = parseRoute();
  const [activeTab, setActiveTabState] = useState<ActiveTabType>(initialRoute.tab || 'home');
  const [isNotFound, setIsNotFoundState] = useState<boolean>(initialRoute.is404);
  const [notFoundPath, setNotFoundPath] = useState<string>(initialRoute.path || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<number | null>(null);

  // Set Active Tab with synchronized pushState URL
  const setActiveTab = useCallback((tab: ActiveTabType) => {
    setActiveTabState(tab);
    setIsNotFoundState(false);
    setNotFoundPath('');

    const targetPath =
      tab === 'home' ? '/' :
      tab === 'movies' ? '/filmler' :
      tab === 'series' ? '/diziler' :
      tab === 'explore' ? '/kesfet' :
      tab === 'requests' ? '/istek' :
      '/listem';

    try {
      if (window.location.pathname !== targetPath) {
        window.history.pushState(null, '', targetPath);
      }
    } catch {}
  }, []);

  // Return to home & clear 404
  const goHome = useCallback(() => {
    setActiveTab('home');
  }, [setActiveTab]);

  const setIsNotFound = useCallback((val: boolean, path?: string) => {
    setIsNotFoundState(val);
    if (path) setNotFoundPath(path);
  }, []);

  // Current Firebase User UID for Cloud Sync
  const currentUidRef = useRef<string | null>(null);

  // Unified Library
  const [mediaLibrary, setMediaLibrary] = useState<{
    allMedia: UnifiedMedia[];
    movies: UnifiedMedia[];
    series: UnifiedMedia[];
    mediaMap: Map<number, UnifiedMedia>;
  }>({
    allMedia: [],
    movies: [],
    series: [],
    mediaMap: new Map()
  });
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true);

  // Modals & Active
  const [selectedMedia, setSelectedMedia] = useState<UnifiedMedia | null>(null);
  const [selectedActor, setSelectedActor] = useState<ActorDetails | null>(null);
  const [isLoadingActor, setIsLoadingActor] = useState(false);
  const [activeVideo, setActiveVideo] = useState<ActiveVideoState | null>(null);
  const [activeTrailer, setActiveTrailer] = useState<{ videoKey: string; title: string } | null>(null);
  const [shareModalData, setShareModalData] = useState<ShareModalData | null>(null);

  // Toasts
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  // Persistent States (Local for guests, Cloud Synced when logged in)
  const [watchlist, setWatchlist] = useState<UnifiedMedia[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.WATCHLIST);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [likedMediaIds, setLikedMediaIds] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LIKED);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [watchHistory, setWatchHistory] = useState<WatchHistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.HISTORY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Cloud Sync Listener: When user logs in, pull their cloud watchlist & watchHistory
  useEffect(() => {
    if (!auth) return;

    const unsubscribe = onAuthStateChanged(auth, async (user: FirebaseUser | null) => {
      if (user && db) {
        currentUidRef.current = user.uid;
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            const data = userDoc.data();
            
            // Sync Watchlist: Merge cloud and local
            if (data.watchlist && Array.isArray(data.watchlist)) {
              setWatchlist((prevLocal) => {
                const combined = [...data.watchlist];
                prevLocal.forEach((locItem) => {
                  if (!combined.some((c) => c.tmdb_id === locItem.tmdb_id)) {
                    combined.push(locItem);
                  }
                });
                return combined;
              });
            }

            // Sync Watch History: Merge cloud and local
            if (data.watchHistory && Array.isArray(data.watchHistory)) {
              setWatchHistory((prevLocal) => {
                const combined = [...data.watchHistory];
                prevLocal.forEach((locHist) => {
                  if (!combined.some((c) => c.id === locHist.id)) {
                    combined.push(locHist);
                  }
                });
                return combined.sort((a, b) => b.lastWatched - a.lastWatched).slice(0, 30);
              });
            }
          }
        } catch (err) {
          console.warn('Cloud sync load warning:', err);
        }
      } else {
        currentUidRef.current = null;
      }
    });

    return () => unsubscribe();
  }, []);

  // Save to LocalStorage + Cloud (if logged in)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.WATCHLIST, JSON.stringify(watchlist));
      if (currentUidRef.current && db) {
        setDoc(doc(db, 'users', currentUidRef.current), { watchlist }, { merge: true }).catch(() => {});
      }
    } catch (e) {
      console.warn('Watchlist sync error:', e);
    }
  }, [watchlist]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.LIKED, JSON.stringify(likedMediaIds));
      if (currentUidRef.current && db) {
        setDoc(doc(db, 'users', currentUidRef.current), { likedMediaIds }, { merge: true }).catch(() => {});
      }
    } catch (e) {
      console.warn('Likes sync error:', e);
    }
  }, [likedMediaIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(watchHistory));
      if (currentUidRef.current && db) {
        setDoc(doc(db, 'users', currentUidRef.current), { watchHistory }, { merge: true }).catch(() => {});
      }
    } catch (e) {
      console.warn('Watch history sync error:', e);
    }
  }, [watchHistory]);

  const showToast = useCallback((message: string, type: 'success' | 'info' | 'warning' | 'error' = 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Fetch and enrich Library
  const reloadCatalog = useCallback(async (isSilent = false) => {
    if (!isSilent) setIsLoadingCatalog(true);
    try {
      const lib = await getEnrichedGitHubLibrary();
      setMediaLibrary({
        allMedia: lib.allPlayable,
        movies: lib.movies,
        series: lib.series,
        mediaMap: lib.playableMap
      });

      // Deep link support via URL hash (e.g. #media-9799) or pathname (/film/9799)
      const hash = window.location.hash;
      const pathname = window.location.pathname;
      let targetId: number | null = null;
      if (hash.startsWith('#media-')) {
        targetId = parseInt(hash.replace('#media-', ''), 10);
      } else {
        const match = pathname.match(/^\/(film|dizi|media)\/(\d+)$/);
        if (match) {
          targetId = parseInt(match[2], 10);
        }
      }

      if (targetId) {
        if (lib.playableMap.has(targetId)) {
          const target = lib.playableMap.get(targetId)!;
          setSelectedMedia(target);
          setIsNotFoundState(false);
        } else {
          // If the requested movie ID does not exist in library
          setIsNotFoundState(true);
          setNotFoundPath(window.location.pathname + window.location.hash);
        }
      }
    } catch (err) {
      console.error('Failed to load library:', err);
      if (!isSilent) showToast('İçerikler yüklenirken bir sorun oluştu.', 'error');
    } finally {
      if (!isSilent) setIsLoadingCatalog(false);
    }
  }, [showToast]);

  // Handle URL changes via browser back/forward buttons, hash changes, and location polling
  useEffect(() => {
    let lastUrl = typeof window !== 'undefined' ? window.location.href : '';

    const handleUrlChange = () => {
      const parsed = parseRoute();
      if (parsed.is404) {
        setIsNotFoundState(true);
        setNotFoundPath(parsed.path || window.location.pathname + window.location.hash);
      } else {
        setIsNotFoundState(false);
        setNotFoundPath('');
        if (parsed.tab) {
          setActiveTabState(parsed.tab);
        }
        if (parsed.mediaId && mediaLibrary.mediaMap.has(parsed.mediaId)) {
          setSelectedMedia(mediaLibrary.mediaMap.get(parsed.mediaId)!);
        }
      }
    };

    window.addEventListener('popstate', handleUrlChange);
    window.addEventListener('hashchange', handleUrlChange);

    // Fast interval poller to detect any in-browser hash/URL modifications instantly
    const interval = setInterval(() => {
      if (typeof window !== 'undefined' && window.location.href !== lastUrl) {
        lastUrl = window.location.href;
        handleUrlChange();
      }
    }, 200);

    return () => {
      window.removeEventListener('popstate', handleUrlChange);
      window.removeEventListener('hashchange', handleUrlChange);
      clearInterval(interval);
    };
  }, [parseRoute, mediaLibrary.mediaMap]);

  useEffect(() => {
    reloadCatalog(false);

    // Auto sync when user switches back to this tab / window gains focus
    const handleFocus = () => {
      reloadCatalog(true);
    };
    window.addEventListener('focus', handleFocus);

    // Live background polling every 25 seconds for instant GitHub sync
    const interval = setInterval(() => {
      reloadCatalog(true);
    }, 25000);

    return () => {
      window.removeEventListener('focus', handleFocus);
      clearInterval(interval);
    };
  }, [reloadCatalog]);

  // Open Media Detail Modal
  const openMediaDetail = async (media: UnifiedMedia) => {
    setIsNotFoundState(false);
    setNotFoundPath('');

    const matched = mediaLibrary.mediaMap.get(media.tmdb_id) || media;
    let completeMedia = { ...matched, isPlayable: true };

    try {
      window.history.replaceState(null, '', `#media-${media.tmdb_id}`);
    } catch {}

    if (!completeMedia.credits || !completeMedia.videos) {
      try {
        if (completeMedia.media_type === 'movie') {
          const detail = await fetchTMDBMovieDetails(completeMedia.tmdb_id);
          if (detail) {
            const formatted = formatTMDBItem({ ...detail, media_type: 'movie' });
            completeMedia = {
              ...completeMedia,
              ...formatted,
              stream_url: matched.stream_url || completeMedia.stream_url,
              subtitle_tr: matched.subtitle_tr || completeMedia.subtitle_tr,
              isPlayable: true
            };
          }
        } else {
          const detail = await fetchTMDBTVDetails(completeMedia.tmdb_id);
          if (detail) {
            const formatted = formatTMDBItem({ ...detail, media_type: 'tv' });
            completeMedia = {
              ...completeMedia,
              ...formatted,
              seasons: matched.seasons || completeMedia.seasons,
              isPlayable: true
            };
          }
        }
      } catch (err) {
        console.warn('Could not fetch extra details:', err);
      }
    }

    setSelectedMedia(completeMedia);
  };

  const closeMediaDetail = () => {
    setSelectedMedia(null);
    try {
      const targetPath =
        activeTab === 'home' ? '/' :
        activeTab === 'movies' ? '/filmler' :
        activeTab === 'series' ? '/diziler' :
        activeTab === 'explore' ? '/kesfet' :
        '/listem';
      window.history.replaceState(null, '', targetPath);
    } catch {}
  };

  // Open Actor Modal
  const openActorModal = async (actorId: number) => {
    setIsLoadingActor(true);
    try {
      const details = await fetchPersonDetails(actorId);
      if (details) {
        setSelectedActor(details);
      } else {
        showToast('Oyuncu detayları yüklenemedi.', 'warning');
      }
    } catch {
      showToast('Oyuncu bilgisi alınamadı.', 'error');
    } finally {
      setIsLoadingActor(false);
    }
  };

  const closeActorModal = () => {
    setSelectedActor(null);
  };

  // Trailer Modal
  const openTrailer = (videoKey: string, title: string) => {
    setSelectedMedia(null);
    setSelectedActor(null);
    setShareModalData(null);
    setActiveTrailer({ videoKey, title });
  };

  const closeTrailer = () => {
    setActiveTrailer(null);
  };

  // Share Modal
  const openShareModal = (data: ShareModalData) => {
    setShareModalData(data);
  };

  const closeShareModal = () => {
    setShareModalData(null);
  };

  // Play Media
  const playMedia = (media: UnifiedMedia, seasonKey = 's1', episodeNumber = 1) => {
    setIsNotFoundState(false);
    setNotFoundPath('');
    setSelectedMedia(null);
    setSelectedActor(null);
    setActiveTrailer(null);
    setShareModalData(null);

    const matched = mediaLibrary.mediaMap.get(media.tmdb_id) || media;

    if (matched.media_type === 'tv' && matched.seasons) {
      const seasonNum = parseInt(seasonKey.replace(/\D/g, ''), 10) || 1;
      const episodes = matched.seasons[seasonKey] || [];
      const targetEp = episodes.find((ep) => ep.episode === episodeNumber) || episodes[0];

      if (!targetEp || !targetEp.video) {
        showToast('Bu bölüm için henüz video linki bulunamadı.', 'warning');
        // Fallback: open the detail modal so nothing is left "dead" on click
        setSelectedMedia(matched);
        return;
      }

      const historyKey = `${matched.tmdb_id}_${seasonKey}_${targetEp.episode}`;
      const savedHist = watchHistory.find((h) => h.id === historyKey);

      setActiveVideo({
        media: matched,
        videoUrl: targetEp.video,
        title: `${matched.title} - Sezon ${seasonNum} Bölüm ${targetEp.episode}: ${targetEp.name}`,
        subtitleUrl: targetEp.subtitle_tr || targetEp.subtitle_en || targetEp.subtitle_forced,
        subtitleTrUrl: targetEp.subtitle_tr,
        subtitleEnUrl: targetEp.subtitle_en,
        subtitleForcedUrl: targetEp.subtitle_forced,
        subtitleCcUrl: targetEp.subtitle_cc,
        subtitles: targetEp.subtitles || (targetEp.subtitle_tr ? [{ key: 'tr', label: 'Türkçe', url: targetEp.subtitle_tr }] : []),
        sources: targetEp.sources,
        isSeries: true,
        seasonKey,
        seasonNumber: seasonNum,
        episodeNumber: targetEp.episode,
        episodeTitle: targetEp.name,
        allEpisodes: episodes,
        initialTime: savedHist ? savedHist.timestamp : 0
      });
    } else {
      // Movie
      const videoUrl = matched.stream_url || matched.stream_url_1080 || matched.stream_url_720;
      if (!videoUrl) {
        showToast('Bu film için henüz video linki bulunamadı.', 'warning');
        // Fallback: open the detail modal so nothing is left "dead" on click
        setSelectedMedia(matched);
        return;
      }

      // Collect all backup URLs from servers, sources, 1080p, 720p for silent background failover
      const backupUrls: string[] = [];
      if (matched.servers && Array.isArray(matched.servers)) {
        matched.servers.forEach((srv: any) => {
          if (srv.url && !backupUrls.includes(srv.url)) backupUrls.push(srv.url);
        });
      }
      if (matched.sources && Array.isArray(matched.sources)) {
        matched.sources.forEach((src: any) => {
          if (src.url && !backupUrls.includes(src.url) && src.url !== videoUrl) backupUrls.push(src.url);
        });
      }
      if (matched.stream_url_1080 && !backupUrls.includes(matched.stream_url_1080) && matched.stream_url_1080 !== videoUrl) {
        backupUrls.push(matched.stream_url_1080);
      }
      if (matched.stream_url_720 && !backupUrls.includes(matched.stream_url_720) && matched.stream_url_720 !== videoUrl) {
        backupUrls.push(matched.stream_url_720);
      }

      const historyKey = `${matched.tmdb_id}_movie`;
      const savedHist = watchHistory.find((h) => h.id === historyKey);

      setActiveVideo({
        media: matched,
        videoUrl: videoUrl,
        backupUrls: backupUrls,
        title: matched.title,
        subtitleUrl: matched.subtitle_tr || matched.subtitle_en || matched.subtitle_forced,
        subtitleTrUrl: matched.subtitle_tr,
        subtitleEnUrl: matched.subtitle_en,
        subtitleForcedUrl: matched.subtitle_forced,
        subtitleCcUrl: matched.subtitle_cc,
        subtitles: matched.subtitles || (matched.subtitle_tr ? [{ key: 'tr', label: 'Türkçe', url: matched.subtitle_tr }] : []),
        sources: matched.sources,
        servers: matched.servers,
        isSeries: false,
        initialTime: savedHist ? savedHist.timestamp : 0
      });
    }
  };

  const closeVideoPlayer = () => {
    setActiveVideo(null);
  };

  // Watchlist Actions
  const toggleWatchlist = (media: UnifiedMedia) => {
    const exists = watchlist.some((m) => m.tmdb_id === media.tmdb_id);
    if (exists) {
      setWatchlist((prev) => prev.filter((m) => m.tmdb_id !== media.tmdb_id));
      showToast(`"${media.title}" izleme listenizden çıkarıldı.`, 'info');
    } else {
      setWatchlist((prev) => [media, ...prev]);
      showToast(`"${media.title}" izleme listenize eklendi!`, 'success');
      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.85 }
      });
    }
  };

  const isInWatchlist = (mediaId: number) => {
    return watchlist.some((m) => m.tmdb_id === mediaId);
  };

  // Likes
  const toggleLike = (mediaId: number) => {
    if (likedMediaIds.includes(mediaId)) {
      setLikedMediaIds((prev) => prev.filter((id) => id !== mediaId));
      showToast('Beğeni kaldırıldı.', 'info');
    } else {
      setLikedMediaIds((prev) => [...prev, mediaId]);
      showToast('Filmi beğendiniz! ❤️', 'success');
    }
  };

  const isLiked = (mediaId: number) => {
    return likedMediaIds.includes(mediaId);
  };

  // History Actions
  const saveWatchProgress = (item: Omit<WatchHistoryItem, 'lastWatched'>) => {
    const newItem: WatchHistoryItem = {
      ...item,
      lastWatched: Date.now()
    };

    setWatchHistory((prev) => {
      const filtered = prev.filter((h) => h.id !== item.id);
      return [newItem, ...filtered].slice(0, 30);
    });
  };

  const removeFromHistory = (historyId: string) => {
    setWatchHistory((prev) => prev.filter((h) => h.id !== historyId));
    showToast('İzleme geçmişinden kaldırıldı.', 'info');
  };

  const clearHistory = () => {
    setWatchHistory([]);
    showToast('İzleme geçmişi temizlendi.', 'info');
  };

  return (
    <AppContext.Provider
      value={{
        activeTab,
        setActiveTab,
        isNotFound,
        notFoundPath,
        setIsNotFound,
        goHome,
        mediaLibrary,
        isLoadingCatalog,
        reloadCatalog,
        searchQuery,
        setSearchQuery,
        selectedGenre,
        setSelectedGenre,
        selectedMedia,
        openMediaDetail,
        closeMediaDetail,
        selectedActor,
        isLoadingActor,
        openActorModal,
        closeActorModal,
        activeVideo,
        playMedia,
        closeVideoPlayer,
        activeTrailer,
        openTrailer,
        closeTrailer,
        shareModalData,
        openShareModal,
        closeShareModal,
        watchlist,
        toggleWatchlist,
        isInWatchlist,
        likedMediaIds,
        toggleLike,
        isLiked,
        watchHistory,
        saveWatchProgress,
        removeFromHistory,
        clearHistory,
        toasts,
        showToast,
        removeToast
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};

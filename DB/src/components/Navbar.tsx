import React, { useState, useEffect, useRef } from 'react';
import {
  Home,
  Film,
  Tv,
  Search,
  Bookmark,
  Compass,
  Target,
  Play,
  Bell,
  X,
  Plus,
  Star,
  Shuffle,
  User as UserIcon,
  Check,
  CheckCheck,
  Info,
  AlertTriangle,
  AlertCircle,
  Trash2,
  PartyPopper
} from 'lucide-react';
import { DublajBoxLogo } from './DublajBoxLogo';
import { UserAvatar } from './UserAvatar';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { getImageUrl } from '../services/api';

export const Navbar: React.FC<{ topShifted?: boolean }> = ({ topShifted }) => {
  const {
    activeTab,
    setActiveTab,
    setIsNotFound,
    mediaLibrary,
    searchQuery,
    setSearchQuery,
    openMediaDetail,
    playMedia
  } = useApp();

  const {
    currentUser,
    isAdmin,
    openAuthModal,
    openProfileModal,
    visibleNotifications,
    unreadNotifsCount,
    markAllNotificationsAsRead,
    markNotificationAsRead,
    clearVisibleNotifications
  } = useAuth();

  const [isScrolled, setIsScrolled] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  // Ultra lightweight non-blocking scroll effect
  useEffect(() => {
    let ticking = false;
    let lastScrolled = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScrolled = window.scrollY > 20;
          if (currentScrolled !== lastScrolled) {
            lastScrolled = currentScrolled;
            setIsScrolled(currentScrolled);
          }
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Keyboard shortcut for search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 100);
      }
      if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setShowNotifications(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Click outside search
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filtered search results
  const searchResults = React.useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase().trim();
    return mediaLibrary.allMedia.filter((m) =>
      m.title.toLowerCase().includes(q) ||
      m.genres.some((g) => g.name.toLowerCase().includes(q)) ||
      m.overview.toLowerCase().includes(q)
    );
  }, [searchQuery, mediaLibrary.allMedia]);

  const navItems = [
    { id: 'explore', label: 'Keşfet', icon: Compass },
    { id: 'movies', label: 'Filmler', icon: Film },
    { id: 'home', label: 'Ana Sayfa', icon: Home },
    { id: 'series', label: 'Diziler', icon: Tv },
    { id: 'watchlist', label: 'Listem', icon: Bookmark },
    { id: 'requests', label: 'İstek', icon: Target }
  ];

  return (
    <header
      className={`fixed ${topShifted ? 'top-9' : 'top-0'} left-0 right-0 z-40 transition-all duration-300 ${
        isScrolled
          ? 'glass-nav shadow-lg py-2'
          : 'bg-gradient-to-b from-black/80 via-black/30 to-transparent py-2.5 sm:py-3.5'
      }`}
    >
      <div className="max-w-7xl mx-auto px-2.5 sm:px-4 lg:px-6">
        <div className="flex items-center justify-between gap-1.5 sm:gap-3 relative">
          
          {/* Brand Logo */}
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <button
              onClick={() => {
                setActiveTab('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="cursor-pointer focus:outline-none flex items-center"
            >
              <DublajBoxLogo size="md" />
            </button>
          </div>

          {/* PC Navigation Pills (Compact, strictly Single-line, No Wrapping, Fits Any Split Screen) */}
          <nav className="hidden md:flex items-center gap-0.5 lg:gap-1 p-0.5 sm:p-1 rounded-full bg-white/5 border border-white/5 flex-shrink-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id as any);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`relative flex items-center gap-1 px-2.5 lg:px-3.5 py-1 lg:py-1.5 rounded-full text-[11px] lg:text-xs font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap flex-shrink-0 ${
                    isActive
                      ? 'bg-white text-black shadow-md'
                      : 'text-gray-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 flex-shrink-0 ${isActive ? 'text-black' : 'text-gray-400'}`} />
                  <span className="whitespace-nowrap select-none">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Search + Notification Bell + User Profile (Always 100% visible) */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            
            {/* Search Box / Dropdown */}
            <div ref={searchContainerRef} className="relative flex items-center flex-shrink-0">
              
              {/* Desktop Search Input (Compact, Expandable, Zero Overflow) */}
              <div
                className={`hidden sm:flex items-center transition-all duration-200 rounded-full ${
                  isSearchOpen
                    ? 'w-28 md:w-36 lg:w-44 bg-[#141722] border border-white/25 shadow-lg'
                    : 'w-20 md:w-28 lg:w-36 bg-white/5 hover:bg-white/10 border border-white/10'
                }`}
              >
                <button
                  onClick={() => {
                    setIsSearchOpen(true);
                    searchInputRef.current?.focus();
                  }}
                  className="p-1.5 sm:p-2 text-gray-400 hover:text-white focus:outline-none cursor-pointer flex-shrink-0"
                >
                  <Search className="w-3.5 h-3.5" />
                </button>

                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Ara..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setIsSearchOpen(true)}
                  className="w-full bg-transparent text-xs text-white placeholder-gray-400 focus:outline-none pr-2 py-1"
                />

                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="p-1 text-gray-400 hover:text-white flex-shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Mobile Search Icon Button */}
              <div className="sm:hidden flex-shrink-0">
                <button
                  onClick={() => {
                    setIsSearchOpen(true);
                    setTimeout(() => searchInputRef.current?.focus(), 100);
                  }}
                  className={`p-2 rounded-full border transition-all cursor-pointer ${
                    isSearchOpen
                      ? 'bg-red-600 text-white border-red-500 shadow-lg'
                      : 'bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border-white/10'
                  }`}
                  title="Ara"
                >
                  <Search className="w-4 h-4" />
                </button>
              </div>

              {/* Mobile Full-Width Slide-in Search Bar (Does NOT obscure profile button) */}
              {isSearchOpen && (
                <div className="sm:hidden fixed top-0 left-0 right-0 p-3 bg-[#090a0f]/95 backdrop-blur-xl border-b border-white/15 z-50 animate-in fade-in slide-in-from-top-3 duration-200 shadow-2xl">
                  <div className="flex items-center gap-2 max-w-lg mx-auto">
                    <div className="flex-1 flex items-center gap-2 p-1.5 rounded-full bg-[#141722] border border-white/20 shadow-inner">
                      <Search className="w-4 h-4 text-gray-400 ml-2.5 flex-shrink-0" />
                      <input
                        ref={searchInputRef}
                        type="text"
                        placeholder="Film veya dizi ara..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-transparent text-xs text-white placeholder-gray-400 focus:outline-none py-1"
                        autoFocus
                      />
                      {searchQuery && (
                        <button
                          onClick={() => setSearchQuery('')}
                          className="p-1 text-gray-400 hover:text-white flex-shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <button
                      onClick={() => {
                        setIsSearchOpen(false);
                        setSearchQuery('');
                      }}
                      className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/15 text-xs text-gray-200 font-bold flex-shrink-0 cursor-pointer"
                    >
                      Kapat
                    </button>
                  </div>
                </div>
              )}

              {/* Search Results Dropdown (Perfect Mobile Centering + Desktop Alignment) */}
              {isSearchOpen && searchQuery.trim().length > 0 && (
                <div className="fixed sm:absolute top-16 sm:top-full left-3 right-3 sm:left-auto sm:right-0 mt-0 sm:mt-2 w-auto sm:w-96 max-h-[75vh] sm:max-h-[70vh] overflow-y-auto glass-panel rounded-3xl shadow-2xl p-3 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
                    <span className="text-xs font-semibold text-gray-300 flex items-center gap-1.5">
                      <Search className="w-3 h-3 text-red-500" /> Arama Sonuçları
                    </span>
                    <span className="text-[11px] text-gray-400">
                      {searchResults.length} sonuç
                    </span>
                  </div>

                  {searchResults.length === 0 ? (
                    <div className="py-6 px-3 text-center space-y-3">
                      <div className="w-11 h-11 rounded-full bg-red-500/10 border border-red-500/25 text-red-400 flex items-center justify-center mx-auto shadow-lg shadow-red-950/30 animate-pulse">
                        <Search className="w-5 h-5" />
                      </div>
                      <div className="space-y-1">
                        <h5 className="text-xs font-bold text-white">
                          "{searchQuery}" bulunamadı
                        </h5>
                        <p className="text-[11px] text-gray-400 leading-snug">
                          Aradığınız yapım arşivimizde henüz yer almıyor olabilir.
                        </p>
                      </div>
                      <div className="pt-1 flex flex-col gap-1.5">
                        <button
                          onClick={() => {
                            setIsSearchOpen(false);
                            window.dispatchEvent(new CustomEvent('dbx:open-request-form', { detail: { query: searchQuery } }));
                          }}
                          className="w-full py-2 px-3 rounded-xl bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/40 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>İstek olarak gönder 👍</span>
                        </button>
                        <button
                          onClick={() => {
                            setIsSearchOpen(false);
                            if (mediaLibrary.allMedia.length > 0) {
                              const rand = mediaLibrary.allMedia[Math.floor(Math.random() * mediaLibrary.allMedia.length)];
                              openMediaDetail(rand);
                            }
                          }}
                          className="w-full py-1.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white text-[11px] font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <Shuffle className="w-3 h-3 text-amber-400" />
                          <span>🎲 Rastgele Bir Film Öner</span>
                        </button>
                        <button
                          onClick={() => {
                            setIsSearchOpen(false);
                            setIsNotFound(true, `/arama/${encodeURIComponent(searchQuery)}`);
                          }}
                          className="w-full py-1.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-gray-300 text-[10px] font-medium transition-all cursor-pointer"
                        >
                          404 Sinyal Kaybı Sayfası
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {searchResults.map((item) => (
                        <div
                          key={`${item.media_type}-${item.id}`}
                          onClick={() => {
                            openMediaDetail(item);
                            setIsSearchOpen(false);
                          }}
                          className="flex items-center gap-3 p-2 rounded-2xl hover:bg-white/10 transition-colors cursor-pointer group"
                        >
                          <img
                            src={getImageUrl(item.poster_path, 'w300')}
                            alt={item.title}
                            className="w-10 h-14 object-cover rounded-xl shadow flex-shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <h4 className="text-xs sm:text-sm font-semibold text-white truncate group-hover:text-red-400 transition-colors">
                              {item.title}
                            </h4>
                            <div className="flex items-center gap-2 text-[11px] text-gray-400 mt-0.5">
                              <span>{item.year || '2024'}</span>
                              <span>•</span>
                              <span className="flex items-center gap-0.5 text-amber-400 font-medium">
                                <Star className="w-3 h-3 fill-amber-400" />
                                {item.vote_average}
                              </span>
                              <span>•</span>
                              <span className="capitalize">{item.media_type === 'movie' ? 'Film' : 'Dizi'}</span>
                            </div>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              playMedia(item);
                              setIsSearchOpen(false);
                            }}
                            className="p-2 rounded-full bg-red-600/80 hover:bg-red-600 text-white transition-all cursor-pointer flex-shrink-0"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Notification Bell & Live Broadcast Dropdown (Visible for regular users & guests only, NOT for Admin) */}
            {!isAdmin && (
              <div ref={notifRef} className="relative flex-shrink-0">
                <button
                  onClick={() => {
                    setShowNotifications((v) => !v);
                  }}
                  className="p-2 rounded-full bg-white/5 hover:bg-white/15 text-gray-300 hover:text-white border border-white/10 relative transition-all cursor-pointer flex items-center justify-center"
                  title="Bildirimler"
                >
                  <Bell className="w-4 h-4" />
                  {unreadNotifsCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-[#090a0f] animate-pulse">
                      {unreadNotifsCount > 9 ? '9+' : unreadNotifsCount}
                    </span>
                  )}
                </button>

                {showNotifications && (
                  <div
                    className="fixed sm:absolute left-2 right-2 sm:left-auto sm:right-0 top-16 sm:top-full sm:mt-2.5 w-auto sm:w-[22rem] md:w-[26rem] sm:max-w-[min(420px,calc(100vw-16px))] max-w-none glass-panel bg-[#0e1018] rounded-3xl shadow-2xl p-3 sm:p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-150 border border-white/15"
                    style={{ WebkitBackdropFilter: 'blur(8px)', backdropFilter: 'blur(8px)' }}
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-white/10 gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <Bell className="w-3.5 h-3.5 text-red-500" />
                        <span className="text-xs font-bold text-white">Bildirimler</span>
                        {unreadNotifsCount > 0 && (
                          <span className="ml-1 px-1.5 py-0.5 rounded-full bg-red-500/20 text-red-300 text-[9px] font-bold border border-red-500/30">
                            {unreadNotifsCount} yeni
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 flex-wrap justify-end">
                        {visibleNotifications.length > 0 && (
                          <>
                            <button
                              onClick={markAllNotificationsAsRead}
                              className="text-[10px] text-blue-300 hover:text-blue-200 font-semibold cursor-pointer flex items-center gap-1 px-1.5 py-1 rounded-md hover:bg-white/5"
                              title="Tümünü okundu işaretle"
                            >
                              <CheckCheck className="w-3 h-3" />
                              Tümünü okundu
                            </button>
                            <span className="text-white/15">|</span>
                            <button
                              onClick={clearVisibleNotifications}
                              className="text-[10px] text-gray-400 hover:text-white font-semibold cursor-pointer flex items-center gap-1 px-1.5 py-1 rounded-md hover:bg-white/5"
                              title="Tümünü temizle"
                            >
                              <Trash2 className="w-3 h-3" />
                              Temizle
                            </button>
                            <span className="text-white/15">|</span>
                          </>
                        )}
                        <button
                          onClick={() => setShowNotifications(false)}
                          className="text-[10px] text-gray-400 hover:text-white font-medium cursor-pointer px-1.5 py-1 rounded-md hover:bg-white/5"
                        >
                          Kapat
                        </button>
                      </div>
                    </div>

                    {/* List */}
                    {visibleNotifications.length === 0 ? (
                      <div className="py-8 px-3 text-center space-y-2">
                        <div className="w-11 h-11 rounded-full bg-white/5 border border-white/10 text-gray-400 flex items-center justify-center mx-auto">
                          <Bell className="w-5 h-5" />
                        </div>
                        <div className="space-y-0.5">
                          <h5 className="text-xs font-bold text-white">Henüz bildirim yok</h5>
                          <p className="text-[11px] text-gray-400 leading-snug">
                            Yeni duyurular ve kişisel bildirimler buraya gelecek.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-80 overflow-y-auto pr-0.5 custom-scrollbar">
                        {visibleNotifications.map((notif) => {
                          // `visibleNotifications` artık yalnızca okunmamış bildirimleri içeriyor
                          // (AuthContext içindeki filter), dolayısıyla bu kart her zaman
                          // okunmamış bir bildirimi temsil eder.
                          const isPersonal = Boolean(notif.target_uid);
                          const isRequestDone = (notif.tag || '').toLowerCase().includes('istek tamamlandı');

                          // Tip'e göre ikon ve renk seçimi
                          let TypeIcon: React.ComponentType<{ className?: string }> = Info;
                          let iconWrapCls = 'bg-blue-500/20 text-blue-300 border-blue-500/30';
                          if (notif.type === 'success') {
                            TypeIcon = Check;
                            iconWrapCls = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
                          } else if (notif.type === 'warning') {
                            TypeIcon = AlertTriangle;
                            iconWrapCls = 'bg-amber-500/20 text-amber-300 border-amber-500/30';
                          } else if (notif.type === 'alert') {
                            TypeIcon = AlertCircle;
                            iconWrapCls = 'bg-red-500/20 text-red-300 border-red-500/30';
                          } else {
                            TypeIcon = Info;
                            iconWrapCls = 'bg-blue-500/20 text-blue-300 border-blue-500/30';
                          }

                          // Tag renkleri
                          const tagText = notif.tag || 'Duyuru';
                          const tagCls = isRequestDone
                            ? 'bg-emerald-500/25 text-emerald-300 border-emerald-500/40'
                            : tagText.toLowerCase().includes('film') || tagText.toLowerCase().includes('dizi')
                            ? 'bg-red-500/20 text-red-400 border-red-500/30'
                            : tagText.toLowerCase().includes('sistem')
                            ? 'bg-sky-500/20 text-sky-300 border-sky-500/30'
                            : 'bg-amber-500/20 text-amber-300 border-amber-500/30';

                          // Kart vurgusu
                          const cardCls = isRequestDone
                            ? 'bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent border-emerald-400/40 shadow-[0_0_0_1px_rgba(16,185,129,0.25),0_8px_30px_rgba(16,185,129,0.18)] hover:from-emerald-500/15'
                            : 'bg-white/5 border-white/10 hover:bg-white/10';

                          return (
                            <div
                              key={notif.id}
                              role="button"
                              tabIndex={0}
                              onClick={() => markNotificationAsRead(notif.id)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  markNotificationAsRead(notif.id);
                                }
                              }}
                              className={`relative p-3 rounded-2xl border ${cardCls} transition-all cursor-pointer group`}
                            >
                              {/* Kişisel bildirim sol şerit */}
                              {isPersonal && (
                                <div className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-emerald-400 to-emerald-500" />
                              )}

                              <div className="flex items-start gap-2.5">
                                {/* Tip ikonu */}
                                <div className={`flex-shrink-0 w-8 h-8 rounded-xl border flex items-center justify-center ${iconWrapCls}`}>
                                  <TypeIcon className="w-4 h-4" />
                                </div>

                                <div className="flex-1 min-w-0 space-y-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-bold truncate text-white flex items-center gap-1.5">
                                      {isRequestDone && <PartyPopper className="w-3.5 h-3.5 text-emerald-300 flex-shrink-0" />}
                                      <span className="truncate">{notif.title}</span>
                                    </span>
                                    {tagText && (
                                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase flex-shrink-0 border ${tagCls}`}>
                                        {tagText}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] leading-relaxed text-gray-200">
                                    {notif.message}
                                  </p>
                                  <div className="flex items-center justify-between pt-0.5">
                                    <span className="text-[9px] text-gray-500">
                                      {notif.createdAt}
                                    </span>
                                    <span className="text-[9px] text-emerald-300 font-semibold flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                      <Check className="w-3 h-3" />
                                      Okundu işaretle & gizle
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Okunmamış nokta */}
                              <span className="absolute top-3 right-3 w-2 h-2 rounded-full bg-red-500 ring-2 ring-[#0e1018]" />
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Profile / Auth Button (Compact Circle, Zero Layout Overflow) */}
            <div className="flex-shrink-0">
              {currentUser ? (
                <button
                  onClick={openProfileModal}
                  className="p-1 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 transition-all cursor-pointer group flex items-center justify-center"
                  title="Profilim"
                >
                  <UserAvatar avatar={currentUser.avatar} size="xs" className="ring-1 ring-amber-500/40" />
                </button>
              ) : (
                <button
                  onClick={() => openAuthModal('login')}
                  className="p-2 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 text-gray-300 hover:text-white transition-all cursor-pointer group flex items-center justify-center"
                  title="Profil / Giriş Yap & Kayıt Ol"
                >
                  <UserIcon className="w-4 h-4 text-gray-300 group-hover:text-white group-hover:scale-105 transition-transform" />
                </button>
              )}
            </div>

          </div>

        </div>
      </div>
    </header>
  );
};

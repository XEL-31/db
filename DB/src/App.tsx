import React, { useState, useMemo } from 'react';
import { useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { HeroBanner } from './components/HeroBanner';
import { MediaSlider } from './components/MediaSlider';
import { ExploreView } from './components/ExploreView';
import { MoviesView } from './components/MoviesView';
import { SeriesView } from './components/SeriesView';
import { WatchlistView } from './components/WatchlistView';
import { RequestsView } from './components/RequestsView';
import { VideoPlayer } from './components/VideoPlayer';
import { MediaDetailModal } from './components/MediaDetailModal';
import { ActorModal } from './components/ActorModal';
import { TrailerModal } from './components/TrailerModal';
import { ShareModal } from './components/ShareModal';
import { AuthModal } from './components/AuthModal';
import { ProfileModal } from './components/ProfileModal';
import { NotFoundView } from './components/NotFoundView';
import { ToastContainer } from './components/Toast';
import { PersonalNotificationToast } from './components/PersonalNotificationToast';
import { AnnouncementBar } from './components/AnnouncementBar';
import { useAnnouncementBar } from './hooks/useAnnouncementBar';
import { Footer } from './components/Footer';
import {
  Flame,
  Star,
  Tv,
  Film,
  Sparkles,
  Zap,
  Layers
} from 'lucide-react';

export const MainContent: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    activeVideo,
    isNotFound,
    notFoundPath,
    goHome,
    mediaLibrary,
    isLoadingCatalog
  } = useApp();

  const {
    data: announcementBar,
    visible: announcementVisible,
    dismiss: dismissAnnouncement
  } = useAnnouncementBar();

  const [homeGenreFilter, setHomeGenreFilter] = useState<string>('all');

  // 1. Curated Top Spotlight for Hero Banner (Top 5 highest quality blockbusters with backdrops)
  const heroSpotlightItems = useMemo(() => {
    if (!mediaLibrary.allMedia.length) return [];
    return [...mediaLibrary.allMedia]
      .filter((m) => m.backdrop_path)
      .sort((a, b) => {
        const scoreA = (a.vote_average || 0) * 10 + (a.vote_count ? Math.min(a.vote_count, 1000) / 100 : 0);
        const scoreB = (b.vote_average || 0) * 10 + (b.vote_count ? Math.min(b.vote_count, 1000) / 100 : 0);
        return scoreB - scoreA;
      })
      .slice(0, 5);
  }, [mediaLibrary.allMedia]);

  // 2. Action & Adventure Collection (real genre matching)
  const actionCollection = useMemo(() => {
    return mediaLibrary.allMedia.filter(
      (m) =>
        m.genres.some((g) => g.id === 28 || g.id === 12) ||
        m.title.toLowerCase().includes('hızlı') ||
        m.title.toLowerCase().includes('iron') ||
        m.title.toLowerCase().includes('transformer') ||
        m.title.toLowerCase().includes('venom') ||
        m.title.toLowerCase().includes('thor') ||
        m.title.toLowerCase().includes('supergirl')
    ).sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
  }, [mediaLibrary.allMedia]);

  // 3. Animation & Family & Sci-Fi Collection (real genre matching)
  const animationFamilyCollection = useMemo(() => {
    return mediaLibrary.allMedia.filter(
      (m) =>
        m.genres.some((g) => g.id === 16 || g.id === 10751 || g.id === 14 || g.id === 878) ||
        m.media_type === 'tv' ||
        m.title.toLowerCase().includes('örümcek') ||
        m.title.toLowerCase().includes('esrarengiz')
    ).sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
  }, [mediaLibrary.allMedia]);

  // 4. Top Rated Masterpieces
  const topRatedCollection = useMemo(() => {
    return [...mediaLibrary.allMedia].sort(
      (a, b) => (b.vote_average || 0) - (a.vote_average || 0)
    );
  }, [mediaLibrary.allMedia]);

  // 5. Filtered list based on home filter chip
  const filteredHomeItems = useMemo(() => {
    if (homeGenreFilter === 'movies') return mediaLibrary.movies;
    if (homeGenreFilter === 'series') return mediaLibrary.series;
    if (homeGenreFilter === 'action') return actionCollection;
    if (homeGenreFilter === 'animation') return animationFamilyCollection;
    return mediaLibrary.allMedia;
  }, [homeGenreFilter, mediaLibrary.allMedia, mediaLibrary.movies, mediaLibrary.series, actionCollection, animationFamilyCollection]);

  return (
    <main className="min-h-screen bg-[#090a0f] text-white">
      {/* Toast System */}
      <ToastContainer />

      {/* Kişiye özel yeni bildirim geldiğinde görünen özel toast */}
      <PersonalNotificationToast />

      {/* Live Announcement Bar (Firestore settings/announcement_bar — read-only) */}
      {announcementVisible && announcementBar && (
        <AnnouncementBar data={announcementBar} onDismiss={dismissAnnouncement} />
      )}

      {/* Top Navbar */}
      <Navbar topShifted={announcementVisible} />

      {/* 404 Sayfa Bulunamadı Görünümü (Yanlış Link / Geçersiz Adres) */}
      {isNotFound ? (
        <NotFoundView currentPath={notFoundPath} onGoHome={goHome} />
      ) : (
        <>
          {/* Dynamic Tab Views */}
          {activeTab === 'explore' && <ExploreView />}

          {activeTab === 'watchlist' && <WatchlistView />}

          {activeTab === 'movies' && <MoviesView />}

          {activeTab === 'series' && <SeriesView />}
          {activeTab === 'requests' && <RequestsView />}

          {activeTab === 'home' && (
            <div className="space-y-4 sm:space-y-6 pb-20">
              
              {/* Main Hero Spotlight Carousel (Strictly 4-5 Curated Flagships) */}
              <HeroBanner items={heroSpotlightItems} />

              {/* Home Quick Category Filter Pills */}
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {[
                    { id: 'all', label: 'Tüm Yayınlar', icon: Layers },
                    { id: 'movies', label: 'Sinema Filmleri', icon: Film },
                    { id: 'series', label: 'TV Dizileri', icon: Tv },
                    { id: 'action', label: 'Aksiyon & Macera', icon: Zap },
                    { id: 'animation', label: 'Animasyon & Aile', icon: Sparkles }
                  ].map((chip) => {
                    const isSelected = homeGenreFilter === chip.id;
                    return (
                      <button
                        key={chip.id}
                        onClick={() => setHomeGenreFilter(chip.id)}
                        className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-white text-black shadow-md'
                            : 'bg-white/5 hover:bg-white/10 text-gray-300 border border-white/5'
                        }`}
                      >
                        {chip.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dynamic Filtered Home Slider */}
              {homeGenreFilter !== 'all' ? (
                <MediaSlider
                  title={
                    homeGenreFilter === 'movies' ? 'Dublajlı Sinema Filmleri' :
                    homeGenreFilter === 'series' ? 'Dublajlı TV Dizileri' :
                    homeGenreFilter === 'action' ? 'Aksiyon & Macera' : 'Animasyon & Aile'
                  }
                  subtitle="Seçilen kategoriye ait tüm Türkçe dublaj yapımlar"
                  icon={
                    homeGenreFilter === 'movies' ? Film :
                    homeGenreFilter === 'series' ? Tv :
                    homeGenreFilter === 'action' ? Zap : Sparkles
                  }
                  items={filteredHomeItems}
                  isLoading={isLoadingCatalog}
                />
              ) : (
                <>
                  {/* 1. Trending Section */}
                  <MediaSlider
                    title="Haftanın Öne Çıkan Yapımları"
                    subtitle="En popüler Türkçe dublaj filmleri ve dizileri hemen izleyin"
                    icon={Flame}
                    items={heroSpotlightItems}
                    isLoading={isLoadingCatalog}
                    onSeeAll={() => setActiveTab('explore')}
                  />

                  {/* 2. Popular Movies */}
                  <MediaSlider
                    title="Popüler Sinema Filmleri"
                    subtitle="Hızlı ve Öfkeli, Iron Man, Transformers, Örümcek Adam vb."
                    icon={Film}
                    items={mediaLibrary.movies}
                    isLoading={isLoadingCatalog}
                    onSeeAll={() => setActiveTab('movies')}
                  />

                  {/* 3. Popular Series */}
                  <MediaSlider
                    title="Popüler TV Dizileri"
                    subtitle="Esrarengiz Kasaba (Gravity Falls) ve tüm sezon bölümleri"
                    icon={Tv}
                    items={mediaLibrary.series}
                    isLoading={isLoadingCatalog}
                    onSeeAll={() => setActiveTab('series')}
                  />

                  {/* 4. Action & Adrenaline */}
                  <MediaSlider
                    title="Aksiyon & Adrenalin"
                    subtitle="Temponun hiç düşmediği soluksuz sahneler"
                    icon={Zap}
                    items={actionCollection}
                    isLoading={isLoadingCatalog}
                  />

                  {/* 5. Animation & Superheroes */}
                  <MediaSlider
                    title="Animasyon & Fantastik Dünyalar"
                    subtitle="Büyüleyici görsel animasyonlar ve aile maceraları"
                    icon={Sparkles}
                    items={animationFamilyCollection}
                    isLoading={isLoadingCatalog}
                  />

                  {/* 6. Top Rated */}
                  <MediaSlider
                    title="En Yüksek Puan Alan Başyapıtlar"
                    subtitle="En sevilen kült yapımlar ve yüksek puanlı içerikler"
                    icon={Star}
                    items={topRatedCollection}
                    isLoading={isLoadingCatalog}
                  />
                </>
              )}
            </div>
          )}
        </>
      )}

      {/* Footer */}
      <Footer />

      {/* Mobile Bottom Navigation Bar */}
      <MobileBottomNav />

      {/* Video Player Modal (Strictly isolated by unique key so previous video state NEVER persists) */}
      {activeVideo && (
        <VideoPlayer
          key={`${activeVideo.media.tmdb_id}_${activeVideo.isSeries ? `${activeVideo.seasonKey || activeVideo.seasonNumber}_${activeVideo.episodeNumber}` : 'movie'}_${activeVideo.videoUrl}`}
        />
      )}

      {/* Media Detail Modal */}
      <MediaDetailModal />

      {/* Actor Modal */}
      <ActorModal />

      {/* Trailer Modal */}
      <TrailerModal />

      {/* Real Share Modal */}
      <ShareModal />

      {/* Auth and Profile Modals */}
      <AuthModal />
      <ProfileModal />
    </main>
  );
};

export default function App() {
  return <MainContent />;
}

import React, { useState, useMemo } from 'react';
import {
  Film,
  Zap,
  Star,
  Shield,
  Clock,
  Flame,
  LayoutGrid,
  Layers,
  Ghost
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { HeroBanner } from './HeroBanner';
import { MediaSlider } from './MediaSlider';
import { MediaCard } from './MediaCard';

export const MoviesView: React.FC = () => {
  const { mediaLibrary, isLoadingCatalog } = useApp();

  const [movieFilter, setMovieFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'sliders' | 'grid'>('sliders');

  const allMovies = mediaLibrary.movies;

  // 1. Curated Top Spotlight for Hero Banner
  const heroSpotlightMovies = useMemo(() => {
    if (!allMovies.length) return [];
    return [...allMovies]
      .filter((m) => m.backdrop_path)
      .sort((a, b) => {
        const scoreA = (a.vote_average || 0) * 10 + (a.vote_count ? Math.min(a.vote_count, 1000) / 100 : 0);
        const scoreB = (b.vote_average || 0) * 10 + (b.vote_count ? Math.min(b.vote_count, 1000) / 100 : 0);
        return scoreB - scoreA;
      })
      .slice(0, 5);
  }, [allMovies]);

  // 2. Marvel & Superheroes Collection
  const marvelCollection = useMemo(() => {
    return allMovies.filter((m) => {
      const t = m.title.toLowerCase();
      return (
        t.includes('iron') ||
        t.includes('demir adam') ||
        t.includes('thor') ||
        t.includes('yenilmezler') ||
        t.includes('avengers') ||
        t.includes('örümcek') ||
        t.includes('spider') ||
        t.includes('ant-man') ||
        t.includes('venom') ||
        t.includes('shang-chi') ||
        t.includes('supergirl') ||
        t.includes('thunderbolts')
      );
    }).sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
  }, [allMovies]);

  // 3. Action, Speed & Adrenaline Collection
  const actionCollection = useMemo(() => {
    return allMovies.filter((m) => {
      const t = m.title.toLowerCase();
      return (
        m.genres.some((g) => g.id === 28 || g.id === 12) ||
        t.includes('hızlı') ||
        t.includes('transformer') ||
        t.includes('shang-chi') ||
        t.includes('supergirl')
      );
    }).sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
  }, [allMovies]);

  // 4. Horror, Mystery & Scream Collection
  const horrorCollection = useMemo(() => {
    return allMovies.filter((m) => {
      const t = m.title.toLowerCase();
      return (
        m.genres.some((g) => g.id === 27 || g.id === 53 || g.id === 9648) ||
        t.includes('çığlık') ||
        t.includes('scream') ||
        t.includes('saplantı') ||
        t.includes('venom')
      );
    }).sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
  }, [allMovies]);

  // 5. Newest Added / Recent Releases
  const newestCollection = useMemo(() => {
    return [...allMovies].sort((a, b) => {
      const timeA = a.added_at ? new Date(a.added_at).getTime() : 0;
      const timeB = b.added_at ? new Date(b.added_at).getTime() : 0;
      if (timeA && timeB && timeA !== timeB) return timeB - timeA;
      return (parseInt(b.year) || 0) - (parseInt(a.year) || 0);
    });
  }, [allMovies]);

  // 6. Top Rated Masterpieces (> 7.0)
  const topRatedCollection = useMemo(() => {
    return [...allMovies].sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
  }, [allMovies]);

  // Filtered list based on active filter chip
  const filteredMovies = useMemo(() => {
    if (movieFilter === 'marvel') return marvelCollection;
    if (movieFilter === 'action') return actionCollection;
    if (movieFilter === 'horror') return horrorCollection;
    if (movieFilter === 'newest') return newestCollection;
    if (movieFilter === 'top') return topRatedCollection;
    return allMovies;
  }, [movieFilter, allMovies, marvelCollection, actionCollection, horrorCollection, newestCollection, topRatedCollection]);

  const filterChips = [
    { id: 'all', label: 'Tüm Filmler', icon: Film, count: allMovies.length },
    { id: 'marvel', label: 'Marvel & Süper Kahramanlar', icon: Shield, count: marvelCollection.length },
    { id: 'action', label: 'Aksiyon & Hız', icon: Zap, count: actionCollection.length },
    { id: 'horror', label: 'Korku & Çığlık Serisi', icon: Ghost, count: horrorCollection.length },
    { id: 'newest', label: 'Son Eklenenler', icon: Clock, count: newestCollection.length },
    { id: 'top', label: 'En Yüksek Puanlılar', icon: Star, count: topRatedCollection.length }
  ];

  return (
    <div className="space-y-6 pb-24">
      
      {/* 1. Hero Spotlight Carousel */}
      <HeroBanner items={heroSpotlightMovies} />

      {/* 2. Controls Bar: Filter Chips + View Mode Switcher */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-white/5">
          
          {/* Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {filterChips.map((chip) => {
              const Icon = chip.icon;
              const isSelected = movieFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  onClick={() => setMovieFilter(chip.id)}
                  className={`flex-shrink-0 px-3.5 sm:px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-white text-black shadow-md scale-105'
                      : 'bg-white/5 hover:bg-white/10 text-gray-300 border border-white/5'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-black' : 'text-red-400'}`} />
                  <span>{chip.label}</span>
                  <span className={`text-[10px] opacity-75 ml-0.5 ${isSelected ? 'text-black' : 'text-gray-400'}`}>
                    ({chip.count})
                  </span>
                </button>
              );
            })}
          </div>

          {/* View Mode Toggle: Sliders vs Grid */}
          <div className="flex items-center gap-1 bg-white/5 p-1 rounded-full border border-white/10 self-end sm:self-auto flex-shrink-0">
            <button
              onClick={() => setViewMode('sliders')}
              className={`p-1.5 px-3 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'sliders' ? 'bg-white text-black shadow font-bold' : 'text-gray-400 hover:text-white'
              }`}
              title="Vitrin Görünümü"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Vitrin</span>
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 px-3 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'grid' ? 'bg-white text-black shadow font-bold' : 'text-gray-400 hover:text-white'
              }`}
              title="Izgara Liste Görünümü"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Izgara ({filteredMovies.length})</span>
            </button>
          </div>

        </div>
      </div>

      {/* 3. Main Content: Sliders Showcase OR Grid View */}
      {viewMode === 'grid' || movieFilter !== 'all' ? (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                <Film className="w-5 h-5 text-red-500" />
                <span>
                  {movieFilter === 'marvel' ? 'Marvel & Süper Kahraman Filmleri' :
                   movieFilter === 'action' ? 'Aksiyon, Hız & Macera Filmleri' :
                   movieFilter === 'horror' ? 'Korku, Gizem & Çığlık Serisi' :
                   movieFilter === 'newest' ? 'Son Eklenen Sinema Filmleri' :
                   movieFilter === 'top' ? 'En Yüksek Puanlı Başyapıtlar' :
                   'Tüm Sinema Filmleri Arşivi'}
                </span>
              </h2>
              <p className="text-xs text-gray-400">
                Toplam <strong className="text-white">{filteredMovies.length}</strong> film listeleniyor
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
            {filteredMovies.map((movie) => (
              <MediaCard key={`movie-grid-${movie.tmdb_id}`} media={movie} />
            ))}
          </div>
        </div>
      ) : (
        /* Full Rich Sliders Showcase Mode */
        <div className="space-y-6">
          
          {/* 1. Trending Popular Blockbusters */}
          <MediaSlider
            title="Popüler Sinema Filmleri"
            subtitle="Sinemaseverlerin en çok izlediği öne çıkan başyapıtlar"
            icon={Flame}
            items={heroSpotlightMovies}
            isLoading={isLoadingCatalog}
          />

          {/* 2. Latest Added Movies (Supergirl, Scream 7, Venom 3, Obsession...) */}
          <MediaSlider
            title="Son Eklenen Sinema Filmleri"
            subtitle="Arşive en son eklenen en yeni vizyon filmleri"
            icon={Clock}
            items={newestCollection}
            isLoading={isLoadingCatalog}
          />

          {/* 3. Marvel & Superhero Universe */}
          <MediaSlider
            title="Marvel & Süper Kahraman Evreni"
            subtitle="Iron Man, Thor, Yenilmezler, Örümcek Adam, Venom, Ant-Man ve Supergirl"
            icon={Shield}
            items={marvelCollection}
            isLoading={isLoadingCatalog}
          />

          {/* 4. Action & Speed */}
          <MediaSlider
            title="Aksiyon, Hız & Adrenalin"
            subtitle="Hızlı ve Öfkeli, Transformers, Shang-Chi ve soluksuz maceralar"
            icon={Zap}
            items={actionCollection}
            isLoading={isLoadingCatalog}
          />

          {/* 5. Horror, Mystery & Scream Saga */}
          <MediaSlider
            title="Korku, Gizem & Çığlık (Scream) Serisi"
            subtitle="Çığlık serisinin tüm filmleri, Saplantı ve gerilim dolu geceler"
            icon={Ghost}
            items={horrorCollection}
            isLoading={isLoadingCatalog}
          />

          {/* 6. Top Rated Masterpieces */}
          <MediaSlider
            title="En Yüksek Puan Alan Başyapıtlar"
            subtitle="IMDb ve TMDB puanı 7.5 üzeri unutulmaz kült yapımlar"
            icon={Star}
            items={topRatedCollection}
            isLoading={isLoadingCatalog}
          />

        </div>
      )}

    </div>
  );
};

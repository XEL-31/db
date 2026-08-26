import React, { useState, useMemo } from 'react';
import {
  Tv,
  Sparkles,
  Star,
  Flame,
  LayoutGrid,
  Layers,

} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { HeroBanner } from './HeroBanner';
import { MediaSlider } from './MediaSlider';
import { MediaCard } from './MediaCard';

export const SeriesView: React.FC = () => {
  const { mediaLibrary, isLoadingCatalog } = useApp();

  const [seriesFilter, setSeriesFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'sliders' | 'grid'>('sliders');

  const allSeries = mediaLibrary.series;

  // 1. Animation & Family & Mystery Series
  const animationMysterySeries = useMemo(() => {
    return allSeries.filter((s) => {
      const t = s.title.toLowerCase();
      return (
        s.genres.some((g) => g.id === 16 || g.id === 10751 || g.id === 9648 || g.id === 14) ||
        t.includes('esrarengiz') ||
        t.includes('gravity')
      );
    });
  }, [allSeries]);

  // 2. Top Rated Series
  const topRatedSeries = useMemo(() => {
    return [...allSeries].sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
  }, [allSeries]);

  // Filtered list based on filter pill
  const filteredSeries = useMemo(() => {
    if (seriesFilter === 'animation') return animationMysterySeries;
    if (seriesFilter === 'top') return topRatedSeries;
    return allSeries;
  }, [seriesFilter, allSeries, animationMysterySeries, topRatedSeries]);

  const filterChips = [
    { id: 'all', label: 'Tüm Diziler', icon: Tv, count: allSeries.length },
    { id: 'animation', label: 'Animasyon & Gizem', icon: Sparkles, count: animationMysterySeries.length },
    { id: 'top', label: 'En Yüksek Puanlılar', icon: Star, count: topRatedSeries.length }
  ];

  return (
    <div className="space-y-6 pb-24">
      
      {/* 1. Hero Spotlight Banner */}
      <HeroBanner items={allSeries} />

      {/* 2. Controls Bar: Filter Chips + View Mode Switcher */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-white/5">
          
          {/* Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {filterChips.map((chip) => {
              const Icon = chip.icon;
              const isSelected = seriesFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  onClick={() => setSeriesFilter(chip.id)}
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
              <span>Izgara ({filteredSeries.length})</span>
            </button>
          </div>

        </div>
      </div>

      {/* 3. Main Content: Sliders Showcase OR Grid View */}
      {viewMode === 'grid' || seriesFilter !== 'all' ? (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                <Tv className="w-5 h-5 text-red-500" />
                <span>
                  {seriesFilter === 'animation' ? 'Animasyon & Gizem Dizileri' :
                   seriesFilter === 'top' ? 'En Yüksek Puanlı TV Dizileri' :
                   'Tüm TV Dizileri Arşivi'}
                </span>
              </h2>
              <p className="text-xs text-gray-400">
                Toplam <strong className="text-white">{filteredSeries.length}</strong> dizi listeleniyor
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
            {filteredSeries.map((series) => (
              <MediaCard key={`series-grid-${series.tmdb_id}`} media={series} />
            ))}
          </div>
        </div>
      ) : (
        /* Full Rich Sliders Showcase Mode */
        <div className="space-y-6">
          
          {/* 1. Popular Series Slider */}
          <MediaSlider
            title="Popüler TV Dizileri"
            subtitle="Tüm sezon ve bölümleriyle hemen izlenebilir popüler diziler"
            icon={Flame}
            items={allSeries}
            isLoading={isLoadingCatalog}
          />

          {/* 2. Animation & Mystery World */}
          <MediaSlider
            title="Animasyon & Gizem Dünyası"
            subtitle="Esrarengiz Kasaba ve tüm sezon bölümleri"
            icon={Sparkles}
            items={animationMysterySeries}
            isLoading={isLoadingCatalog}
          />

          {/* 3. Top Rated Series */}
          <MediaSlider
            title="En Yüksek Puan Alan Başyapıt Diziler"
            subtitle="İzleyicilerin en çok beğendiği yüksek puanlı diziler"
            icon={Star}
            items={topRatedSeries}
            isLoading={isLoadingCatalog}
          />

        </div>
      )}

    </div>
  );
};

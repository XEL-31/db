import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Play,
  Info,
  Plus,
  Check,
  Star,
  ChevronLeft,
  ChevronRight,
  Film
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { UnifiedMedia } from '../types';
import { getBackdropUrl } from '../services/api';

interface HeroBannerProps {
  items: UnifiedMedia[];
}

export const HeroBanner: React.FC<HeroBannerProps> = React.memo(({ items }) => {
  const {
    playMedia,
    openMediaDetail,
    openTrailer,
    toggleWatchlist,
    isInWatchlist
  } = useApp();

  // Curate to max 5 spotlight titles to keep the DOM light and ultra-responsive
  const curatedItems = useMemo(() => {
    if (!items || items.length === 0) return [];
    // Prioritize high-rated and flagship blockbusters
    const sorted = [...items].sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
    return sorted.slice(0, 5);
  }, [items]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  // Auto slide every 6.5s
  useEffect(() => {
    if (curatedItems.length <= 1 || isPaused) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % curatedItems.length);
    }, 6500);

    return () => clearInterval(interval);
  }, [curatedItems.length, isPaused]);

  if (curatedItems.length === 0) {
    return (
      <div className="relative w-full h-[65vh] sm:h-[75vh] lg:h-[85vh] bg-[#0c0e14] skeleton animate-pulse" />
    );
  }

  const currentItem = curatedItems[currentIndex] || curatedItems[0];
  const inList = isInWatchlist(currentItem.tmdb_id);

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + curatedItems.length) % curatedItems.length);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % curatedItems.length);
  };

  // Touch Swipe handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartX.current - touchEndX;

    if (Math.abs(diff) > 45) {
      if (diff > 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }
    touchStartX.current = null;
  };

  const hasTrailer = currentItem.videos?.results && currentItem.videos.results.length > 0;
  const trailerKey = hasTrailer
    ? currentItem.videos?.results.find((v) => v.type === 'Trailer' && v.site === 'YouTube')?.key ||
      currentItem.videos?.results[0]?.key
    : null;

  return (
    <div
      className="relative w-full h-[70vh] sm:h-[80vh] lg:h-[88vh] overflow-hidden select-none bg-[#090a0f] transform-gpu contain-paint"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Background Backdrops (Only render active & adjacent to keep memory tiny) */}
      {curatedItems.map((item, idx) => {
        const isCurrent = idx === currentIndex;
        // Only render image if active or adjacent
        const isNear = Math.abs(idx - currentIndex) <= 1 || (currentIndex === 0 && idx === curatedItems.length - 1);
        if (!isNear && !isCurrent) return null;

        return (
          <div
            key={`hero-bg-${item.id || item.tmdb_id}-${idx}`}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out will-change-transform ${
              isCurrent ? 'opacity-100 scale-100' : 'opacity-0 scale-105 pointer-events-none'
            }`}
            style={{ transition: 'opacity 1s cubic-bezier(0.4, 0, 0.2, 1)' }}
          >
            <img
              src={getBackdropUrl(item.backdrop_path)}
              alt={item.title}
              loading={idx === 0 ? 'eager' : 'lazy'}
              decoding="async"
              className="w-full h-full object-cover object-center lg:object-top"
            />
            {/* Natural cinematic overlays */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#090a0f] via-[#090a0f]/40 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#090a0f] via-[#090a0f]/60 to-transparent lg:w-3/4" />
          </div>
        );
      })}

      {/* Hero Content Overlay */}
      <div className="relative z-10 max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex flex-col justify-end pb-16 sm:pb-20 lg:pb-24">
        <div className="max-w-2xl space-y-3 sm:space-y-4 animate-in fade-in slide-in-from-bottom-6 duration-500">
          
          {/* Subtle Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs font-semibold text-white shadow-sm">
              <span>Öne Çıkan</span>
            </span>

            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-xs font-semibold text-amber-400">
              <Star className="w-3 h-3 fill-amber-400" />
              <span>{currentItem.vote_average}</span>
              <span className="text-gray-400 text-[10px]">TMDB</span>
            </div>

            <span className="px-2.5 py-1 rounded-full bg-white/5 backdrop-blur-md border border-white/10 text-xs font-medium text-gray-300">
              {currentItem.year || '2024'}
            </span>

            <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-gray-300">
              {currentItem.media_type === 'tv' ? 'Dizi' : 'Film'}
            </span>
          </div>

          {/* Title */}
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-white font-display tracking-tight leading-[1.1] drop-shadow-xl">
            {currentItem.title}
          </h1>

          {/* Genre chips */}
          {currentItem.genres && currentItem.genres.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-gray-300">
              {currentItem.genres.slice(0, 3).map((g) => (
                <span
                  key={g.id}
                  className="px-3 py-0.5 rounded-full bg-white/5 backdrop-blur-sm border border-white/10 text-xs"
                >
                  {g.name}
                </span>
              ))}
            </div>
          )}

          {/* Overview text */}
          <p className="text-xs sm:text-sm md:text-base text-gray-300 line-clamp-2 sm:line-clamp-3 max-w-xl font-normal leading-relaxed drop-shadow">
            {currentItem.overview}
          </p>

          {/* Rounded Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2 sm:pt-3">
            <button
              onClick={() => playMedia(currentItem)}
              className="flex items-center gap-2 px-7 py-3 rounded-full bg-white hover:bg-gray-100 text-black font-extrabold text-xs sm:text-sm shadow-xl hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-black" />
              <span>Hemen İzle</span>
            </button>

            {trailerKey && (
              <button
                onClick={() => openTrailer(trailerKey, currentItem.title)}
                className="hidden sm:flex items-center gap-2 px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/15 text-white font-semibold text-xs sm:text-sm transition-all hover:scale-105 active:scale-95 cursor-pointer"
              >
                <Film className="w-3.5 h-3.5 text-gray-300" />
                <span>Fragman</span>
              </button>
            )}

            <button
              onClick={() => toggleWatchlist(currentItem)}
              className={`p-3 rounded-full border backdrop-blur-md transition-all hover:scale-105 active:scale-95 cursor-pointer ${
                inList
                  ? 'bg-red-600/30 border-red-500/50 text-red-300'
                  : 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
              }`}
              title={inList ? 'Listeden Kaldır' : 'İzleme Listeme Ekle'}
            >
              {inList ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            </button>

            <button
              onClick={() => openMediaDetail(currentItem)}
              className="p-3 sm:px-5 sm:py-3 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/15 text-white font-semibold text-xs sm:text-sm flex items-center gap-2 transition-all hover:scale-105 active:scale-95 cursor-pointer"
              title="Ayrıntılar & Oyuncular"
            >
              <Info className="w-4 h-4 text-gray-300" />
              <span className="hidden sm:inline">Detaylar</span>
            </button>
          </div>
        </div>

        {/* Carousel Controls: Arrows & Indicators */}
        <div className="absolute bottom-6 sm:bottom-10 right-4 sm:right-8 flex items-center gap-3">
          
          {/* Slide Dots */}
          <div className="flex items-center gap-1.5 mr-2">
            {curatedItems.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                className={`transition-all duration-300 rounded-full cursor-pointer ${
                  idx === currentIndex
                    ? 'w-6 h-1.5 bg-white'
                    : 'w-1.5 h-1.5 bg-white/30 hover:bg-white/60'
                }`}
                title={`Slayt ${idx + 1}`}
              />
            ))}
          </div>

          {/* Rounded Arrows */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={handlePrev}
              className="p-2 rounded-full bg-black/40 hover:bg-black/70 backdrop-blur-md border border-white/10 text-white/80 hover:text-white transition-all cursor-pointer"
              title="Önceki"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={handleNext}
              className="p-2 rounded-full bg-black/40 hover:bg-black/70 backdrop-blur-md border border-white/10 text-white/80 hover:text-white transition-all cursor-pointer"
              title="Sonraki"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

        </div>
      </div>
    </div>
  );
});

import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { MediaCard } from './MediaCard';
import type { UnifiedMedia } from '../types';

interface MediaSliderProps {
  title: string;
  subtitle?: string;
  icon?: React.ElementType;
  items: UnifiedMedia[];
  isLoading?: boolean;
  onSeeAll?: () => void;
  aspectRatio?: 'poster' | 'backdrop';
  badge?: string;
}

export const MediaSlider: React.FC<MediaSliderProps> = React.memo(({
  title,
  subtitle,
  icon: Icon,
  items,
  isLoading = false,
  onSeeAll,
  aspectRatio = 'poster',
  badge
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleScroll = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const { clientWidth, scrollLeft } = scrollRef.current;
    const scrollAmount = clientWidth * 0.75;
    scrollRef.current.scrollTo({
      left: direction === 'left' ? scrollLeft - scrollAmount : scrollLeft + scrollAmount,
      behavior: 'smooth'
    });
  };

  if (!isLoading && (!items || items.length === 0)) {
    return null;
  }

  return (
    <section className="relative py-3 sm:py-5 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto contain-paint">
      {/* Header */}
      <div className="flex items-end justify-between mb-2.5 sm:mb-3.5">
        <div>
          <div className="flex items-center gap-2">
            {Icon && (
              <div className="p-1 rounded-full text-red-400">
                <Icon className="w-4 h-4" />
              </div>
            )}
            <h2 className="text-base sm:text-lg md:text-xl font-bold text-white tracking-tight">
              {title}
            </h2>
            {badge && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-white/10 text-gray-300">
                {badge}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {onSeeAll && (
            <button
              onClick={onSeeAll}
              className="text-xs font-semibold text-gray-400 hover:text-white flex items-center gap-1 transition-colors mr-2 cursor-pointer"
            >
              <span>Tümü</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}

          <div className="hidden sm:flex items-center gap-1">
            <button
              onClick={() => handleScroll('left')}
              className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white transition-all cursor-pointer"
              title="Önceki"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleScroll('right')}
              className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white transition-all cursor-pointer"
              title="Sonraki"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Slider Rail with GPU Acceleration and Touch Momentum */}
      <div
        ref={scrollRef}
        className="flex gap-3 sm:gap-4 overflow-x-auto no-scrollbar scroll-smooth pb-2 pt-1 -mx-4 px-4 sm:mx-0 sm:px-0 transform-gpu"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {isLoading
          ? Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className={`flex-shrink-0 rounded-2xl skeleton ${
                  aspectRatio === 'backdrop'
                    ? 'w-64 sm:w-72 aspect-video'
                    : 'w-32 sm:w-40 md:w-48 aspect-[2/3]'
                }`}
              />
            ))
          : items.map((item) => (
              <div
                key={`${item.media_type}-${item.id || item.tmdb_id}`}
                className={`flex-shrink-0 ${
                  aspectRatio === 'backdrop'
                    ? 'w-64 sm:w-72 md:w-80'
                    : 'w-32 sm:w-40 md:w-48'
                }`}
              >
                <MediaCard media={item} aspectRatio={aspectRatio} />
              </div>
            ))}
      </div>
    </section>
  );
});

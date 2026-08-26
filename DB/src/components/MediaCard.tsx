import React, { useState } from 'react';
import {
  Play,
  Info,
  Plus,
  Check,
  Star,
  Heart
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { UnifiedMedia } from '../types';
import { getImageUrl } from '../services/api';

interface MediaCardProps {
  media: UnifiedMedia;
  aspectRatio?: 'poster' | 'backdrop';
}

export const MediaCard: React.FC<MediaCardProps> = React.memo(({
  media,
  aspectRatio = 'poster'
}) => {
  const {
    playMedia,
    openMediaDetail,
    toggleWatchlist,
    isInWatchlist,
    toggleLike,
    isLiked,
    watchHistory
  } = useApp();

  const [isLoaded, setIsLoaded] = useState(false);

  const inList = isInWatchlist(media.tmdb_id);
  const liked = isLiked(media.tmdb_id);

  const historyItem = watchHistory.find((h) => h.mediaId === media.tmdb_id);

  const imageSrc =
    aspectRatio === 'backdrop' && media.backdrop_path
      ? getImageUrl(media.backdrop_path, 'w780')
      : getImageUrl(media.poster_path, 'w300');

  return (
    <div
      className="group relative flex-shrink-0 cursor-pointer select-none rounded-2xl overflow-hidden bg-[#13151f] border border-white/5 hover:border-white/20 transition-all duration-200 hover:shadow-2xl hover:-translate-y-1 transform-gpu contain-paint"
      onClick={() => openMediaDetail(media)}
    >
      {/* Image Container */}
      <div
        className={`relative w-full overflow-hidden bg-[#0c0e14] ${
          aspectRatio === 'backdrop' ? 'aspect-video' : 'aspect-[2/3]'
        }`}
      >
        {!isLoaded && (
          <div className="absolute inset-0 skeleton" />
        )}

        <img
          src={imageSrc}
          alt={media.title}
          loading="lazy"
          decoding="async"
          onLoad={() => setIsLoaded(true)}
          className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Natural Shadow Gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#13151f] via-transparent to-black/20 opacity-60 group-hover:opacity-80 transition-opacity" />

        {/* Top Badges */}
        <div className="absolute top-2 right-2 flex items-center gap-1 pointer-events-none">
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[11px] font-bold text-amber-400">
            <Star className="w-3 h-3 fill-amber-400" />
            <span>{media.vote_average || '7.5'}</span>
          </div>
        </div>

        {/* Desktop-Only Hover Action Overlay.
            The overlay itself NEVER blocks clicks (pointer-events-none): clicking ANYWHERE
            on the card opens the Media Detail — exactly like a tap on mobile.
            Only the individual buttons are clickable (pointer-events-auto). */}
        <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px] opacity-0 md:group-hover:opacity-100 transition-opacity duration-150 hidden md:flex flex-col justify-between p-3 pointer-events-none">
          {/* Top Right Heart */}
          <div className="flex justify-end">
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleLike(media.tmdb_id);
              }}
              className={`pointer-events-auto p-2 rounded-full backdrop-blur-md transition-all cursor-pointer ${
                liked
                  ? 'bg-red-600 text-white'
                  : 'bg-black/50 hover:bg-black/80 text-gray-300 hover:text-white'
              }`}
              title="Beğen"
            >
              <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-white' : ''}`} />
            </button>
          </div>

          {/* Central Play Button */}
          <div className="flex justify-center items-center">
            <button
              onClick={(e) => {
                e.stopPropagation();
                playMedia(media);
              }}
              className="pointer-events-auto w-11 h-11 rounded-full bg-white text-black flex items-center justify-center shadow-xl hover:scale-110 active:scale-95 transition-all cursor-pointer"
              title="Hemen İzle"
            >
              <Play className="w-4 h-4 fill-black ml-0.5" />
            </button>
          </div>

          {/* Bottom quick actions (kept compact so the rest of the card still opens Media Detail) */}
          <div className="flex items-center justify-end gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleWatchlist(media);
              }}
              className={`pointer-events-auto w-9 h-9 rounded-full backdrop-blur-md flex items-center justify-center transition-all cursor-pointer ${
                inList
                  ? 'bg-white/25 text-white'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
              title={inList ? 'Listede ✓' : 'Listeme Ekle'}
            >
              {inList ? (
                <Check className="w-4 h-4" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                openMediaDetail(media);
              }}
              className="pointer-events-auto p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-gray-300 hover:text-white cursor-pointer"
              title="Ayrıntılar"
            >
              <Info className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Watch progress bar */}
        {historyItem && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/60">
            <div
              className="h-full bg-red-500 rounded-full"
              style={{ width: `${Math.min(100, Math.max(5, historyItem.progress))}%` }}
            />
          </div>
        )}
      </div>

      {/* Card Info Details */}
      <div className="p-2.5 sm:p-3">
        <h3 className="text-xs sm:text-sm font-bold text-gray-100 truncate group-hover:text-white transition-colors">
          {media.title}
        </h3>

        <div className="flex items-center justify-between text-[11px] text-gray-400 mt-1">
          <span>{media.year || '2024'}</span>
          <div className="flex items-center gap-1.5">
            {media.genres && media.genres.length > 0 && (
              <span className="text-gray-400 truncate max-w-[85px]">
                {media.genres[0].name}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

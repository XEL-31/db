import React, { useState, useEffect } from 'react';
import {
  X,
  Play,
  Plus,
  Check,
  Star,
  Clock,
  Film,
  Tv,
  Heart,
  Share2
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getBackdropUrl, getImageUrl } from '../services/api';
import type { TMDBCast, TMDBVideo, GithubEpisode } from '../types';

export const MediaDetailModal: React.FC = () => {
  const {
    selectedMedia,
    closeMediaDetail,
    playMedia,
    openTrailer,
    openActorModal,
    toggleWatchlist,
    isInWatchlist,
    toggleLike,
    isLiked,
    openShareModal,
    watchHistory
  } = useApp();

  const seasonKeys = React.useMemo(() => {
    if (!selectedMedia?.seasons) return [];
    return Object.keys(selectedMedia.seasons).sort((a, b) => {
      const numA = parseInt(a.replace(/\D/g, ''), 10) || 0;
      const numB = parseInt(b.replace(/\D/g, ''), 10) || 0;
      return numA - numB;
    });
  }, [selectedMedia?.seasons]);

  const [activeSeasonTab, setActiveSeasonTab] = useState<string>('s1');

  // Auto set activeSeasonTab to first available season when selectedMedia changes
  useEffect(() => {
    if (seasonKeys.length > 0 && !seasonKeys.includes(activeSeasonTab)) {
      setActiveSeasonTab(seasonKeys[0]);
    }
  }, [selectedMedia, seasonKeys, activeSeasonTab]);

  // Lock background scroll when modal is open
  useEffect(() => {
    if (selectedMedia) {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [selectedMedia]);

  if (!selectedMedia) return null;

  const currentSeasonNum = parseInt(activeSeasonTab.replace(/\D/g, ''), 10) || 1;

  const inList = isInWatchlist(selectedMedia.tmdb_id);
  const liked = isLiked(selectedMedia.tmdb_id);

  const castList: TMDBCast[] = selectedMedia.credits?.cast || [];

  const trailers: TMDBVideo[] = (selectedMedia.videos?.results || []).filter(
    (v) => v.site === 'YouTube'
  );
  const mainTrailer = trailers.find((v) => v.type === 'Trailer') || trailers[0];

  const seriesEpisodes: GithubEpisode[] =
    selectedMedia.seasons && selectedMedia.seasons[activeSeasonTab]
      ? selectedMedia.seasons[activeSeasonTab]
      : [];

  const handleShareClick = () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#media-${selectedMedia.tmdb_id}`;
    openShareModal({
      title: selectedMedia.title,
      url: shareUrl,
      poster_path: selectedMedia.poster_path,
      overview: selectedMedia.overview
    });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 md:p-6 animate-in fade-in duration-200">
      
      {/* Modal Card */}
      <div className="relative w-full max-w-4xl min-h-screen sm:min-h-0 sm:rounded-3xl bg-[#0f1118] border border-white/10 shadow-2xl overflow-hidden text-gray-200 my-auto">
        
        {/* Close Button */}
        <button
          onClick={closeMediaDetail}
          className="absolute top-4 right-4 z-30 p-2.5 rounded-full bg-black/50 hover:bg-black/80 text-white backdrop-blur-md border border-white/10 transition-all cursor-pointer hover:scale-105"
          title="Kapat"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Backdrop Header Section */}
        <div className="relative w-full h-64 sm:h-80 md:h-96 overflow-hidden">
          <img
            src={getBackdropUrl(selectedMedia.backdrop_path)}
            alt={selectedMedia.title}
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0f1118] via-[#0f1118]/60 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0f1118] via-transparent to-[#0f1118]/30" />
        </div>

        {/* Main Content Area */}
        <div className="relative px-5 sm:px-8 pb-8 -mt-24 sm:-mt-32 space-y-6">
          
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-end">
            
            {/* Poster */}
            <div className="w-32 sm:w-44 md:w-48 aspect-[2/3] rounded-2xl overflow-hidden shadow-2xl border border-white/15 flex-shrink-0 bg-[#0c0e14] -mt-10 sm:mt-0 z-10">
              <img
                src={getImageUrl(selectedMedia.poster_path, 'w500')}
                alt={selectedMedia.title}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Info */}
            <div className="flex-1 space-y-2.5 z-10 w-full">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/20 text-xs font-bold text-amber-400">
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  <span>{selectedMedia.vote_average || '7.5'}</span>
                  <span className="text-[10px] text-gray-400 font-normal">({selectedMedia.vote_count || 120})</span>
                </div>

                <span className="px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-gray-300">
                  {selectedMedia.year || '2024'}
                </span>

                {selectedMedia.runtime && (
                  <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-gray-300">
                    <Clock className="w-3 h-3 text-gray-400" />
                    <span>{selectedMedia.runtime} dk</span>
                  </span>
                )}

                <span className="px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-xs font-semibold text-gray-300 uppercase">
                  {selectedMedia.media_type === 'tv' ? 'Dizi' : 'Film'}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-tight">
                {selectedMedia.title}
              </h1>

              {selectedMedia.original_title && selectedMedia.original_title !== selectedMedia.title && (
                <p className="text-xs text-gray-400 italic">
                  Orijinal Başlık: {selectedMedia.original_title}
                </p>
              )}

              {/* Genre Chips */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {(selectedMedia.genres || []).map((g) => (
                  <span
                    key={g.id}
                    className="px-3 py-0.5 rounded-full bg-white/5 border border-white/10 text-xs text-gray-300"
                  >
                    {g.name}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Action Buttons Row */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={() => playMedia(selectedMedia, activeSeasonTab, 1)}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2.5 px-8 py-3 rounded-full bg-white hover:bg-gray-100 text-black font-extrabold text-xs sm:text-sm shadow-xl hover:scale-105 active:scale-95 transition-all cursor-pointer"
            >
              <Play className="w-4 h-4 fill-black" />
              <span>{selectedMedia.media_type === 'tv' ? `${currentSeasonNum}. Sezon 1. Bölümü Başlat` : 'Hemen İzle'}</span>
            </button>

            {mainTrailer && (
              <button
                onClick={() => openTrailer(mainTrailer.key, selectedMedia.title)}
                className="flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white font-semibold text-xs sm:text-sm transition-all hover:scale-105 active:scale-95 cursor-pointer"
              >
                <Film className="w-3.5 h-3.5 text-gray-300" />
                <span>Fragman</span>
              </button>
            )}

            <button
              onClick={() => toggleWatchlist(selectedMedia)}
              className={`flex items-center justify-center gap-2 px-5 py-3 rounded-full border backdrop-blur-md text-xs sm:text-sm font-semibold transition-all hover:scale-105 active:scale-95 cursor-pointer ${
                inList
                  ? 'bg-red-600/30 border-red-500/50 text-red-300'
                  : 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
              }`}
            >
              {inList ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{inList ? 'Listemde' : 'Listeme Ekle'}</span>
            </button>

            <button
              onClick={() => toggleLike(selectedMedia.tmdb_id)}
              className={`p-3 rounded-full border transition-all cursor-pointer ${
                liked
                  ? 'bg-red-600 border-red-500 text-white'
                  : 'bg-white/10 hover:bg-white/20 border-white/15 text-gray-300 hover:text-white'
              }`}
              title="Beğen"
            >
              <Heart className={`w-4 h-4 ${liked ? 'fill-white' : ''}`} />
            </button>

            <button
              onClick={handleShareClick}
              className="p-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-gray-300 hover:text-white transition-all cursor-pointer"
              title="Paylaş"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>

          {/* Synopsis */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Özet / Konu
            </h3>
            <p className="text-xs sm:text-sm md:text-base text-gray-300 leading-relaxed font-normal">
              {selectedMedia.overview}
            </p>
          </div>

          {/* Series Episode Browser with Interactive Multi-Season Tabs */}
          {selectedMedia.media_type === 'tv' && selectedMedia.seasons && seasonKeys.length > 0 && (
            <div className="space-y-4 pt-4 border-t border-white/10">
              
              {/* Season Info Header */}
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-full bg-red-600/20 text-red-400 border border-red-500/30">
                  <Tv className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-white">
                    {currentSeasonNum}. Sezon Bölümleri
                  </h3>
                </div>
              </div>

              {/* Season Switcher Pills Bar (1. Sezon, 2. Sezon, 3. Sezon, 4. Sezon...) */}
              {seasonKeys.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 pt-1">
                  {seasonKeys.map((sKey) => {
                    const sNum = parseInt(sKey.replace(/\D/g, ''), 10) || 1;
                    const isSelected = activeSeasonTab === sKey;

                    return (
                      <button
                        key={sKey}
                        onClick={() => setActiveSeasonTab(sKey)}
                        className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-lg shadow-red-950/50 scale-105'
                            : 'bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border border-white/10'
                        }`}
                      >
                        {sNum}. Sezon
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Episode Cards */}
              <div className="space-y-2 sm:space-y-2.5">
                {seriesEpisodes.map((ep) => {
                  const historyKey = `${selectedMedia.tmdb_id}_${activeSeasonTab}_${ep.episode}`;
                  const historyItem = watchHistory.find((h) => h.id === historyKey);
                  const epStillUrl = ep.still_path
                    ? getImageUrl(ep.still_path, 'w500')
                    : getBackdropUrl(selectedMedia.backdrop_path);

                  return (
                    <div
                      key={`${activeSeasonTab}-${ep.episode}`}
                      onClick={() => playMedia(selectedMedia, activeSeasonTab, ep.episode)}
                      className="group p-2.5 sm:p-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 transition-all duration-200 cursor-pointer flex flex-row gap-3 sm:gap-4 items-center shadow-md"
                    >
                      {/* Clean Thumbnail */}
                      <div className="relative w-28 sm:w-40 md:w-48 aspect-video rounded-xl overflow-hidden bg-black/60 flex-shrink-0 shadow">
                        <img
                          src={epStillUrl}
                          alt={ep.name}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-black/20 flex items-center justify-center group-hover:bg-black/10 transition-colors">
                          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white text-black flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                            <Play className="w-3 h-3 fill-black ml-0.5" />
                          </div>
                        </div>

                        {historyItem && (
                          <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/80">
                            <div
                              className="h-full bg-red-500 rounded-full"
                              style={{ width: `${Math.min(100, Math.max(5, historyItem.progress))}%` }}
                            />
                          </div>
                        )}
                      </div>

                      {/* Episode Details Column */}
                      <div className="flex-1 min-w-0 space-y-1 py-0.5">
                        {/* Top Badges Row */}
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-2 py-0.5 rounded-full bg-red-600/20 text-red-400 border border-red-500/30 text-[9px] sm:text-[10px] font-extrabold uppercase">
                            {currentSeasonNum}. Sezon • Bölüm {ep.episode}
                          </span>

                          <span className="px-2 py-0.5 rounded-full bg-white/10 text-gray-300 text-[9px] sm:text-[10px] font-medium flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5 text-gray-400" />
                            <span>{ep.runtime || 22} dk</span>
                          </span>

                          {ep.vote_average && (
                            <span className="flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 text-[9px] sm:text-[10px] font-bold border border-amber-500/20">
                              <Star className="w-2.5 h-2.5 fill-amber-400" />
                              <span>{ep.vote_average}</span>
                            </span>
                          )}
                        </div>

                        {/* Title */}
                        <h4 className="text-xs sm:text-sm font-bold text-white group-hover:text-red-400 transition-colors truncate">
                          {ep.name}
                        </h4>

                        {/* Watch Progress if any */}
                        {historyItem && (
                          <div className="text-[10px] sm:text-[11px] text-amber-400 font-semibold">
                            %{historyItem.progress} izlendi
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Cast Section */}
          {castList.length > 0 && (
            <div className="space-y-3 pt-4 border-t border-white/10">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                Oyuncular & Kadro
              </h3>

              <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
                {castList.slice(0, 12).map((actor) => (
                  <div
                    key={actor.id}
                    onClick={() => openActorModal(actor.id)}
                    className="flex-shrink-0 w-24 sm:w-28 text-center cursor-pointer group"
                  >
                    <div className="w-18 h-18 sm:w-20 sm:h-20 mx-auto rounded-full overflow-hidden border border-white/15 group-hover:border-white/50 transition-colors shadow-md bg-[#13151f]">
                      <img
                        src={
                          actor.profile_path
                            ? getImageUrl(actor.profile_path, 'w300')
                            : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80'
                        }
                        alt={actor.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <h4 className="text-xs font-bold text-gray-200 mt-2 truncate group-hover:text-white">
                      {actor.name}
                    </h4>
                    <p className="text-[10px] text-gray-400 truncate">
                      {actor.character}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Trailers Section */}
          {trailers.length > 0 && (
            <div className="space-y-3 pt-4 border-t border-white/10">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                Fragmanlar ve Tanıtımlar
              </h3>

              <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
                {trailers.slice(0, 4).map((video) => (
                  <div
                    key={video.id}
                    onClick={() => openTrailer(video.key, `${selectedMedia.title} - ${video.name}`)}
                    className="flex-shrink-0 w-56 sm:w-64 rounded-2xl overflow-hidden bg-white/5 border border-white/10 hover:border-white/30 cursor-pointer group relative"
                  >
                    <div className="aspect-video relative bg-black">
                      <img
                        src={`https://img.youtube.com/vi/${video.key}/hqdefault.jpg`}
                        alt={video.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center group-hover:bg-black/20 transition-colors">
                        <div className="w-9 h-9 rounded-full bg-white text-black flex items-center justify-center shadow-lg">
                          <Play className="w-3.5 h-3.5 fill-black ml-0.5" />
                        </div>
                      </div>
                    </div>
                    <div className="p-2.5">
                      <h4 className="text-xs font-semibold text-white truncate group-hover:text-red-400">
                        {video.name}
                      </h4>
                      <span className="text-[10px] text-gray-400">{video.type}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

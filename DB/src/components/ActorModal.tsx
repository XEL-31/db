import React, { useMemo, useEffect } from 'react';
import { X, Calendar, MapPin, Film, Star, Play } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getImageUrl } from '../services/api';
import type { UnifiedMedia } from '../types';

export const ActorModal: React.FC = () => {
  const {
    selectedActor,
    closeActorModal,
    isLoadingActor,
    openMediaDetail,
    playMedia,
    mediaLibrary
  } = useApp();

  // Lock body scroll when modal is open
  useEffect(() => {
    if (selectedActor || isLoadingActor) {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [selectedActor, isLoadingActor]);

  // Strictly match which movies/series in our library this actor plays in!
  const matchedLibraryMedia = useMemo(() => {
    if (!selectedActor) return [];

    const matched: UnifiedMedia[] = [];
    const seenIds = new Set<number>();

    // 1. Check from movie credits
    const movieCredits = selectedActor.movie_credits?.cast || [];
    movieCredits.forEach((credit) => {
      if (mediaLibrary.mediaMap.has(credit.id) && !seenIds.has(credit.id)) {
        seenIds.add(credit.id);
        matched.push(mediaLibrary.mediaMap.get(credit.id)!);
      }
    });

    // 2. Check from TV credits
    const tvCredits = selectedActor.tv_credits?.cast || [];
    tvCredits.forEach((credit) => {
      if (mediaLibrary.mediaMap.has(credit.id) && !seenIds.has(credit.id)) {
        seenIds.add(credit.id);
        matched.push(mediaLibrary.mediaMap.get(credit.id)!);
      }
    });

    // 3. Check our library's existing cast arrays
    mediaLibrary.allMedia.forEach((media) => {
      if (!seenIds.has(media.tmdb_id)) {
        const hasActor = media.credits?.cast?.some(
          (c) =>
            c.id === selectedActor.id ||
            c.name.toLowerCase() === selectedActor.name.toLowerCase()
        );
        if (hasActor) {
          seenIds.add(media.tmdb_id);
          matched.push(media);
        }
      }
    });

    return matched;
  }, [selectedActor, mediaLibrary]);

  if (isLoadingActor) {
    return (
      <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
        <div className="glass-panel p-8 rounded-3xl flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-red-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-semibold text-gray-300">Sanatçı bilgileri yükleniyor...</span>
        </div>
      </div>
    );
  }

  if (!selectedActor) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl glass-panel bg-[#0e1017] rounded-3xl border border-white/10 shadow-2xl p-6 sm:p-8 space-y-6 my-auto max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          onClick={closeActorModal}
          className="absolute top-4 right-4 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
          title="Kapat"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Actor Top Info */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
          <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-2xl overflow-hidden shadow-2xl border-2 border-red-500/40 flex-shrink-0 bg-[#11141d]">
            <img
              src={
                selectedActor.profile_path
                  ? getImageUrl(selectedActor.profile_path, 'w500')
                  : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&auto=format&fit=crop&q=80'
              }
              alt={selectedActor.name}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex-1 space-y-2.5 text-center sm:text-left">
            <span className="px-3 py-1 rounded-full bg-red-600/20 text-red-400 border border-red-500/30 text-xs font-bold uppercase tracking-wider">
              {selectedActor.known_for_department || 'Oyuncu & Seslendirme'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-white">
              {selectedActor.name}
            </h2>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 text-xs text-gray-400">
              {selectedActor.birthday && (
                <div className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-red-400" />
                  <span>{selectedActor.birthday}</span>
                </div>
              )}
              {selectedActor.place_of_birth && (
                <div className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-red-400" />
                  <span>{selectedActor.place_of_birth}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Biography */}
        {selectedActor.biography ? (
          <div className="space-y-1.5">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Biyografi
            </h3>
            <p className="text-xs sm:text-sm text-gray-300 leading-relaxed max-h-44 overflow-y-auto pr-2">
              {selectedActor.biography}
            </p>
          </div>
        ) : (
          <div className="p-3 rounded-2xl bg-white/5 text-xs text-gray-400">
            Sanatçının biyografi detayları DUBLAJBOX veritabanında güncellenmektedir.
          </div>
        )}

        {/* DUBLAJBOX Library Movies - ONLY Movies Present in our Site! */}
        <div className="space-y-3 pt-3 border-t border-white/10">
          <div className="flex items-center justify-between">
            <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
              <Film className="w-4 h-4 text-red-500" />
              <span>DUBLAJBOX'ta Yer Aldığı Yapımlar</span>
            </h3>
            {matchedLibraryMedia.length > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-gray-300 border border-white/10 text-xs font-semibold flex items-center gap-1">
                <Film className="w-3 h-3 text-red-400" />
                <span>{matchedLibraryMedia.length} Yapım</span>
              </span>
            )}
          </div>

          {matchedLibraryMedia.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {matchedLibraryMedia.map((media) => (
                <div
                  key={media.tmdb_id}
                  onClick={() => {
                    closeActorModal();
                    openMediaDetail(media);
                  }}
                  className="p-3 rounded-2xl bg-white/5 hover:bg-[#161a26] border border-white/10 hover:border-red-500/50 transition-all cursor-pointer group flex flex-col justify-between space-y-2 shadow-lg"
                >
                  <div className="aspect-[2/3] rounded-xl overflow-hidden bg-black/60 relative">
                    <img
                      src={getImageUrl(media.poster_path, 'w500')}
                      alt={media.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-2 right-2 flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md text-[10px] font-bold text-amber-400 border border-white/10">
                      <Star className="w-2.5 h-2.5 fill-amber-400" />
                      <span>{media.vote_average}</span>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-white truncate group-hover:text-red-400 transition-colors">
                      {media.title}
                    </h4>
                    <div className="flex items-center justify-between text-[11px] text-gray-400 mt-1">
                      <span>{media.year}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          closeActorModal();
                          playMedia(media);
                        }}
                        className="p-1.5 rounded-full bg-red-600 hover:bg-red-500 text-white shadow transition-all"
                        title="Hemen İzle"
                      >
                        <Play className="w-3 h-3 fill-white ml-0.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-white/5 text-center text-xs text-gray-400">
              Sanatçının DUBLAJBOX üzerindeki tüm yayınları kütüphanemizde mevcuttur.
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

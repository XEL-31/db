import React, { useState } from 'react';
import {
  Bookmark,
  Clock,
  Play,
  Trash2,
  ArrowRight
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MediaCard } from './MediaCard';
import { getImageUrl } from '../services/api';

export const WatchlistView: React.FC = () => {
  const {
    watchlist,
    watchHistory,
    removeFromHistory,
    clearHistory,
    setActiveTab,
    mediaLibrary,
    playMedia,
    openMediaDetail
  } = useApp();

  const [activeSubTab, setActiveSubTab] = useState<'watchlist' | 'history'>('watchlist');

  const formatTime = (timeInSeconds: number) => {
    if (isNaN(timeInSeconds) || timeInSeconds < 0) return '00:00';
    const hours = Math.floor(timeInSeconds / 3600);
    const minutes = Math.floor((timeInSeconds % 3600) / 60);
    if (hours > 0) return `${hours}s ${minutes}dk`;
    return `${minutes} dk`;
  };

  return (
    <div className="pt-20 sm:pt-24 pb-28 min-h-screen max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Bookmark className="w-5 h-5 text-gray-300" />
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            Kütüphanem & Listem
          </h1>
        </div>
        <p className="text-xs text-gray-400">
          Kayıtlı filmleriniz, izleme geçmişiniz ve kaldığınız yerden devam etme merkezi.
        </p>
      </div>

      {/* Sub Tabs with Rounded Pills */}
      <div className="flex items-center justify-between flex-wrap gap-3 pb-2 border-b border-white/10">
        <div className="flex items-center gap-2 bg-white/5 p-1 rounded-full border border-white/5">
          <button
            onClick={() => setActiveSubTab('watchlist')}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              activeSubTab === 'watchlist'
                ? 'bg-white text-black shadow'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>İzleme Listem ({watchlist.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('history')}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              activeSubTab === 'history'
                ? 'bg-white text-black shadow'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>İzlemeye Devam Et ({watchHistory.length})</span>
          </button>
        </div>

        {activeSubTab === 'history' && watchHistory.length > 0 && (
          <button
            onClick={clearHistory}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border border-white/10 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Geçmişi Temizle</span>
          </button>
        )}
      </div>

      {/* Tab Contents */}
      {activeSubTab === 'watchlist' && (
        <>
          {watchlist.length === 0 ? (
            <div className="py-20 text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-gray-400">
                <Bookmark className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">İzleme listeniz şu anda boş.</h3>
              <p className="text-xs text-gray-400 max-w-sm mx-auto">
                Filmlerin veya dizilerin üzerine gelerek "+" simgesine tıklayıp listenize ekleyebilirsiniz.
              </p>
              <button
                onClick={() => setActiveTab('explore')}
                className="px-5 py-2.5 rounded-full bg-white text-black text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-2"
              >
                <span>İçerikleri Keşfet</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4">
              {watchlist.map((media) => (
                <MediaCard key={media.tmdb_id} media={media} />
              ))}
            </div>
          )}
        </>
      )}

      {activeSubTab === 'history' && (
        <>
          {watchHistory.length === 0 ? (
            <div className="py-20 text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-gray-400">
                <Clock className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">Henüz izleme geçmişi yok.</h3>
              <p className="text-xs text-gray-400 max-w-sm mx-auto">
                Bir film veya dizi oynatmaya başladığınızda kaldığınız yer otomatik olarak burada kaydedilir.
              </p>
              <button
                onClick={() => setActiveTab('home')}
                className="px-5 py-2.5 rounded-full bg-white text-black text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-2"
              >
                <span>Film İzlemeye Başla</span>
                <Play className="w-3.5 h-3.5 fill-black" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {watchHistory.map((item) => {
                const matchedMedia = mediaLibrary.mediaMap.get(item.mediaId);
                return (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-2xl glass-panel border border-white/10 hover:border-white/20 transition-all flex flex-col justify-between gap-3 group"
                  >
                    <div className="flex gap-3">
                      <div className="w-20 sm:w-24 aspect-[2/3] rounded-xl overflow-hidden bg-black/40 flex-shrink-0 relative">
                        <img
                          src={getImageUrl(item.poster_path, 'w300')}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <div className="w-8 h-8 rounded-full bg-white text-black flex items-center justify-center shadow">
                            <Play className="w-3.5 h-3.5 fill-black ml-0.5" />
                          </div>
                        </div>
                      </div>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                            {item.mediaType === 'tv' ? 'Dizi' : 'Film'}
                          </span>
                          <button
                            onClick={() => removeFromHistory(item.id)}
                            className="text-gray-500 hover:text-white p-1 transition-colors"
                            title="Kaldır"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <h3 className="text-sm font-bold text-white truncate group-hover:text-red-400 transition-colors">
                          {item.title}
                        </h3>

                        {item.episodeTitle && (
                          <p className="text-xs text-gray-300 truncate">
                            Sezon {item.seasonNumber} Bölüm {item.episodeNumber}: {item.episodeTitle}
                          </p>
                        )}

                        <div className="text-[11px] text-gray-400 pt-1">
                          Kalan süre: {formatTime(item.duration - item.timestamp)}
                        </div>
                      </div>
                    </div>

                    {/* Progress Bar & Continue Button */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[10px] text-gray-400">
                        <span>%{item.progress} tamamlandı</span>
                        <span>{formatTime(item.timestamp)} / {formatTime(item.duration)}</span>
                      </div>

                      <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-red-500 rounded-full"
                          style={{ width: `${Math.max(5, item.progress)}%` }}
                        />
                      </div>

                      <button
                        onClick={() => {
                          if (matchedMedia) {
                            if (item.mediaType === 'tv' && item.episodeNumber) {
                              playMedia(matchedMedia, 's1', item.episodeNumber);
                            } else {
                              playMedia(matchedMedia);
                            }
                          } else {
                            openMediaDetail({
                              id: item.mediaId,
                              tmdb_id: item.mediaId,
                              title: item.title,
                              poster_path: item.poster_path,
                              backdrop_path: item.backdrop_path,
                              vote_average: 8.0,
                              year: '2024',
                              genres: [],
                              media_type: item.mediaType,
                              overview: '',
                              isPlayable: true
                            });
                          }
                        }}
                        className="w-full py-2 rounded-full bg-white/10 group-hover:bg-white text-white group-hover:text-black font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Kaldığın Yerden Devam Et</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

    </div>
  );
};

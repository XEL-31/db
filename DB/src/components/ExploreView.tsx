import React, { useState, useMemo } from 'react';
import {
  Search,
  SlidersHorizontal,
  RotateCcw,

  Shuffle
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MediaCard } from './MediaCard';

export const ExploreView: React.FC = () => {
  const {
    searchQuery,
    setSearchQuery,
    mediaLibrary,
    selectedGenre,
    setSelectedGenre,
    openMediaDetail
  } = useApp();

  const [mediaType, setMediaType] = useState<'all' | 'movie' | 'tv'>('all');
  const [sortBy, setSortBy] = useState<'popularity' | 'newest_added' | 'rating' | 'year' | 'title'>('popularity');
  const [minRating, setMinRating] = useState<number>(0);

  // Genre list array
  const genreList = useMemo(() => {
    return [
      { id: 28, name: 'Aksiyon' },
      { id: 12, name: 'Macera' },
      { id: 16, name: 'Animasyon' },
      { id: 35, name: 'Komedi' },
      { id: 80, name: 'Suç' },
      { id: 878, name: 'Bilim-Kurgu' },
      { id: 53, name: 'Gerilim' },
      { id: 10751, name: 'Aile' }
    ];
  }, []);

  // Filter and sort catalog
  const filteredAndSortedResults = useMemo(() => {
    let list = [...mediaLibrary.allMedia];

    if (mediaType === 'movie') {
      list = list.filter((m) => m.media_type === 'movie');
    } else if (mediaType === 'tv') {
      list = list.filter((m) => m.media_type === 'tv');
    }

    if (selectedGenre) {
      list = list.filter((m) =>
        m.genres?.some((g) => g.id === selectedGenre)
      );
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.overview.toLowerCase().includes(q) ||
          m.genres.some((g) => g.name.toLowerCase().includes(q))
      );
    }

    if (minRating > 0) {
      list = list.filter((item) => (item.vote_average || 0) >= minRating);
    }

    list.sort((a, b) => {
      if (sortBy === 'popularity') {
        const scoreA = (a.vote_average || 0) * (a.vote_count || 50);
        const scoreB = (b.vote_average || 0) * (b.vote_count || 50);
        return scoreB - scoreA;
      }
      if (sortBy === 'newest_added') {
        const timeA = a.added_at ? new Date(a.added_at).getTime() : 0;
        const timeB = b.added_at ? new Date(b.added_at).getTime() : 0;
        return timeB - timeA;
      }
      if (sortBy === 'rating') {
        return (b.vote_average || 0) - (a.vote_average || 0);
      }
      if (sortBy === 'year') {
        return (parseInt(b.year) || 0) - (parseInt(a.year) || 0);
      }
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title, 'tr');
      }
      return 0;
    });

    return list;
  }, [mediaLibrary.allMedia, mediaType, selectedGenre, searchQuery, minRating, sortBy]);

  const resetFilters = () => {
    setMediaType('all');
    setSelectedGenre(null);
    setSearchQuery('');
    setMinRating(0);
    setSortBy('popularity');
  };

  return (
    <div className="pt-20 sm:pt-24 pb-28 min-h-screen max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      
      {/* Title */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-5 h-5 text-gray-300" />
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            Keşfet & Filtrele
          </h1>
        </div>
        <p className="text-xs text-gray-400">
          Tüm film ve dizileri türüne, puanına ve yayın yılına göre filtreleyin.
        </p>
      </div>

      {/* Filter Control Bar with Rounded Elements */}
      <div className="p-4 sm:p-5 rounded-3xl glass-panel space-y-4">
        
        {/* Row 1: Search + Media Type selector */}
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          
          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Film veya dizi adı..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-full bg-black/40 border border-white/10 text-xs sm:text-sm text-white placeholder-gray-500 focus:outline-none focus:border-white/30"
            />
          </div>

          {/* Media Type Tabs */}
          <div className="flex items-center gap-1 w-full md:w-auto bg-black/30 p-1 rounded-full border border-white/10">
            <button
              onClick={() => setMediaType('all')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                mediaType === 'all'
                  ? 'bg-white text-black shadow'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Tümü
            </button>
            <button
              onClick={() => setMediaType('movie')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                mediaType === 'movie'
                  ? 'bg-white text-black shadow'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Filmler
            </button>
            <button
              onClick={() => setMediaType('tv')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                mediaType === 'tv'
                  ? 'bg-white text-black shadow'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Diziler
            </button>
          </div>
        </div>

        {/* Row 2: Genre Pills */}
        <div className="space-y-1.5">
          <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
            Türler
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              onClick={() => setSelectedGenre(null)}
              className={`flex-shrink-0 px-3.5 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                selectedGenre === null
                  ? 'bg-white text-black font-bold shadow'
                  : 'bg-white/5 hover:bg-white/10 text-gray-300 border border-white/5'
              }`}
            >
              Tüm Türler
            </button>

            {genreList.map((g) => (
              <button
                key={g.id}
                onClick={() => setSelectedGenre(g.id === selectedGenre ? null : g.id)}
                className={`flex-shrink-0 px-3.5 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                  selectedGenre === g.id
                    ? 'bg-white text-black font-bold shadow'
                    : 'bg-white/5 hover:bg-white/10 text-gray-300 border border-white/5'
                }`}
              >
                {g.name}
              </button>
            ))}
          </div>
        </div>

        {/* Row 3: Sorting & Rating Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/5 text-xs">
          
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-gray-400 font-medium">Sırala:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-black/50 border border-white/10 rounded-full px-3 py-1 text-white focus:outline-none focus:border-white/30 cursor-pointer"
              >
                <option value="popularity">🔥 Popüler & Öne Çıkanlar</option>
                <option value="newest_added">⚡ Son Eklenenler (En Yeni)</option>
                <option value="rating">⭐ En Yüksek Puan (IMDb / TMDB)</option>
                <option value="year">📅 Yayın Yılı (En Yeni)</option>
                <option value="title">🔤 İsme Göre (A-Z)</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-gray-400 font-medium">Min Puan:</span>
              <select
                value={minRating}
                onChange={(e) => setMinRating(parseFloat(e.target.value))}
                className="bg-black/50 border border-white/10 rounded-full px-3 py-1 text-white focus:outline-none focus:border-white/30 cursor-pointer"
              >
                <option value={0}>Tümü</option>
                <option value={8}>⭐ 8.0 ve Üzeri</option>
                <option value={7}>⭐ 7.0 ve Üzeri</option>
                <option value={6}>⭐ 6.0 ve Üzeri</option>
              </select>
            </div>
          </div>

          <button
            onClick={resetFilters}
            className="flex items-center gap-1 text-gray-400 hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Filtreleri Sıfırla</span>
          </button>
        </div>

      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-gray-400">
        <span>
          Toplam <strong className="text-white">{filteredAndSortedResults.length}</strong> yapım listeleniyor
        </span>
      </div>

      {/* Grid of Results */}
      {filteredAndSortedResults.length === 0 ? (
        <div className="py-16 px-4 text-center space-y-4 max-w-md mx-auto rounded-3xl bg-[#121520] border border-white/10 p-8 shadow-2xl">
          <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mx-auto shadow-lg shadow-red-950/30">
            <Search className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-base sm:text-lg font-bold text-white">
              Aradığınız yapım bulunamadı
            </h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Aradığınız film veya dizi henüz Türkçe dublaj arşivimize eklenmemiş olabilir. Aşağıdaki butondan rastgele bir öneri alabilirsiniz!
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-2">
            {mediaLibrary.allMedia.length > 0 && (
              <button
                onClick={() => {
                  const rand = mediaLibrary.allMedia[Math.floor(Math.random() * mediaLibrary.allMedia.length)];
                  openMediaDetail(rand);
                }}
                className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition-all cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <Shuffle className="w-3.5 h-3.5 text-amber-400" />
                <span>🎲 Rastgele Bir Film Öner</span>
              </button>
            )}

            <button
              onClick={resetFilters}
              className="w-full sm:w-auto px-4 py-2.5 rounded-full bg-white/5 hover:bg-white/10 text-gray-300 text-xs font-medium transition-all cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Filtreleri Temizle</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4">
          {filteredAndSortedResults.map((item) => (
            <MediaCard key={`${item.media_type}-${item.id || item.tmdb_id}`} media={item} />
          ))}
        </div>
      )}

    </div>
  );
};

import React, { useState, useMemo } from 'react';
import {
  Home,
  Compass,
  Shuffle,

  Play,
  Star,
  Film,
  Sparkles,
  Quote,
  RefreshCw,
  Tv,
  ArrowRight
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../context/AppContext';

import { getImageUrl } from '../services/api';

// Extensive Collection of Iconic Cinema Dubbing Quotes (Türkçe Dublaj Efsane Replikler)
const CINEMA_QUOTES = [
  {
    quote: "Önemli olan arabanın yanındaki değil, direksiyonun başındaki adamdır.",
    character: "Dominic Toretto",
    movie: "Hızlı ve Öfkeli",
    year: "2001"
  },
  {
    quote: "Neden bu kadar ciddisin? Yüzüne bir gülücük konduralım!",
    character: "Joker",
    movie: "Kara Şövalye (The Dark Knight)",
    year: "2008"
  },
  {
    quote: "Ben Optimus Prime. Bu mesajı evrende saklanan tüm Otobotlara gönderiyorum: Biz buradayız, sizi bekliyoruz.",
    character: "Optimus Prime",
    movie: "Transformers",
    year: "2007"
  },
  {
    quote: "Ben kaçınılmazım. — Ve ben de... Iron Man'im.",
    character: "Tony Stark",
    movie: "Avengers: Endgame",
    year: "2019"
  },
  {
    quote: "Ona asla reddedemeyeceği bir teklif yapacağım.",
    character: "Don Vito Corleone",
    movie: "Baba (The Godfather)",
    year: "1972"
  },
  {
    quote: "Büyük güç, büyük sorumluluk getirir.",
    character: "Ben Parker",
    movie: "Örümcek Adam (Spider-Man)",
    year: "2002"
  },
  {
    quote: "Sana sadece kapıyı gösterebilirim. İçeri girmesi gereken sensin.",
    character: "Morpheus",
    movie: "Matrix",
    year: "1999"
  },
  {
    quote: "Geçemezsin! Bu kadim karanlığın ateşi sana yardım edemez!",
    character: "Gandalf",
    movie: "Yüzüklerin Efendisi: Yüzük Kardeşliği",
    year: "2001"
  },
  {
    quote: "Sahip oldukların sonunda sana sahip olur.",
    character: "Tyler Durden",
    movie: "Dövüş Kulübü (Fight Club)",
    year: "1999"
  },
  {
    quote: "Kapıyı çalan adamın vurulduğunu mu sanıyorsun? Tehlike benim! Kapıyı çalan benim!",
    character: "Walter White",
    movie: "Breaking Bad",
    year: "2011"
  },
  {
    quote: "Bu günü her zaman Kaptan Jack Sparrow'u neredeyse yakaladığınız gün olarak hatırlayacaksınız!",
    character: "Kaptan Jack Sparrow",
    movie: "Karayip Korsanları",
    year: "2003"
  },
  {
    quote: "Benim adım Maximus Decimus Meridius... Ve intikamımı alacağım; bu hayatta ya da diğerinde.",
    character: "Maximus",
    movie: "Gladyatör",
    year: "2000"
  },
  {
    quote: "Yap ya da yapma. Denemek diye bir şey yoktur.",
    character: "Usta Yoda",
    movie: "Yıldız Savaşları (Star Wars)",
    year: "1980"
  },
  {
    quote: "Hayat bir kutu çikolata gibidir, içinden ne çıkacağını asla bilemezsin.",
    character: "Forrest Gump",
    movie: "Forrest Gump",
    year: "1994"
  },
  {
    quote: "Bizi tanımlayan şey kim olduğumuz değil, ne yaptığımızdır.",
    character: "Batman / Bruce Wayne",
    movie: "Kara Şövalye Yükseliyor",
    year: "2012"
  },
  {
    quote: "Hasta la vista, baby.",
    character: "Terminator (T-800)",
    movie: "Terminatör 2: Kıyamet Günü",
    year: "1991"
  }
];

interface NotFoundViewProps {
  currentPath?: string;
  onGoHome?: () => void;
}

export const NotFoundView: React.FC<NotFoundViewProps> = ({
  onGoHome
}) => {
  const {
    setActiveTab,
    mediaLibrary,
    openMediaDetail,
    playMedia
  } = useApp();

  const [quoteIndex, setQuoteIndex] = useState(0);
  const [isQuoteFading, setIsQuoteFading] = useState(false);
  const [isDiceRolling, setIsDiceRolling] = useState(false);

  const currentQuote = CINEMA_QUOTES[quoteIndex];

  // Top 6 highest rated movies for recommendation
  const suggestedItems = useMemo(() => {
    if (!mediaLibrary.allMedia.length) return [];
    return [...mediaLibrary.allMedia]
      .sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0))
      .slice(0, 6);
  }, [mediaLibrary.allMedia]);

  // Dynamic backdrops for the atmospheric blurred cinema collage
  const backdropItems = useMemo(() => {
    if (!mediaLibrary.allMedia.length) return [];
    return mediaLibrary.allMedia.filter((m) => m.backdrop_path).slice(0, 3);
  }, [mediaLibrary.allMedia]);

  // Handle Home Navigation
  const handleHomeClick = () => {
    if (onGoHome) {
      onGoHome();
    } else {
      try {
        window.history.pushState(null, '', '/');
      } catch {}
      setActiveTab('home');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Next Random Quote
  const handleNextQuote = () => {
    setIsQuoteFading(true);
    setTimeout(() => {
      setQuoteIndex((prev) => {
        let next = Math.floor(Math.random() * CINEMA_QUOTES.length);
        if (next === prev) next = (prev + 1) % CINEMA_QUOTES.length;
        return next;
      });
      setIsQuoteFading(false);
    }, 180);
  };

  // Handle Random Movie Picker
  const handleRandomPick = () => {
    if (!mediaLibrary.allMedia.length) return;
    setIsDiceRolling(true);

    confetti({
      particleCount: 80,
      spread: 80,
      origin: { y: 0.6 }
    });

    setTimeout(() => {
      const randomIndex = Math.floor(Math.random() * mediaLibrary.allMedia.length);
      const chosen = mediaLibrary.allMedia[randomIndex];
      setIsDiceRolling(false);
      openMediaDetail(chosen);
    }, 500);
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-start px-3.5 sm:px-6 lg:px-8 pt-18 sm:pt-22 md:pt-28 pb-32 md:pb-20 overflow-hidden select-none">
      
      {/* 1. Cinematic Ambient Backdrops (Soft dark movie collage - NO GRID) */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
        {backdropItems.length > 0 && (
          <div className="absolute inset-0 flex opacity-15 filter blur-3xl scale-105">
            {backdropItems.map((item, idx) => (
              <img
                key={`404-bg-${idx}`}
                src={getImageUrl(item.backdrop_path, 'w1280')}
                alt=""
                className="w-1/3 h-full object-cover"
              />
            ))}
          </div>
        )}

        {/* Dark Vignette Overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#090a0f] via-[#090a0f]/90 to-[#090a0f]" />
        
        {/* Overhead Projector Light Beam Cone */}
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[600px] sm:w-[900px] h-[500px] bg-gradient-to-b from-red-600/20 via-rose-500/5 to-transparent rounded-full blur-3xl animate-laser-pulse" />
      </div>

      {/* Main Content Box */}
      <div className="w-full max-w-3xl mx-auto flex flex-col items-center text-center space-y-4 sm:space-y-5 relative z-10">
        
        {/* Top Status Pill - Perfectly spaced */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-950/80 border border-red-500/40 backdrop-blur-md shadow-lg shadow-red-950/40">
          <span className="w-2 h-2 rounded-full bg-red-500 ring-2 ring-red-400/50 animate-pulse" />
          <span className="text-[10px] sm:text-xs font-bold text-red-300 uppercase tracking-wider">
            Sahne Bulunamadı • Hata: 404
          </span>
        </div>

        {/* 🎬 Responsive Animated Cinema 404 Hero Visual (4 - Spinning Cinema Reel - 4) */}
        <div className="relative flex flex-col items-center justify-center my-1 sm:my-2">

          {/* Glowing "4 [Spinning Reel] 4" Typography */}
          <div className="flex items-center justify-center gap-2 sm:gap-4 md:gap-6 relative">
            
            {/* Number 4 (Left) */}
            <span className="text-8xl sm:text-9xl md:text-[140px] font-black tracking-tighter leading-none bg-gradient-to-b from-white via-gray-100 to-gray-500 bg-clip-text text-transparent drop-shadow-[0_12px_35px_rgba(239,68,68,0.5)]">
              4
            </span>

            {/* Middle '0': Gold & Crimson Animated Spinning Cinema Film Reel */}
            <div className="relative w-20 h-20 sm:w-28 sm:h-28 md:w-32 md:h-32 flex items-center justify-center mx-1">
              
              {/* Backglow behind reel */}
              <div className="absolute inset-0 bg-red-600/35 rounded-full blur-2xl animate-pulse" />

              {/* Rotating Film Reel SVG */}
              <svg
                className="w-full h-full animate-reel-spin text-amber-400 drop-shadow-[0_0_22px_rgba(245,158,11,0.65)]"
                viewBox="0 0 100 100"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Outer Reel Ring */}
                <circle cx="50" cy="50" r="45" stroke="currentColor" strokeWidth="6" fill="#10131f" />
                
                {/* Film Sprocket Holes along perimeter */}
                <circle cx="50" cy="12" r="3.5" fill="#ffffff" />
                <circle cx="50" cy="88" r="3.5" fill="#ffffff" />
                <circle cx="12" cy="50" r="3.5" fill="#ffffff" />
                <circle cx="88" cy="50" r="3.5" fill="#ffffff" />
                <circle cx="23" cy="23" r="3.5" fill="#ffffff" />
                <circle cx="77" cy="77" r="3.5" fill="#ffffff" />
                <circle cx="23" cy="77" r="3.5" fill="#ffffff" />
                <circle cx="77" cy="23" r="3.5" fill="#ffffff" />

                {/* Inner Spokes */}
                <circle cx="50" cy="50" r="28" stroke="rgba(255,255,255,0.3)" strokeWidth="3" fill="#181c2b" />
                <line x1="50" y1="20" x2="50" y2="80" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
                <line x1="20" y1="50" x2="80" y2="50" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
                <line x1="29" y1="29" x2="71" y2="71" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
                <line x1="29" y1="71" x2="71" y2="29" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />

                {/* Central Film Hub / Red Projector Lens */}
                <circle cx="50" cy="50" r="12" fill="#ef4444" stroke="#ffffff" strokeWidth="3" />
                <circle cx="50" cy="50" r="4.5" fill="#ffffff" />
              </svg>
            </div>

            {/* Number 4 (Right) */}
            <span className="text-8xl sm:text-9xl md:text-[140px] font-black tracking-tighter leading-none bg-gradient-to-b from-white via-gray-100 to-gray-500 bg-clip-text text-transparent drop-shadow-[0_12px_35px_rgba(239,68,68,0.5)]">
              4
            </span>

          </div>

          {/* Live Frequency Equalizer */}
          <div className="flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-black/60 border border-white/10 backdrop-blur-md mt-2">
            <div className="flex items-end gap-1 h-3.5">
              <span className="w-1 bg-red-500 rounded-full animate-dub-wave-1" />
              <span className="w-1 bg-amber-400 rounded-full animate-dub-wave-2" />
              <span className="w-1 bg-red-400 rounded-full animate-dub-wave-3" />
              <span className="w-1 bg-amber-500 rounded-full animate-dub-wave-4" />
              <span className="w-1 bg-rose-500 rounded-full animate-dub-wave-5" />
            </div>
            <span className="text-[10px] sm:text-xs font-mono text-gray-300 font-bold">
              Yayın Frekansı: Sinyal Bekleniyor
            </span>
          </div>

        </div>

        {/* Primary Action Buttons (Immediately Accessible on Mobile & Desktop) */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 w-full max-w-md pt-1">
          
          {/* Main "Ana Sayfaya Dön" Button */}
          <button
            onClick={handleHomeClick}
            className="w-full sm:flex-1 flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold text-xs sm:text-sm shadow-xl shadow-red-600/30 hover:shadow-red-600/50 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Ana Sayfaya Dön</span>
          </button>

          {/* "Rastgele Film Öner" Button */}
          <button
            onClick={handleRandomPick}
            disabled={isDiceRolling || !mediaLibrary.allMedia.length}
            className="w-full sm:flex-1 flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-bold text-xs sm:text-sm shadow-xl shadow-amber-600/25 hover:shadow-amber-600/40 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
          >
            <Shuffle className={`w-4 h-4 ${isDiceRolling ? 'animate-spin' : ''}`} />
            <span>{isDiceRolling ? 'Film Seçiliyor...' : '🎲 Rastgele Film Öner'}</span>
          </button>

        </div>

        {/* 🎬 Efsane Film Repliği Kartı (Cinematic Famous Quotes Box) */}
        <div className="w-full max-w-lg mx-auto p-3.5 sm:p-4.5 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#141724]/90 to-[#0e1018]/90 border border-white/15 backdrop-blur-xl shadow-2xl relative overflow-hidden text-left group">
          {/* Subtle Ambient Glow */}
          <div className="absolute top-0 right-0 w-28 h-28 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
          
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
            <div className="flex items-center gap-1.5">
              <div className="p-1 rounded-lg bg-amber-500/20 text-amber-400">
                <Quote className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </div>
              <span className="text-[11px] sm:text-xs font-bold text-amber-300 uppercase tracking-wider">
                Günün Efsane Film Repliği
              </span>
            </div>

            <button
              onClick={handleNextQuote}
              className="flex items-center gap-1 text-[10px] sm:text-[11px] text-gray-400 hover:text-white px-2.5 py-0.5 rounded-full bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
              title="Yeni Replik Göster"
            >
              <RefreshCw className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-amber-400" />
              <span>Yeni Replik</span>
            </button>
          </div>

          <div className={`transition-opacity duration-200 ${isQuoteFading ? 'opacity-0' : 'opacity-100'}`}>
            <p className="text-xs sm:text-sm text-gray-200 font-medium italic leading-relaxed">
              "{currentQuote.quote}"
            </p>
            
            <div className="flex items-center justify-between pt-2 text-[10px] sm:text-[11px] text-gray-400">
              <span className="text-white font-bold truncate max-w-[140px] sm:max-w-none">
                — {currentQuote.character}
              </span>
              <span className="text-amber-400/90 font-medium truncate max-w-[150px] sm:max-w-none">
                {currentQuote.movie} ({currentQuote.year})
              </span>
            </div>
          </div>
        </div>

        {/* Category Navigation Pills */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 pt-1">
          <button
            onClick={() => {
              setActiveTab('explore');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border border-white/10 text-[11px] sm:text-xs font-semibold transition-all cursor-pointer"
          >
            <Compass className="w-3 h-3 text-blue-400" />
            <span>Keşfet</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('movies');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border border-white/10 text-[11px] sm:text-xs font-semibold transition-all cursor-pointer"
          >
            <Film className="w-3 h-3 text-red-400" />
            <span>Filmler</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('series');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border border-white/10 text-[11px] sm:text-xs font-semibold transition-all cursor-pointer"
          >
            <Tv className="w-3 h-3 text-purple-400" />
            <span>Diziler</span>
          </button>

          <button
            onClick={() => {
              window.dispatchEvent(new CustomEvent('dbx:open-request-form', { detail: { query: '' } }));
              setActiveTab('requests');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/40 text-[11px] sm:text-xs font-bold transition-all cursor-pointer"
          >
            <span>🎯</span>
            <span>İsteğe Gönder</span>
          </button>
        </div>

        {/* Featured Movies Row */}
        {suggestedItems.length > 0 && (
          <div className="w-full pt-6 sm:pt-8 text-left space-y-3 border-t border-white/10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1 rounded-lg bg-red-500/20 text-red-400">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-white">
                    Popüler Yapımlar
                  </h3>
                </div>
              </div>

              <button
                onClick={() => {
                  setActiveTab('explore');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hidden sm:flex items-center gap-1 text-xs font-semibold text-gray-400 hover:text-white transition-colors cursor-pointer"
              >
                <span>Tümünü Gör</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Responsive Movie Cards Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5 sm:gap-3.5">
              {suggestedItems.map((media) => (
                <div
                  key={`404-sug-${media.tmdb_id}`}
                  onClick={() => openMediaDetail(media)}
                  className="group relative rounded-xl sm:rounded-2xl overflow-hidden bg-[#121520] border border-white/10 hover:border-red-500/50 transition-all duration-300 cursor-pointer shadow-lg hover:shadow-red-950/30 hover:-translate-y-1"
                >
                  <div className="aspect-[2/3] w-full relative overflow-hidden bg-gray-900">
                    <img
                      src={getImageUrl(media.poster_path, 'w500')}
                      alt={media.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />

                    {/* Top Quality Badge */}
                    <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-black/75 backdrop-blur-md border border-white/15 text-[8px] font-black text-amber-400 flex items-center gap-0.5">
                      <Star className="w-2 h-2 fill-amber-400" />
                      <span>{media.vote_average ? media.vote_average.toFixed(1) : '8.5'}</span>
                    </div>

                    {/* Hover Overlay with Instant Play Button */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-end p-2 sm:p-2.5">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          playMedia(media);
                        }}
                        className="w-full py-1 sm:py-1.5 rounded-lg sm:rounded-xl bg-red-600 hover:bg-red-500 text-white text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 shadow-lg transition-transform active:scale-95 cursor-pointer"
                      >
                        <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current" />
                        <span>İzle</span>
                      </button>
                    </div>
                  </div>

                  {/* Title & Info */}
                  <div className="p-2 sm:p-2.5 space-y-0.5">
                    <h4 className="text-[11px] sm:text-xs font-bold text-white truncate group-hover:text-red-400 transition-colors">
                      {media.title}
                    </h4>
                    <div className="flex items-center justify-between text-[9px] sm:text-[10px] text-gray-400">
                      <span>{media.year || '2024'}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

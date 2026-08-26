import React, { useEffect } from 'react';
import { X, Film } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const TrailerModal: React.FC = () => {
  const { activeTrailer, closeTrailer } = useApp();

  // Lock body scroll when trailer modal is open
  useEffect(() => {
    if (activeTrailer) {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [activeTrailer]);

  if (!activeTrailer) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl bg-black rounded-2xl sm:rounded-3xl border border-white/10 overflow-hidden shadow-2xl">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 bg-[#0e1017] border-b border-gray-800">
          <div className="flex items-center gap-2">
            <Film className="w-5 h-5 text-red-500" />
            <h3 className="text-sm sm:text-base font-bold text-white truncate max-w-md sm:max-w-xl">
              {activeTrailer.title} - Resmi Fragman
            </h3>
          </div>
          <button
            onClick={closeTrailer}
            className="p-1.5 rounded-full hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* YouTube Iframe */}
        <div className="aspect-video w-full">
          <iframe
            src={`https://www.youtube.com/embed/${activeTrailer.videoKey}?autoplay=1&rel=0&modestbranding=1`}
            title={activeTrailer.title}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      </div>
    </div>
  );
};

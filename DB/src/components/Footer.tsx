import React from 'react';
import {
  Heart,
  Volume2
} from 'lucide-react';
import { DublajBoxLogo } from './DublajBoxLogo';
import { useApp } from '../context/AppContext';

export const Footer: React.FC = () => {
  const { setActiveTab } = useApp();

  return (
    <footer className="relative bg-[#050609] border-t border-white/5 pt-12 pb-28 sm:pb-16 text-gray-400 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Brand Info with Visual Logo */}
          <div className="md:col-span-2 space-y-3">
            <button
              onClick={() => {
                setActiveTab('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-left cursor-pointer focus:outline-none"
            >
              <DublajBoxLogo size="lg" />
            </button>

            <p className="text-gray-400 text-xs leading-relaxed max-w-md">
              Tüm sinema filmleri ve dizileri 1080p Full HD kalitesinde, yüksek ses berraklığı ve Türkçe dublaj deneyimiyle izleyebileceğiniz modern platform.
            </p>

            <div className="flex items-center gap-2 text-[11px] text-gray-400 pt-1">
              <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-red-950/40 border border-red-500/30 text-red-300 font-bold">
                <Volume2 className="w-3 h-3 text-red-400" />
                Türkçe Dublaj
              </span>
              <span className="px-2 py-0.5 rounded-lg bg-white/5 border border-white/10 text-gray-300">
                1080p Full HD
              </span>
              <span className="px-2 py-0.5 rounded-lg bg-white/5 border border-white/10 text-gray-300">
                Kesintisiz Yayın
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              Kategoriler
            </h4>
            <ul className="space-y-2">
              <li>
                <button
                  onClick={() => {
                    setActiveTab('home');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Ana Sayfa
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setActiveTab('movies');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Dublajlı Filmler
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setActiveTab('series');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Dublajlı Diziler
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setActiveTab('explore');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Keşfet & Ara
                </button>
              </li>
            </ul>
          </div>

          {/* Legal / Info */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              Hakkında
            </h4>
            <p className="text-gray-400 text-[11px] leading-relaxed">
              DUBLAJBOX platformunda yer alan tüm yapımlar özenle seçilmiş ve en yüksek ses/görüntü kalitesiyle sunulmuştur.
            </p>
            <p className="text-gray-500 text-[11px]">
              Tüm görsel materyaller ilgili stüdyolara aittir.
            </p>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="pt-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3 text-gray-500 text-[11px]">
          <div>
            © {new Date().getFullYear()} DUBLAJBOX. Tüm hakları saklıdır.
          </div>
          <div className="flex items-center gap-1">
            <span>En İyi Türkçe Dublaj Deneyimi</span>
            <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500 ml-1" />
          </div>
        </div>

      </div>
    </footer>
  );
};

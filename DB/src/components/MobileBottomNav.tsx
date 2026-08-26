import React from 'react';
import {
  Home,
  Film,
  Tv,
  Compass,
  Bookmark
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const MobileBottomNav: React.FC = () => {
  const {
    activeTab,
    setActiveTab
  } = useApp();

  const navItems = [
    { id: 'explore', label: 'Keşfet', icon: Compass },
    { id: 'movies', label: 'Filmler', icon: Film },
    { id: 'home', label: 'Ana Sayfa', icon: Home },
    { id: 'series', label: 'Diziler', icon: Tv },
    { id: 'watchlist', label: 'Listem', icon: Bookmark }
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 px-2 pb-safe-offset-2 pt-1.5 glass-bottom-nav shadow-2xl">
      <div className="flex items-center justify-around max-w-lg mx-auto py-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id as any);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="relative flex flex-col items-center justify-center py-1 px-2 group cursor-pointer focus:outline-none flex-1"
            >
              {/* Active Indicator Rounded Pill */}
              <div
                className={`relative p-1.5 rounded-full transition-all duration-200 ${
                  isActive
                    ? 'bg-white text-black shadow-md scale-105'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Icon
                  className={`w-4.5 h-4.5 ${
                    isActive ? 'text-black' : 'text-gray-400'
                  }`}
                />
              </div>

              {/* Label */}
              <span
                className={`text-[9px] mt-1 tracking-tight transition-all truncate max-w-[50px] ${
                  isActive ? 'text-white font-bold' : 'text-gray-400 font-medium'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { AnnouncementBarData } from '../types/auth';

interface AnnouncementBarProps {
  data: AnnouncementBarData;
  onDismiss: () => void;
}

type ThemeKey = 'brand' | 'purple' | 'amber' | 'blue' | 'emerald';

// Complete literal class names so Tailwind's scanner picks them all up
const THEMES: Record<ThemeKey, { bar: string; text: string; btn: string }> = {
  brand: {
    bar: 'bg-gradient-to-r from-[#e50914] via-[#a80610] to-[#e50914]',
    text: 'text-white',
    btn: 'hover:bg-white/20'
  },
  purple: {
    bar: 'bg-gradient-to-r from-[#7c3aed] via-[#5b21b6] to-[#7c3aed]',
    text: 'text-white',
    btn: 'hover:bg-white/20'
  },
  amber: {
    bar: 'bg-gradient-to-r from-[#f59e0b] via-[#d97706] to-[#f59e0b]',
    text: 'text-[#1f1300]',
    btn: 'hover:bg-black/15'
  },
  blue: {
    bar: 'bg-gradient-to-r from-[#2563eb] via-[#1e40af] to-[#2563eb]',
    text: 'text-white',
    btn: 'hover:bg-white/20'
  },
  emerald: {
    bar: 'bg-gradient-to-r from-[#10b981] via-[#047857] to-[#10b981]',
    text: 'text-white',
    btn: 'hover:bg-white/20'
  }
};

const themeOf = (color?: string): ThemeKey => {
  switch (color) {
    case 'purple':
    case 'amber':
    case 'blue':
    case 'emerald':
      return color;
    default:
      return 'brand';
  }
};

/**
 * Live "Sabit Kayan Duyuru Barı" — data comes ONLY from Firestore
 * (settings/announcement_bar). Never renders demo/sample content.
 */
export const AnnouncementBar: React.FC<AnnouncementBarProps> = ({ data, onDismiss }) => {
  const [phase, setPhase] = useState<'entering' | 'open' | 'closing'>('entering');

  useEffect(() => {
    const raf = requestAnimationFrame(() => setPhase('open'));
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleClose = () => {
    setPhase('closing');
    setTimeout(onDismiss, 280);
  };

  const theme = THEMES[themeOf(data.color)];
  const isMarquee = data.anim !== 'static';
  const hasLink = Boolean(data.link);
  const label = `📢 ${data.text}`;

  const content = isMarquee ? (
    /* Seamless infinite marquee (flows left -> right, ~25s per lap, pauses on hover) */
    <div className="dbx-marquee-viewport flex-1 min-w-0 h-full flex items-center">
      <div className="dbx-marquee-track">
        <span className="dbx-marquee-item">{label}</span>
        <span className="dbx-marquee-item" aria-hidden="true">
          {label}
        </span>
      </div>
    </div>
  ) : (
    /* Static: centered, single line with ellipsis */
    <div className="flex-1 min-w-0 h-full flex items-center justify-center px-1">
      <p className="w-full text-center text-[13px] sm:text-sm font-semibold truncate">
        {label}
      </p>
    </div>
  );

  return (
    <div
      role="region"
      aria-label="Duyuru"
      className={`dbx-ann-bar fixed top-0 left-0 right-0 z-[70] h-9 ${theme.bar} ${theme.text} shadow-lg transition-all duration-300 ease-out ${
        phase === 'open' ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'
      }`}
    >
      <div className="h-full flex items-center gap-1 sm:gap-2">
        {hasLink ? (
          <a
            href={data.link}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-w-0 h-full cursor-pointer"
          >
            {content}
          </a>
        ) : (
          <div className="flex-1 min-w-0 h-full">{content}</div>
        )}

        {/* Small close button */}
        <button
          type="button"
          onClick={handleClose}
          title="Duyuruyu kapat"
          aria-label="Duyuruyu kapat"
          className={`flex-shrink-0 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${theme.btn}`}
        >
          <X className="w-3.5 h-3.5" strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
};

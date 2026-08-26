import React from 'react';
import {
  Film,
  Sparkles,
  Crown,
  Flame,
  Headphones,
  Rocket,
  Glasses,
  Bot,
  Diamond,
  Star,
  Clapperboard,
  ShieldAlert
} from 'lucide-react';
import { isCustomAvatarImage } from '../utils/imageUtils';

export interface AvatarPreset {
  id: string;
  name: string;
  gradient: string;
  icon: React.ElementType;
  color: string;
}

export const CINEMATIC_AVATARS: AvatarPreset[] = [
  { id: 'av-director', name: 'Yönetmen', gradient: 'from-red-600 to-amber-600', icon: Clapperboard, color: 'text-amber-300' },
  { id: 'av-spider', name: 'Süper Kahraman', gradient: 'from-rose-600 to-red-800', icon: ShieldAlert, color: 'text-rose-200' },
  { id: 'av-robot', name: 'Siber Robot', gradient: 'from-cyan-600 to-blue-700', icon: Bot, color: 'text-cyan-200' },
  { id: 'av-matrix', name: 'Gizli Ajan', gradient: 'from-emerald-600 to-teal-800', icon: Glasses, color: 'text-emerald-200' },
  { id: 'av-cosmic', name: 'Kozmik Gezgin', gradient: 'from-purple-600 to-indigo-800', icon: Rocket, color: 'text-purple-200' },
  { id: 'av-dubbing', name: 'Dublaj Sanatçısı', gradient: 'from-amber-500 to-orange-700', icon: Headphones, color: 'text-amber-200' },
  { id: 'av-flame', name: 'Hızlı & Öfkeli', gradient: 'from-orange-500 to-red-700', icon: Flame, color: 'text-orange-200' },
  { id: 'av-crown', name: 'Altın Taç', gradient: 'from-amber-400 to-yellow-600', icon: Crown, color: 'text-yellow-100' },
  { id: 'av-diamond', name: 'Elmas İzleyici', gradient: 'from-blue-500 to-indigo-700', icon: Diamond, color: 'text-blue-100' },
  { id: 'av-star', name: 'VIP Yıldız', gradient: 'from-yellow-500 to-amber-600', icon: Star, color: 'text-yellow-200' },
  { id: 'av-film', name: 'Sinema Gurmesi', gradient: 'from-red-700 to-neutral-900', icon: Film, color: 'text-red-200' },
  { id: 'av-sparkle', name: 'Vizyoner', gradient: 'from-fuchsia-600 to-pink-800', icon: Sparkles, color: 'text-fuchsia-200' }
];

interface UserAvatarProps {
  avatar?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
  alt?: string;
}

const SIZE_CLASSES = {
  xs: 'w-6 h-6',
  sm: 'w-7 h-7',
  md: 'w-9 h-9',
  lg: 'w-12 h-12',
  xl: 'w-16 h-16',
  '2xl': 'w-20 h-20 sm:w-24 sm:h-24'
};

const ICON_SIZES = {
  xs: 'w-3 h-3',
  sm: 'w-3.5 h-3.5',
  md: 'w-4.5 h-4.5',
  lg: 'w-6 h-6',
  xl: 'w-8 h-8',
  '2xl': 'w-10 h-10 sm:w-12 sm:h-12'
};

export function getAvatarPreset(avatarId?: string | null): AvatarPreset {
  if (!avatarId) return CINEMATIC_AVATARS[0];
  const found = CINEMATIC_AVATARS.find((a) => a.id === avatarId);
  if (found) return found;

  // Fallback for legacy emoji strings
  if (avatarId === '👑') return CINEMATIC_AVATARS[7]; // Crown
  if (avatarId === '🦸‍♂️' || avatarId === '🕷️') return CINEMATIC_AVATARS[1]; // Spider
  if (avatarId === '🤖') return CINEMATIC_AVATARS[2]; // Robot
  if (avatarId === '🕶️') return CINEMATIC_AVATARS[3]; // Agent
  if (avatarId === '🚀') return CINEMATIC_AVATARS[4]; // Cosmic
  if (avatarId === '🎧') return CINEMATIC_AVATARS[5]; // Headphone
  if (avatarId === '🔥') return CINEMATIC_AVATARS[6]; // Flame
  if (avatarId === '💎') return CINEMATIC_AVATARS[8]; // Diamond
  if (avatarId === '⭐') return CINEMATIC_AVATARS[9]; // Star

  return CINEMATIC_AVATARS[0];
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  avatar = 'av-director',
  size = 'md',
  className = '',
  alt = 'Avatar'
}) => {
  const isImage = isCustomAvatarImage(avatar);
  const sizeCls = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const iconCls = ICON_SIZES[size] || ICON_SIZES.md;

  if (isImage) {
    return (
      <div className={`rounded-full overflow-hidden flex items-center justify-center flex-shrink-0 select-none ${sizeCls} ${className}`}>
        <img
          src={avatar!}
          alt={alt}
          className="w-full h-full object-cover rounded-full"
          loading="lazy"
        />
      </div>
    );
  }

  const preset = getAvatarPreset(avatar);
  const IconComp = preset.icon;

  return (
    <div
      className={`rounded-full overflow-hidden flex items-center justify-center flex-shrink-0 select-none bg-gradient-to-tr ${preset.gradient} shadow-md ${sizeCls} ${className}`}
    >
      <IconComp className={`${iconCls} ${preset.color} drop-shadow`} />
    </div>
  );
};

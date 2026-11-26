import React from 'react';
import iconApps from '../assets/images/icon_sec_apps_1795688438711.jpg';
import iconAudio from '../assets/images/icon_sec_audio_1795688441084.jpg';
import iconImages from '../assets/images/icon_sec_images_1795688437047.jpg';
import iconOther from '../assets/images/icon_sec_other_1795688448437.jpg';
import iconSystems from '../assets/images/icon_sec_systems_1795688494245.jpg';
import iconVideo from '../assets/images/icon_sec_video_1795688437925.jpg';
import iconWriting from '../assets/images/icon_sec_writing_1795688438101.jpg';

const REALISTIC_BY_SECTION_ID: Record<string, string> = {
  'sec-images': iconImages,
  'sec-video': iconVideo,
  'sec-apps': iconApps,
  'sec-writing': iconWriting,
  'sec-audio': iconAudio,
  'sec-systems': iconSystems,
  'sec-other': iconOther,
};

const REALISTIC_BY_EMOJI: Record<string, string> = {
  '🖼️': iconImages,
  '🎬': iconVideo,
  '📱': iconApps,
  '✍️': iconWriting,
  '🎧': iconAudio,
  '🧠': iconSystems,
  '⭐': iconOther,
};

export function getRealisticSectionIcon(sectionId?: string, emoji?: string): string | null {
  if (emoji && REALISTIC_BY_EMOJI[emoji]) {
    return REALISTIC_BY_EMOJI[emoji];
  }
  if (sectionId && REALISTIC_BY_SECTION_ID[sectionId]) {
    return REALISTIC_BY_SECTION_ID[sectionId];
  }
  return null;
}

type IconSize = 'xs' | 'sm' | 'md' | 'lg';

interface SectionIconBadgeProps {
  sectionId?: string;
  emoji?: string;
  color?: string;
  size?: IconSize;
  alt?: string;
  className?: string;
}

const SIZE_CLASSES: Record<IconSize, {box: string; radius: string; emojiText: string}> = {
  xs: {box: 'w-4 h-4', radius: 'rounded-[5px]', emojiText: 'text-[10px]'},
  sm: {box: 'w-6 h-6', radius: 'rounded-lg', emojiText: 'text-xs'},
  md: {box: 'w-9 h-9', radius: 'rounded-xl', emojiText: 'text-base'},
  lg: {box: 'w-11 h-11', radius: 'rounded-2xl', emojiText: 'text-xl'},
};

export const SectionIconBadge: React.FC<SectionIconBadgeProps> = ({
  sectionId,
  emoji = '⭐',
  color = '#D4A73A',
  size = 'md',
  alt = '',
  className = '',
}) => {
  const src = getRealisticSectionIcon(sectionId, emoji);
  const dims = SIZE_CLASSES[size];

  if (src) {
    return (
      <span
        aria-hidden={alt ? undefined : true}
        className={`relative inline-flex items-center justify-center overflow-hidden shrink-0 ${dims.box} ${dims.radius} ring-1 ring-[#D4A73A]/40 shadow-[0_3px_10px_rgba(20,14,9,0.28)] bg-[#231B14] ${className}`}
      >
        <img
          src={src}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover scale-[1.06]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-black/25"
        />
      </span>
    );
  }

  return (
    <span
      aria-hidden={alt ? undefined : true}
      className={`relative inline-flex items-center justify-center overflow-hidden shrink-0 ${dims.box} ${dims.radius} ring-1 ring-white/25 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_3px_8px_rgba(20,14,9,0.25)] ${className}`}
      style={{
        background: `radial-gradient(circle at 30% 25%, ${color}55 0%, ${color}28 55%, #1E1711 100%)`,
      }}
    >
      <span
        className={`${dims.emojiText} leading-none drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)]`}
      >
        {emoji}
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/22 via-transparent to-black/20"
      />
    </span>
  );
};

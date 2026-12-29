'use client';

import { useState } from 'react';
import { Package, Shield } from 'lucide-react';
import { MaterialRarity } from '@/types/fgo';

interface SafeIconProps {
  src?: string;
  alt: string;
  className?: string;
  size?: number;
  variant?: 'servant' | 'material';
  rarity?: MaterialRarity;
}

const RARITY_RING: Record<MaterialRarity, string> = {
  gold: 'border-[#d4a853]/55 bg-[#d4a853]/10 text-[#e5b567]',
  silver: 'border-[#a1a1aa]/50 bg-[#a1a1aa]/10 text-[#d4d4d8]',
  bronze: 'border-[#c4835a]/55 bg-[#c4835a]/10 text-[#d99b73]',
  other: 'border-hairline-strong bg-well text-ink-secondary',
};

export function SafeIcon({
  src,
  alt,
  className = 'w-10 h-10',
  size = 40,
  variant = 'material',
  rarity = 'other',
}: SafeIconProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = Boolean(src) && failedSrc === src;

  if (!src || failed) {
    const initials = alt
      .split(/[\s/()]+/)
      .filter((w) => /[a-z0-9]/i.test(w))
      .slice(0, 2)
      .map((w) => w.replace(/[^a-z0-9]/gi, '').charAt(0))
      .join('')
      .toUpperCase();

    return (
      <div
        className={`flex shrink-0 aspect-square items-center justify-center rounded-md border text-[11px] font-mono font-semibold ${
          variant === 'servant'
            ? 'border-hairline-strong bg-well text-ink-secondary'
            : RARITY_RING[rarity]
        } ${className}`}
        title={alt}
        role="img"
        aria-label={alt}
      >
        {variant === 'servant' ? (
          initials ? (
            <span>{initials}</span>
          ) : (
            <Shield className="w-4 h-4" aria-hidden="true" />
          )
        ) : (
          <Package className="w-4 h-4 opacity-85" aria-hidden="true" />
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src ?? null)}
      className={`shrink-0 aspect-square rounded-md object-cover border ${
        variant === 'servant'
          ? 'border-hairline-strong bg-well'
          : RARITY_RING[rarity]
      } ${className}`}
      loading="lazy"
    />
  );
}

import React, { useState } from 'react';
import { Utensils } from 'lucide-react';
import { imgUrl } from './labels';

interface Props {
  src: string;
  alt: string;
  w: number;
  h: number;
  className?: string;
  priority?: boolean;
  grayscale?: boolean;
}

/** Fixed-size box with shimmer while loading and an icon fallback on error. */
export const FoodImage: React.FC<Props> = ({ src, alt, w, h, className = '', priority, grayscale }) => {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <div className={`relative overflow-hidden bg-surface-2 ${loaded || failed ? '' : 'shimmer'} ${className}`}>
      {failed || !src ? (
        <div className="absolute inset-0 flex items-center justify-center text-ink-3">
          <Utensils className="size-6" aria-hidden="true" />
        </div>
      ) : (
        <img
          src={imgUrl(src, w, h)}
          alt={alt}
          width={w}
          height={h}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          {...(priority ? { fetchPriority: 'high' as const } : {})}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`absolute inset-0 size-full object-cover transition-opacity duration-200 ${loaded ? 'opacity-100' : 'opacity-0'} ${grayscale ? 'grayscale' : ''}`}
        />
      )}
    </div>
  );
};

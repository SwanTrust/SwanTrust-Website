import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ImageOff } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { ImageVariantSize } from '@/lib/imageDb';
import { getPlaceholderLabel, useImageSrc } from '@/lib/images';
import { Icon } from './Icon';
import { Skeleton } from './Skeleton';
import styles from './SmartImage.module.css';

export interface SmartImageProps {
  src: string;
  fallbackSrc?: string;
  alt: string;
  width?: number;
  height?: number;
  aspectRatio?: string;
  objectFit?: 'cover' | 'contain';
  placeholderTitle?: string;
  hoverZoom?: boolean;
  className?: string;
  style?: CSSProperties;
  loading?: 'eager' | 'lazy';
  size?: ImageVariantSize;
}

export function SmartImage({
  src,
  fallbackSrc = '',
  alt,
  width,
  height,
  aspectRatio = '4 / 3',
  objectFit = 'cover',
  placeholderTitle,
  hoverZoom = false,
  className,
  style,
  loading = 'lazy',
  size = 'full',
}: SmartImageProps) {
  const { resolvedSrc, isResolving } = useImageSrc(src, size);
  const { resolvedSrc: resolvedFallback } = useImageSrc(fallbackSrc);
  const [triedFallback, setTriedFallback] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  const activeSrc = triedFallback && resolvedFallback ? resolvedFallback : resolvedSrc;

  useEffect(() => {
    setTriedFallback(false);
    setHasError(false);
    setIsLoaded(false);
  }, [resolvedSrc, resolvedFallback]);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setIsLoaded(true);
    }
  }, [activeSrc]);

  const showPlaceholder = !isResolving && (activeSrc.length === 0 || hasError);
  const showSkeleton = isResolving || (!showPlaceholder && !isLoaded);
  const frameStyle: CSSProperties = { aspectRatio, ...style };

  if (showPlaceholder) {
    const label = getPlaceholderLabel(placeholderTitle ?? alt, 'Image to be added');
    return (
      <div role="img" aria-label={alt} className={cn(styles.frame, className)} style={frameStyle}>
        <div className={styles.placeholder}>
          <span className={styles.placeholderIcon} aria-hidden="true">
            <Icon icon={ImageOff} size="sm" strokeWidth={1.5} />
          </span>
          <span className={styles.placeholderLabel}>{label}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={cn(styles.frame, hoverZoom && styles.hoverZoom, className)} style={frameStyle}>
      {showSkeleton ? <Skeleton variant="block" className={styles.loadingSkeleton} /> : null}
      {activeSrc.length > 0 ? (
        <img
          ref={imgRef}
          src={activeSrc}
          alt={alt}
          width={width}
          height={height}
          loading={loading}
          decoding="async"
          onLoad={() => setIsLoaded(true)}
          onError={() => {
            if (!triedFallback && resolvedFallback.length > 0) {
              setTriedFallback(true);
            } else {
              setHasError(true);
            }
          }}
          className={cn(
            styles.image,
            objectFit === 'contain' ? styles.contain : styles.cover,
            isLoaded && styles.loaded,
          )}
        />
      ) : null}
    </div>
  );
}

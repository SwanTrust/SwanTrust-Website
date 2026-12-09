import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ImageOff } from 'lucide-react';
import { cn } from '@/lib/cn';
import { getPlaceholderLabel, useImageSrc } from '@/lib/images';
import { Icon } from './Icon';
import styles from './SmartImage.module.css';

export interface SmartImageProps {
  src: string;
  alt: string;
  aspectRatio?: string;
  objectFit?: 'cover' | 'contain';
  placeholderTitle?: string;
  className?: string;
  style?: CSSProperties;
  loading?: 'eager' | 'lazy';
}

export function SmartImage({
  src,
  alt,
  aspectRatio = '4 / 3',
  objectFit = 'cover',
  placeholderTitle,
  className,
  style,
  loading = 'lazy',
}: SmartImageProps) {
  const { resolvedSrc, isResolving } = useImageSrc(src);
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setHasError(false);
    setIsLoaded(false);
  }, [resolvedSrc]);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setIsLoaded(true);
    }
  }, [resolvedSrc]);

  const showPlaceholder = !isResolving && (resolvedSrc.length === 0 || hasError);
  const frameStyle: CSSProperties = { aspectRatio, ...style };

  if (showPlaceholder) {
    const label = getPlaceholderLabel(placeholderTitle ?? alt, 'Image to be added');
    return (
      <div role="img" aria-label={alt} className={cn(styles.frame, className)} style={frameStyle}>
        <div className={styles.placeholder}>
          <Icon icon={ImageOff} size="md" strokeWidth={1.5} />
          <span className={styles.placeholderLabel}>{label}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={cn(styles.frame, className)} style={frameStyle}>
      {resolvedSrc.length > 0 ? (
        <img
          ref={imgRef}
          src={resolvedSrc}
          alt={alt}
          loading={loading}
          onLoad={() => setIsLoaded(true)}
          onError={() => setHasError(true)}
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

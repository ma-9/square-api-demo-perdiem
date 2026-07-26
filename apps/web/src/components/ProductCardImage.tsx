import { useImageLoader } from '../hooks/useImageLoader';

interface ProductCardImageProps {
  src: string | null;
  /** Above-the-fold cards load eagerly; the rest defer until scrolled near. */
  eager: boolean;
}

const SHIMMER =
  'animate-shimmer bg-[linear-gradient(100deg,var(--surface-2)_30%,var(--border)_50%,var(--surface-2)_70%)] bg-[length:200%_100%]';

/** Product photo with a shimmer placeholder and fade-in, or a fallback glyph. */
export function ProductCardImage({ src, eager }: ProductCardImageProps) {
  const image = useImageLoader();
  const showImage = Boolean(src) && !image.failed;

  if (!showImage) {
    return (
      <span data-testid="product-placeholder" className="text-[3rem] opacity-50" aria-hidden="true">
        🍽️
      </span>
    );
  }

  return (
    <>
      <img
        className={`block h-full w-full object-cover transition-[opacity,transform] [transition-duration:350ms,420ms] ${
          image.loaded ? 'opacity-100 group-hover:scale-[1.06]' : 'opacity-0'
        }`}
        src={src ?? ''}
        alt=""
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={image.onLoad}
        onError={image.onError}
      />
      {!image.loaded && <span className={`absolute inset-0 z-0 ${SHIMMER}`} aria-hidden="true" />}
    </>
  );
}

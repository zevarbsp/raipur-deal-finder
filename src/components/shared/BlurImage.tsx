import { useState, type ImgHTMLAttributes } from "react";

type Props = ImgHTMLAttributes<HTMLImageElement> & {
  src: string;
  blur?: string;
  aspectRatio?: string;
};

/**
 * Progressive image with blur placeholder, lazy load, smooth fade-in,
 * and reserved dimensions to prevent CLS.
 */
export function BlurImage({
  src,
  blur,
  alt = "",
  aspectRatio,
  className = "",
  style,
  width,
  height,
  sizes,
  srcSet,
  loading = "lazy",
  decoding = "async",
  ...rest
}: Props) {
  const [loaded, setLoaded] = useState(false);
  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ aspectRatio, ...style }}
    >
      {blur && !loaded && (
        <img
          src={blur}
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full scale-110 object-cover blur-xl"
        />
      )}
      {!blur && !loaded && (
        <div className="absolute inset-0 animate-pulse bg-white/10" aria-hidden />
      )}
      <img
        src={src}
        srcSet={srcSet}
        sizes={sizes}
        alt={alt}
        width={width}
        height={height}
        loading={loading}
        decoding={decoding}
        onLoad={() => setLoaded(true)}
        className={`relative h-full w-full object-cover transition-opacity duration-700 ease-out ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
        {...rest}
      />
    </div>
  );
}
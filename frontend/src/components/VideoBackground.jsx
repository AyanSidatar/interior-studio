import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

/**
 * Full-bleed looping video behind content. Plays muted and inline, pauses when off screen,
 * and falls back to the poster image for reduced motion or when there is no video.
 */
function Slideshow({ images }) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (images.length < 2) return undefined;
    const t = setInterval(() => setIndex((i) => (i + 1) % images.length), 5000);
    return () => clearInterval(t);
  }, [images.length]);
  return images.map((src, i) => (
    <img
      key={src}
      src={src}
      alt=""
      className={`kenburns absolute inset-0 h-full w-full object-cover transition-opacity duration-[1.4s] ${i === index ? "opacity-100" : "opacity-0"}`}
    />
  ));
}

export default function VideoBackground({ src, poster, images = [], className = "", scrim = "from-canvas/10 via-canvas/40 to-canvas" }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const [failed, setFailed] = useState(false);
  const showVideo = Boolean(src) && !reduce && !failed;

  useEffect(() => {
    const video = ref.current;
    if (!video || !showVideo) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.05 }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [showVideo]);

  return (
    <div className={`absolute inset-0 overflow-hidden ${className}`}>
      {showVideo ? (
        <video
          ref={ref}
          src={src}
          poster={poster}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          onError={() => setFailed(true)}
          aria-hidden="true"
          className="h-full w-full object-cover"
        />
      ) : images.length ? (
        <Slideshow images={images} />
      ) : poster ? (
        <img src={poster} alt="" className="kenburns h-full w-full object-cover" />
      ) : (
        <div className="h-full w-full bg-surface" />
      )}
      <div className={`absolute inset-0 bg-gradient-to-b ${scrim}`} />
    </div>
  );
}

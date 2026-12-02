import { useState } from "react";
import { motion } from "framer-motion";

/**
 * Image with a shimmer placeholder, a fade-and-settle entrance and a slow hover zoom.
 */
export default function LazyImage({ src, alt, className = "", aspect = "aspect-[4/3]", eager = false }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className={`group relative overflow-hidden rounded-[1.5rem] bg-surface ${aspect} ${className}`}>
      {src && !loaded && <div className="shimmer absolute inset-0" aria-hidden="true" />}
      {src ? (
        <div className="h-full w-full transition-transform duration-[1.6s] ease-out group-hover:scale-105">
          <motion.img
            src={src}
            alt={alt ?? ""}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            onLoad={() => setLoaded(true)}
            initial={{ opacity: 0, scale: 1.06 }}
            animate={loaded ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 1.06 }}
            transition={{ duration: 1.3, ease: [0.16, 1, 0.3, 1] }}
            className="h-full w-full object-cover"
          />
        </div>
      ) : (
        <div className="flex h-full w-full items-center justify-center font-display text-3xl text-muted">Photo coming soon</div>
      )}
    </div>
  );
}

import { useLayoutEffect, useRef, useState } from "react";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import { isDesktop, useMedia } from "../hooks/useMedia";

/**
 * Desktop: the page scrolls down while the row slides sideways (pinned).
 * Phones and tablets: a native swipeable row, which is faster and what touch users expect.
 */
export default function Rail({ children, label, className = "" }) {
  const desktop = useMedia(isDesktop);
  return desktop ? (
    <PinnedRail label={label} className={className}>{children}</PinnedRail>
  ) : (
    <ul aria-label={label} className={`flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}>
      {children}
    </ul>
  );
}

function PinnedRail({ children, label, className }) {
  const outer = useRef(null);
  const track = useRef(null);
  const [distance, setDistance] = useState(0);

  useLayoutEffect(() => {
    const measure = () => {
      if (track.current) setDistance(Math.max(0, track.current.scrollWidth - window.innerWidth));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track.current);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const { scrollYProgress } = useScroll({ target: outer, offset: ["start start", "end end"] });
  const eased = useSpring(scrollYProgress, { stiffness: 160, damping: 34, restDelta: 0.0005 });
  const x = useTransform(eased, [0, 1], [0, -distance]);

  return (
    <section ref={outer} aria-label={label} className={className} style={{ height: `calc(100vh + ${distance}px)` }}>
      <div className="sticky top-[68px] flex h-[calc(100vh-68px)] items-center overflow-hidden">
        <motion.ul ref={track} style={{ x }} className="flex w-max list-none items-stretch gap-8 px-[max(2rem,calc((100vw-1280px)/2+2rem))]">
          {children}
        </motion.ul>
      </div>
    </section>
  );
}

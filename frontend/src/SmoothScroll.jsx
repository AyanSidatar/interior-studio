import { useEffect } from "react";
import Lenis from "lenis";

/**
 * Smooth wheel scrolling on large desktop screens only. Touch screens and reduced-motion
 * visitors keep native scrolling, which is faster and more predictable there.
 */
export default function SmoothScroll() {
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px) and (pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!desktop || reduce) return;

    const lenis = new Lenis({ duration: 0.9, smoothWheel: true, wheelMultiplier: 1 });
    let frame;
    const loop = (time) => {
      lenis.raf(time);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      lenis.destroy();
    };
  }, []);

  return null;
}

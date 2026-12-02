import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

/** A small dot that follows the pointer and swells over links and buttons. Desktop only. */
export default function Cursor() {
  const [enabled, setEnabled] = useState(false);
  const [hover, setHover] = useState(false);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 700, damping: 45, mass: 0.2 });
  const sy = useSpring(y, { stiffness: 700, damping: 45, mass: 0.2 });
  const left = useTransform(sx, (v) => v - 6);
  const top = useTransform(sy, (v) => v - 6);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    setEnabled(true);
    document.documentElement.classList.add("has-cursor");

    const move = (e) => {
      x.set(e.clientX);
      y.set(e.clientY);
    };
    const over = (e) => setHover(Boolean(e.target.closest?.("a, button, [data-cursor]")));

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerover", over);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
      document.documentElement.classList.remove("has-cursor");
    };
  }, [x, y]);

  if (!enabled) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ left, top }}
      animate={{ scale: hover ? 5 : 1, opacity: hover ? 0.35 : 1 }}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
      className="pointer-events-none fixed z-[80] h-3 w-3 rounded-full bg-accent mix-blend-difference"
    />
  );
}

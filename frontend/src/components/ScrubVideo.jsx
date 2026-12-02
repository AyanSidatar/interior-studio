import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { isDesktop, useMedia } from "../hooks/useMedia";
import VideoBackground from "./VideoBackground";

/**
 * Desktop: the video is scrubbed by scroll position, so scrolling moves the camera.
 * Phones: a calm looping video with the same chapter list, no pinning.
 */
export default function ScrubVideo(props) {
  const desktop = useMedia(isDesktop);
  const reduce = useReducedMotion();
  if (!desktop || reduce) return <LoopWalkthrough {...props} />;
  return <PinnedWalkthrough {...props} />;
}

function LoopWalkthrough({ src, poster, chapters = [], title = "" }) {
  return (
    <section aria-label={title} className="relative mx-5 my-20 h-[68svh] min-h-[420px] overflow-hidden rounded-2xl">
      <VideoBackground src={src} poster={poster} scrim="from-canvas/10 via-canvas/20 to-canvas/90" />
      <div className="absolute inset-x-0 bottom-0 p-6">
        <p className="max-w-xs text-sm text-fg/90">{title}</p>
        <ol className="mt-4 flex flex-wrap gap-2">
          {chapters.map((c) => (
            <li key={c} className="rounded-full border border-fg/30 px-4 py-1.5 text-sm">{c}</li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function PinnedWalkthrough({ src, poster, chapters = [], title = "" }) {
  const sectionRef = useRef(null);
  const videoRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [chapter, setChapter] = useState(0);

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const progress = useSpring(scrollYProgress, { stiffness: 160, damping: 36, restDelta: 0.001 });

  useMotionValueEvent(progress, "change", (p) => {
    const video = videoRef.current;
    if (video && video.readyState >= 1 && Number.isFinite(video.duration)) {
      video.currentTime = Math.min(video.duration - 0.02, Math.max(0, p * video.duration));
    }
    if (chapters.length) setChapter(Math.min(chapters.length - 1, Math.floor(p * chapters.length)));
  });

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    // Once metadata is available, jump to wherever the scroll position already is
    const onMeta = () => {
      setReady(true);
      if (Number.isFinite(video.duration)) {
        video.currentTime = Math.min(video.duration - 0.02, Math.max(0, progress.get() * video.duration));
      }
    };
    video.addEventListener("loadedmetadata", onMeta);
    if (video.readyState >= 1) onMeta();
    return () => video.removeEventListener("loadedmetadata", onMeta);
  }, [src, progress]);

  return (
    <section ref={sectionRef} className="relative h-[220vh]" aria-label={title}>
      <div className="sticky top-[68px] h-[calc(100vh-68px)] overflow-hidden">
        {src ? (
          <video ref={videoRef} src={src} poster={poster} muted playsInline preload="auto" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-canvas/85 via-canvas/30 to-canvas/10" />

        <div className="relative mx-auto flex h-full max-w-[1280px] flex-col justify-between px-8 py-12">
          <p className="max-w-sm text-base text-fg/90">{title}</p>
          <div>
            <AnimatePresence mode="wait">
              <motion.p
                key={chapter}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="font-display text-6xl leading-none"
              >
                {chapters[chapter]}
              </motion.p>
            </AnimatePresence>
          </div>
          <div className="flex items-center gap-5 text-sm text-fg/80">
            <span className="tabular-nums">{chapter + 1} / {chapters.length}</span>
            <div className="relative h-px flex-1 bg-fg/25">
              <motion.div style={{ scaleX: progress }} className="absolute inset-0 origin-left bg-accent" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

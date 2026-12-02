import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import LazyImage from "./LazyImage";

const MotionLink = motion.create(Link);

export default function ProjectCard({ project, aspect = "aspect-[4/3]", className = "" }) {
  const [pos, setPos] = useState({ x: "50%", y: "50%" });

  function track(e) {
    const r = e.currentTarget.getBoundingClientRect();
    setPos({ x: `${e.clientX - r.left}px`, y: `${e.clientY - r.top}px` });
  }

  return (
    <MotionLink
      to={`/portfolio/${project.slug}`}
      data-cursor
      onMouseMove={track}
      className={`group block ${className}`}
      style={{ "--mx": pos.x, "--my": pos.y }}
    >
      <div className="overflow-hidden rounded-[1.5rem]">
        <LazyImage src={project.cover_url} alt={project.cover_alt} aspect={aspect} className="rounded-[1.5rem] transition-[border-radius] duration-700 group-hover:rounded-[2.5rem]" />
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-4">
        <h3 className="font-display text-2xl leading-tight transition-colors duration-300 group-hover:text-accent md:text-3xl">{project.title}</h3>
        {project.year && <span className="shrink-0 text-sm text-muted">{project.year}</span>}
      </div>
      <p className="mt-1 text-sm text-muted">
        {project.category_label} · {project.city}
      </p>
    </MotionLink>
  );
}

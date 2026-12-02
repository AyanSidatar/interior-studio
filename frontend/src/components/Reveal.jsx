import { motion } from "framer-motion";

const START = {
  up: { y: 48 },
  down: { y: -48 },
  left: { x: -48 },
  right: { x: 48 },
  scale: { scale: 0.94 },
  none: {},
};

/** Fades and slides an element into view the first time it scrolls on screen. */
export default function Reveal({ children, as = "div", delay = 0, direction = "up", duration = 0.9, className = "", ...rest }) {
  const Tag = motion[as] ?? motion.div;
  return (
    <Tag
      initial={{ opacity: 0, ...START[direction] }}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
      {...rest}
    >
      {children}
    </Tag>
  );
}

import { motion } from "framer-motion";

/**
 * Headline whose words rise out of a mask, one after another.
 * `onView` plays the reveal when the heading scrolls into view; otherwise it plays on load.
 */
export default function Headline({ text = "", as: Tag = "h2", className = "", delay = 0, stagger = 0.06, onView = false }) {
  const words = text.split(" ");
  const motionProps = onView
    ? { whileInView: { y: 0 }, viewport: { once: true, margin: "-8% 0px" } }
    : { animate: { y: 0 } };

  return (
    <Tag className={className}>
      {words.map((word, i) => (
        <span key={`${word}-${i}`} className="inline-block overflow-hidden pb-[0.12em] -mb-[0.12em] align-top">
          <motion.span
            className="inline-block"
            initial={{ y: "108%" }}
            {...motionProps}
            transition={{ duration: 1.1, delay: delay + i * stagger, ease: [0.16, 1, 0.3, 1] }}
          >
            {word}
            {i < words.length - 1 ? " " : ""}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

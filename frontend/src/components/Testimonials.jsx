import { motion } from "framer-motion";
import { useApi } from "../hooks";
import Reveal from "./Reveal";

export default function Testimonials() {
  const { data } = useApi("/testimonials/");
  if (!data?.length) return null;

  return (
    <section aria-labelledby="testimonials-title" className="mx-auto max-w-[1280px] px-5 py-20 md:px-8 md:py-28">
      <Reveal>
        <p className="eyebrow">Testimonials</p>
        <h2 id="testimonials-title" className="mt-3 font-display text-4xl leading-none md:text-5xl">
          What clients say
        </h2>
      </Reveal>
      <ul className="mt-12 grid gap-6 md:grid-cols-3">
        {data.map((t, i) => (
          <Reveal as="li" key={t.id} delay={i * 0.12} direction="up">
            <motion.figure
              whileHover={{ y: -6 }}
              transition={{ type: "spring", stiffness: 260, damping: 22 }}
              className="card h-full p-7"
            >
              <p className="text-accent" aria-label={`${t.rating} out of 5 stars`}>
                {"★".repeat(t.rating)}
              </p>
              <blockquote className="mt-4 text-lg leading-relaxed">“{t.quote}”</blockquote>
              <figcaption className="mt-6 text-sm">
                <span className="font-semibold">{t.client_name}</span>
                {t.city && <span className="text-muted"> · {t.city}</span>}
              </figcaption>
            </motion.figure>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

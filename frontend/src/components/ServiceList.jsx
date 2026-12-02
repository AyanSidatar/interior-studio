import { motion } from "framer-motion";

/** Services as a ruled table: name, what it includes, and the starting price. Clear to scan on any screen. */
export default function ServiceList({ items = [], detailed = false }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {items.map((s) => (
        <li key={s.id}>
          <motion.article
            whileHover={{ backgroundColor: "var(--c-surface)" }}
            transition={{ duration: 0.3 }}
            className="grid gap-3 px-1 py-7 md:grid-cols-12 md:gap-8 md:py-9"
          >
            <h3 className="font-display text-3xl leading-tight md:col-span-4 md:text-4xl">{s.name}</h3>
            <div className="md:col-span-6">
              <p className="text-base leading-relaxed text-fg/85 md:text-lg">{s.summary}</p>
              {detailed && s.description && <p className="mt-3 text-muted">{s.description}</p>}
            </div>
            {s.starting_price && <p className="font-medium text-accent md:col-span-2 md:text-right">{s.starting_price}</p>}
          </motion.article>
        </li>
      ))}
    </ul>
  );
}

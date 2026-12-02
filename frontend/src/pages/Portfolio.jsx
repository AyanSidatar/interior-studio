import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import ProjectCard from "../components/ProjectCard";
import Seo from "../components/Seo";
import { useApi } from "../hooks";

const CATEGORIES = [
  ["", "All"],
  ["residential", "Residential"],
  ["kitchen-bath", "Kitchen & bath"],
  ["commercial", "Commercial"],
  ["hospitality", "Hospitality"],
  ["renovation", "Renovation"],
];

export default function Portfolio() {
  const [params, setParams] = useSearchParams();
  const category = params.get("category") ?? "";
  const path = category ? `/projects/?category=${encodeURIComponent(category)}&page_size=48` : "/projects/?page_size=48";
  const { data, error, loading } = useApi(path);

  return (
    <>
      <Seo
        title="Interior design portfolio | Completed projects"
        description="Completed homes, kitchens, offices and hospitality interiors, with location, size and style details."
        path="/portfolio"
      />
      <section className="mx-auto max-w-[1280px] px-5 pb-20 pt-12 md:px-8 md:pt-20">
        <p className="eyebrow">Portfolio</p>
        <h1 className="mt-3 font-display text-5xl leading-none md:text-6xl">Our work</h1>
        <p className="mt-4 max-w-xl text-base text-muted md:text-lg">
          Completed projects across homes and workplaces. Filter by type to find work similar to yours.
        </p>

        <div role="group" aria-label="Filter by project type" className="mt-8 flex flex-wrap gap-2">
          {CATEGORIES.map(([value, label]) => {
            const active = category === value;
            return (
              <button
                key={value || "all"}
                type="button"
                aria-pressed={active}
                onClick={() => setParams(value ? { category: value } : {})}
                className={`min-h-11 rounded-full border px-5 text-base transition-colors duration-300 ${
                  active ? "border-accent bg-accent text-onaccent" : "border-line text-fg hover:border-accent"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {loading && <p className="mt-12 text-muted">Loading projects…</p>}
        {error && <p role="alert" className="mt-12 text-red-500">We couldn't load projects. Please refresh the page.</p>}
        {data && data.results.length === 0 && <p className="mt-12 text-muted">No projects in this category yet.</p>}

        <ul className="mt-12 grid list-none grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {data?.results.map((p) => (
              <motion.li
                key={p.id}
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                <ProjectCard project={p} aspect="aspect-[4/3]" />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </section>
    </>
  );
}

import { Link, useParams } from "react-router-dom";
import LazyImage from "../components/LazyImage";
import LeadForm from "../components/LeadForm";
import Rail from "../components/Rail";
import Seo from "../components/Seo";
import WordsScroll from "../components/WordsScroll";
import { useApi } from "../hooks";

export default function ProjectDetail() {
  const { slug } = useParams();
  const { data: project, error, loading } = useApi(`/projects/${slug}/`);

  if (loading) return <p className="mx-auto max-w-[1280px] px-5 py-32 text-muted">Loading project…</p>;
  if (error || !project) {
    return (
      <div className="mx-auto max-w-[1280px] px-5 py-32">
        <h1 className="font-display text-5xl">Project not found</h1>
        <Link to="/portfolio" className="link-underline mt-6 inline-block text-accent">Back to the work</Link>
      </div>
    );
  }

  const facts = [
    ["Type", project.category_label],
    ["Location", project.city],
    ["Year", project.year],
    ["Area", project.area_sqft ? `${project.area_sqft.toLocaleString("en-IN")} sq ft` : null],
  ].filter(([, value]) => value);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: project.title,
    description: project.summary,
    image: project.cover_url || undefined,
    locationCreated: { "@type": "Place", name: project.city },
  };

  return (
    <>
      <Seo
        title={`${project.title} | Interior design project in ${project.city}`}
        description={project.summary}
        path={`/portfolio/${project.slug}`}
        image={project.cover_url || undefined}
        jsonLd={jsonLd}
      />

      <article>
        <header className="mx-auto max-w-[1280px] px-5 pb-10 pt-10 md:px-8 md:pt-16">
          <Link to="/portfolio" className="link-underline text-base text-accent" data-cursor>All projects</Link>
          <p className="eyebrow mt-8">{project.category_label} · {project.city}</p>
          <h1 className="mt-3 font-display text-5xl leading-[0.98] md:text-7xl">{project.title}</h1>
        </header>

        <div className="mx-auto max-w-[1280px] px-5 md:px-8">
          <LazyImage eager src={project.cover_url} alt={project.cover_alt} aspect="aspect-[4/3] md:aspect-[21/9]" className="rounded-2xl" />
        </div>

        <div className="mx-auto grid max-w-[1280px] gap-12 px-5 py-16 md:grid-cols-12 md:px-8 md:py-24">
          <div className="md:col-span-7">
            <WordsScroll text={project.summary} className="font-display text-3xl leading-[1.2] md:text-4xl" />
            {project.description && (
              <div className="mt-8 space-y-5 text-base leading-relaxed text-fg/85 md:text-lg">
                {project.description.split(/\n\s*\n/).filter(Boolean).map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            )}
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-8 self-start border-t border-line pt-8 md:col-span-4 md:col-start-9">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="mt-1 font-display text-2xl md:text-3xl">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {project.images?.length > 0 && (
          <div className="pb-16 md:pb-24">
            <div className="mx-auto mb-8 max-w-[1280px] px-5 md:px-8">
              <h2 className="font-display text-3xl md:text-4xl">Gallery</h2>
            </div>
            <Rail label="Project gallery">
              {project.images.map((img) => (
                <li key={img.id} className="w-[78vw] shrink-0 snap-start md:w-[36vw] md:max-w-[560px]">
                  <LazyImage src={img.url} alt={img.alt} aspect="aspect-[4/3]" />
                  {img.caption && <p className="mt-3 text-sm text-muted">{img.caption}</p>}
                </li>
              ))}
            </Rail>
          </div>
        )}

        <section className="mx-auto max-w-3xl px-5 py-20 md:px-8 md:py-28">
          <LeadForm
            title={`Planning something like ${project.title}?`}
            sourcePath={`/portfolio/${project.slug}`}
            defaultProjectType={project.category}
          />
        </section>
      </article>
    </>
  );
}

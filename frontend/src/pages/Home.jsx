import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import Counter from "../components/Counter";
import Headline from "../components/Headline";
import LeadForm from "../components/LeadForm";
import ProjectCard from "../components/ProjectCard";
import Rail from "../components/Rail";
import Reveal from "../components/Reveal";
import ScrubVideo from "../components/ScrubVideo";
import Seo from "../components/Seo";
import VideoBackground from "../components/VideoBackground";
import ServiceList from "../components/ServiceList";
import Testimonials from "../components/Testimonials";
import WordsScroll from "../components/WordsScroll";
import { useApi } from "../hooks";

export default function Home() {
  const { data: site } = useApi("/site/");
  const { data: services } = useApi("/services/");
  const { data: projects } = useApi("/projects/?page_size=12");
  const { data: testimonials } = useApi("/testimonials/");
  const list = projects?.results ?? [];
  const hero = list.find((p) => p.is_featured) ?? list[0];

  const jsonLd = site && {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: site.studio_name,
    description: site.intro,
    telephone: site.phone || undefined,
    email: site.email || undefined,
    address: site.address || undefined,
    areaServed: site.service_area || undefined,
  };

  return (
    <>
      <Seo
        title={site ? `${site.studio_name} | ${site.tagline}` : "Interior design studio"}
        description={site?.intro}
        path="/"
        jsonLd={jsonLd}
      />

      {/* ---------- Hero: looping background film with the studio headline ---------- */}
      <section className="relative isolate flex min-h-[calc(100svh-68px)] items-end overflow-hidden">
        <VideoBackground src={site?.hero_video_url} poster={hero?.cover_url} images={list.map((p) => p.cover_url).filter(Boolean)} scrim="from-canvas/0 via-canvas/35 to-canvas" />
        <div className="relative mx-auto w-full max-w-[1280px] px-5 pb-12 pt-32 md:px-8 md:pb-20">
          <Headline
            as="h1"
            text={site?.tagline ?? ""}
            delay={0.2}
            stagger={0.07}
            className="max-w-4xl font-display text-[clamp(2.6rem,6vw,5.25rem)] leading-[0.98]"
          />
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.6 }}
            className="mt-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between"
          >
            <p className="max-w-md text-base leading-relaxed text-fg/90 md:text-lg">{site?.intro}</p>
            <div className="flex flex-wrap gap-3">
              <Link to="/portfolio" className="btn-primary" data-cursor>See our work</Link>
              <Link to="/contact" className="btn-ghost" data-cursor>Book a free call</Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ---------- Studio intro ---------- */}
      <section className="mx-auto grid max-w-[1280px] gap-6 px-5 py-20 md:grid-cols-12 md:px-8 md:py-28">
        <p className="eyebrow md:col-span-3">About the studio</p>
        <WordsScroll
          text={`Homes and workspaces designed around how people actually live. Clear layouts, durable materials and a palette that gets better with age. ${site?.service_area ? `We work across ${site.service_area}.` : ""}`}
          className="font-display text-3xl leading-[1.2] md:col-span-9 md:text-[2.6rem]"
        />
      </section>

      {/* ---------- Selected work ---------- */}
      <div className="mx-auto flex max-w-[1280px] items-end justify-between gap-6 px-5 pb-10 md:px-8">
        <Headline as="h2" text="Selected work" onView className="font-display text-4xl leading-none md:text-5xl" />
        <Link to="/portfolio" className="link-underline shrink-0 text-base text-accent" data-cursor>All projects</Link>
      </div>
      {list.length > 0 && (
        <Rail label="Selected projects">
          {list.map((p) => (
            <li key={p.id} className="w-[78vw] shrink-0 snap-start md:w-[30vw] md:max-w-[440px]">
              <ProjectCard project={p} aspect="aspect-[4/3]" />
            </li>
          ))}
        </Rail>
      )}

      {/* ---------- Walkthrough ---------- */}
      <div className="mt-20 md:mt-28">
        <ScrubVideo
          src={site?.walkthrough_video_url}
          poster={list[1]?.cover_url ?? hero?.cover_url}
          title="A walkthrough of a recent home"
          chapters={["The living room", "The kitchen"]}
        />
      </div>

      {/* ---------- Services ---------- */}
      <section className="mx-auto max-w-[1280px] px-5 py-20 md:px-8 md:py-28">
        <div className="mb-10 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <Headline as="h2" text="Services and starting prices" onView className="font-display text-4xl leading-none md:text-5xl" />
          <p className="max-w-sm text-muted">Every service starts with a free call, so you know what to expect before you commit.</p>
        </div>
        <ServiceList items={services ?? []} />
      </section>

      {/* ---------- Numbers ---------- */}
      <section className="mx-auto grid max-w-[1280px] gap-10 px-5 py-16 sm:grid-cols-3 md:px-8">
        {[
          [projects?.count ?? 0, "Projects in the portfolio"],
          [services?.length ?? 0, "Ways we can help"],
          [testimonials?.length ?? 0, "Client reviews published"],
        ].map(([value, label], i) => (
          <Reveal key={label} delay={i * 0.08} direction="none">
            <p className="font-display text-6xl leading-none text-accent md:text-7xl">
              <Counter to={value} />
            </p>
            <p className="mt-3 text-muted">{label}</p>
          </Reveal>
        ))}
      </section>

      <Testimonials />

      {/* ---------- Enquiry ---------- */}
      <section id="enquire" className="mx-auto grid max-w-[1280px] gap-12 px-5 py-20 md:grid-cols-12 md:px-8 md:py-28">
        <div className="md:col-span-5">
          <Headline as="h2" text="Start with a conversation" onView className="font-display text-4xl leading-tight md:text-5xl" />
          <ol className="mt-8 space-y-6">
            {[
              ["Send an enquiry", "Tell us about your space and what you need."],
              ["Free discovery call", "We talk through goals, timing and budget."],
              ["Proposal within 5 days", "A clear scope, fee breakdown and next steps."],
            ].map(([title, text], i) => (
              <li key={title} className="grid grid-cols-[2.5rem_1fr] gap-4">
                <span className="font-display text-3xl text-accent">{i + 1}</span>
                <div>
                  <p className="font-medium">{title}</p>
                  <p className="mt-1 text-muted">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="md:col-span-7">
          <LeadForm sourcePath="/" />
        </div>
      </section>
    </>
  );
}

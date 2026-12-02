import { Link } from "react-router-dom";
import Headline from "../components/Headline";
import Seo from "../components/Seo";
import ServiceList from "../components/ServiceList";
import { useApi } from "../hooks";

export default function Services() {
  const { data: services, error, loading } = useApi("/services/");

  return (
    <>
      <Seo
        title="Interior design services and starting prices"
        description="Full-home design, kitchen and bathroom design, e-design and commercial interiors, with transparent starting prices."
        path="/services"
      />
      <section className="mx-auto max-w-[1280px] px-5 pb-20 pt-12 md:px-8 md:pt-20">
        <p className="eyebrow">Services</p>
        <Headline as="h1" text="Choose how we work with you" className="mt-3 max-w-3xl font-display text-5xl leading-none md:text-6xl" />
        <p className="mt-5 max-w-xl text-base text-muted md:text-lg">
          Every service starts with a free call, so you know what to expect before you commit.
        </p>

        {loading && <p className="mt-12 text-muted">Loading services…</p>}
        {error && <p role="alert" className="mt-12 text-red-500">We couldn't load services right now.</p>}

        <div className="mt-12">
          <ServiceList items={services ?? []} detailed />
        </div>

        <div className="card mt-16 flex flex-col items-start justify-between gap-6 p-8 md:flex-row md:items-center md:p-12">
          <div>
            <h2 className="font-display text-3xl md:text-4xl">Not sure which service fits?</h2>
            <p className="mt-2 text-muted">A 20-minute call is free. We will suggest the right option.</p>
          </div>
          <Link to="/contact" className="btn-primary" data-cursor>Book a free call</Link>
        </div>
      </section>
    </>
  );
}

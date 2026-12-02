import Seo from "../components/Seo";
import LeadForm from "../components/LeadForm";
import { useApi } from "../hooks";

export default function Contact() {
  const { data: site } = useApi("/site/");

  return (
    <>
      <Seo title="Contact us | Book a free interior design call" description="Book a free discovery call or send an enquiry. We reply within one business day." path="/contact" />
      <section className="mx-auto grid max-w-[1280px] gap-12 px-5 pb-20 pt-12 md:grid-cols-12 md:gap-10 md:px-8 md:pt-20">
        <div className="md:col-span-5">
          <p className="eyebrow">Contact</p>
          <h1 className="mt-3 font-display text-5xl leading-none md:text-6xl">Let's talk about your space</h1>
          <p className="mt-5 text-base text-muted md:text-lg">Send an enquiry or call us directly. The first conversation is free.</p>
          <dl className="mt-10 space-y-6 border-t border-line pt-8">
            {site?.phone && (
              <div>
                <dt className="text-sm text-muted">Phone</dt>
                <dd className="mt-1 text-lg">
                  <a className="link-underline text-accent" href={`tel:${site.phone.replace(/\s/g, "")}`}>{site.phone}</a>
                </dd>
              </div>
            )}
            {site?.email && (
              <div>
                <dt className="text-sm text-muted">Email</dt>
                <dd className="mt-1 text-lg">
                  <a className="link-underline text-accent" href={`mailto:${site.email}`}>{site.email}</a>
                </dd>
              </div>
            )}
            {site?.address && (
              <div>
                <dt className="text-sm text-muted">Studio</dt>
                <dd className="mt-1 text-lg">{site.address}</dd>
              </div>
            )}
            {site?.service_area && (
              <div>
                <dt className="text-sm text-muted">Service area</dt>
                <dd className="mt-1 text-lg">{site.service_area}</dd>
              </div>
            )}
          </dl>
        </div>
        <div className="md:col-span-7">
          <LeadForm sourcePath="/contact" />
        </div>
      </section>
    </>
  );
}

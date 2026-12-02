import { Link, useParams } from "react-router-dom";
import LeadForm from "../components/LeadForm";
import Seo from "../components/Seo";
import { formatDate } from "../format";
import { useApi } from "../hooks";

export default function Post() {
  const { slug } = useParams();
  const { data: post, error, loading } = useApi(`/posts/${slug}/`);

  if (loading) return <p className="mx-auto max-w-2xl px-5 py-32 text-muted">Loading article…</p>;
  if (error || !post) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-32">
        <h1 className="font-display text-5xl">Article not found</h1>
        <Link to="/journal" className="link-underline mt-6 inline-block text-accent">Back to the journal</Link>
      </div>
    );
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.published_at,
  };

  return (
    <>
      <Seo title={`${post.title} | Journal`} description={post.excerpt} path={`/journal/${post.slug}`} jsonLd={jsonLd} />
      <article className="mx-auto max-w-2xl px-5 pb-20 pt-12 md:pt-20">
        <Link to="/journal" className="link-underline text-base text-accent">Back to the journal</Link>
        <time dateTime={post.published_at} className="mt-8 block text-sm text-accent">{formatDate(post.published_at)}</time>
        <h1 className="mt-3 font-display text-4xl leading-tight md:text-5xl">{post.title}</h1>
        <div className="mt-8 space-y-6 text-lg leading-relaxed text-fg/90">
          {post.body.split(/\n\s*\n/).filter(Boolean).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <div className="mt-20">
          <LeadForm title="Have a project in mind?" sourcePath={`/journal/${post.slug}`} />
        </div>
      </article>
    </>
  );
}

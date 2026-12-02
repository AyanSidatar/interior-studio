import { Link } from "react-router-dom";
import Seo from "../components/Seo";
import { formatDate } from "../format";
import { useApi } from "../hooks";

export default function Journal() {
  const { data, error, loading } = useApi("/posts/?page_size=24");

  return (
    <>
      <Seo title="Journal | Interior design tips and guides" description="Practical guides on interior design costs, layouts, lighting and materials." path="/journal" />
      <section className="mx-auto max-w-[1280px] px-5 pb-20 pt-12 md:px-8 md:pt-20">
        <p className="eyebrow">Journal</p>
        <h1 className="mt-3 font-display text-5xl leading-none md:text-6xl">Ideas and guides</h1>
        <p className="mt-4 max-w-xl text-base text-muted md:text-lg">Practical guides for planning your home or workspace.</p>

        {loading && <p className="mt-12 text-muted">Loading articles…</p>}
        {error && <p role="alert" className="mt-12 text-red-500">We couldn't load articles right now.</p>}
        {data && data.results.length === 0 && <p className="mt-12 text-muted">Articles coming soon.</p>}

        <ul className="mt-12 grid list-none gap-6 md:grid-cols-2">
          {data?.results.map((post) => (
            <li key={post.id}>
              <Link to={`/journal/${post.slug}`} className="card group block h-full p-7 transition-colors duration-300 hover:border-accent md:p-9" data-cursor>
                <time dateTime={post.published_at} className="text-sm text-accent">{formatDate(post.published_at)}</time>
                <h2 className="mt-3 font-display text-3xl leading-tight group-hover:text-accent md:text-4xl">{post.title}</h2>
                <p className="mt-3 text-base text-muted">{post.excerpt}</p>
                <p className="mt-6 text-sm font-medium text-accent">Read the article</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

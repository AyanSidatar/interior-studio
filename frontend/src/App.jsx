import { lazy, Suspense, useEffect } from "react";
import { MotionConfig } from "framer-motion";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import Layout from "./components/Layout";

// Code-split each page so visitors download only what they need.
const Home = lazy(() => import("./pages/Home"));
const Portfolio = lazy(() => import("./pages/Portfolio"));
const ProjectDetail = lazy(() => import("./pages/ProjectDetail"));
const Services = lazy(() => import("./pages/Services"));
const Journal = lazy(() => import("./pages/Journal"));
const Post = lazy(() => import("./pages/Post"));
const Contact = lazy(() => import("./pages/Contact"));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}

function NotFound() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-32 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-4 font-display text-6xl">Page not found</h1>
      <p className="mt-4 text-muted">The page you're looking for has moved.</p>
      <Link to="/" className="btn-primary mt-8">
        Back to home
      </Link>
    </div>
  );
}

export default function App() {
  return (
    // "user" makes every framer-motion animation honour the OS reduced-motion setting.
    <MotionConfig reducedMotion="user">
      <ScrollToTop />
      <Suspense fallback={<div className="grid min-h-screen place-items-center font-display text-2xl text-muted">Loading…</div>}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="portfolio" element={<Portfolio />} />
            <Route path="portfolio/:slug" element={<ProjectDetail />} />
            <Route path="services" element={<Services />} />
            <Route path="journal" element={<Journal />} />
            <Route path="journal/:slug" element={<Post />} />
            <Route path="contact" element={<Contact />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
      <Analytics />
    </MotionConfig>
  );
}

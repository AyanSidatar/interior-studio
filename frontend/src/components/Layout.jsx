import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useApi } from "../hooks";
import { applyTheme, getStoredTheme } from "../theme";
import ChatWidget from "./ChatWidget";
import Cursor from "./Cursor";
import SmoothScroll from "./SmoothScroll";

const NAV = [
  { to: "/portfolio", label: "Work" },
  { to: "/services", label: "Services" },
  { to: "/journal", label: "Journal" },
  { to: "/contact", label: "Contact" },
];

function ThemeToggle({ theme, onToggle }) {
  const dark = theme === "dark";
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line transition-colors duration-300 hover:border-accent hover:text-accent"
    >
      {dark ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        </svg>
      )}
    </button>
  );
}

export default function Layout() {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState(getStoredTheme);
  const location = useLocation();
  const { data: site } = useApi("/site/");
  const name = site?.studio_name ?? "Interior Studio";

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduce) return setTheme(next);
    document.startViewTransition(() => {
      applyTheme(next);
      setTheme(next);
    });
  };

  return (
    <div className="flex min-h-screen flex-col">
      <SmoothScroll />
      <Cursor />

      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur-md">
        <div className="mx-auto flex h-[68px] max-w-[1280px] items-center justify-between gap-4 px-5 md:px-8">
          <Link to="/" className="truncate font-display text-2xl leading-none" data-cursor>
            {name}
          </Link>

          <nav className="hidden items-center gap-7 md:flex" aria-label="Main">
            {NAV.slice(0, 3).map((item) => (
              <NavLink key={item.to} to={item.to} data-cursor className="link-underline text-[0.95rem] text-muted transition-colors hover:text-fg aria-[current=page]:text-fg">
                {item.label}
              </NavLink>
            ))}
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
            <Link to="/contact" className="btn-primary min-h-10 px-5 py-2 text-sm" data-cursor>
              Book a call
            </Link>
          </nav>

          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
            <button
              type="button"
              className="min-h-11 rounded-full border border-line px-5 text-base"
              aria-expanded={open}
              aria-controls="mobile-nav"
              onClick={() => setOpen((o) => !o)}
            >
              {open ? "Close" : "Menu"}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {open && (
            <motion.nav
              id="mobile-nav"
              aria-label="Mobile"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-x-0 bottom-0 top-[68px] overflow-y-auto bg-canvas px-5 md:hidden"
            >
              {NAV.map((item) => (
                <NavLink key={item.to} to={item.to} className="block border-b border-line py-5 font-display text-4xl">
                  {item.label}
                </NavLink>
              ))}
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <main id="main" className="flex-1">
        <Outlet />
      </main>

      {site?.chat_enabled && <ChatWidget greeting={site.chat_greeting} />}

      <footer className="mt-24 border-t border-line bg-surface">
        <div className="mx-auto grid max-w-[1280px] gap-10 px-5 py-14 md:grid-cols-12 md:px-8">
          <div className="md:col-span-5">
            <p className="font-display text-3xl leading-tight">{name}</p>
            {site?.tagline && <p className="mt-3 max-w-sm text-muted">{site.tagline}</p>}
          </div>
          <div className="space-y-2 md:col-span-3 md:col-start-7">
            <p className="eyebrow mb-3">Studio</p>
            {site?.address && <p className="text-muted">{site.address}</p>}
            {site?.phone && (
              <p>
                <a className="link-underline hover:text-accent" href={`tel:${site.phone.replace(/\s/g, "")}`}>{site.phone}</a>
              </p>
            )}
            {site?.email && (
              <p>
                <a className="link-underline hover:text-accent" href={`mailto:${site.email}`}>{site.email}</a>
              </p>
            )}
          </div>
          <div className="space-y-2 md:col-span-2">
            <p className="eyebrow mb-3">Follow</p>
            {site?.instagram_url && (
              <p>
                <a className="link-underline hover:text-accent" href={site.instagram_url} target="_blank" rel="noopener noreferrer">Instagram</a>
              </p>
            )}
            <p>
              <Link className="link-underline hover:text-accent" to="/journal">Journal</Link>
            </p>
          </div>
        </div>
        <p className="border-t border-line px-5 py-5 text-center text-sm text-muted">
          © {new Date().getFullYear()} {name}. All rights reserved.
        </p>
      </footer>
    </div>
  );
}

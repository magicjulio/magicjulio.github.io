import { useState } from "react";
import { BrowserRouter as Router, Routes, Route, Link, NavLink } from "react-router-dom";
import { Menu, Moon, Sun, X } from "lucide-react";
import Home from "./pages/Home";
import Certifications from "./pages/Certifications";
import Books from "./pages/Books";
import Blogs from "./pages/Blogs";
import Cv from "./pages/Cv";
import Flag from "./pages/Flag";
import { PreferencesProvider } from "./components/Preferences";
import { usePreferences } from "./components/preferences-context";
import { L } from "./components/l";

const navLinks = [
  { to: "/", label: L("Home", "Start") },
  { to: "/certifications", label: L("Certifications", "Zertifikate") },
  { to: "/books", label: L("Books", "Bücher") },
  { to: "/blogs", label: L("Blogs", "Blogs") },
  { to: "/cv", label: L("CV", "Lebenslauf") },
  { to: "/flag", label: "flag" },
];

const navLinkClass = ({ isActive }) =>
  isActive ? "text-zinc-100" : "text-zinc-400 transition hover:text-zinc-100";

const iconButtonClass =
  "inline-flex items-center justify-center rounded-full border-0 bg-transparent p-2 text-zinc-400 transition hover:text-zinc-100 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400";

function LanguageToggle() {
  const { lang, setLang } = usePreferences();

  return (
    <div
      role="group"
      aria-label="Language / Sprache"
      className="inline-flex items-center rounded-full border border-zinc-800 p-[3px] text-[11px] leading-none"
    >
      {["en", "de"].map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          aria-label={code === "en" ? "English" : "Deutsch"}
          className={`btn-plain !rounded-full !px-2 !py-1 font-medium uppercase tracking-wider transition ${
            lang === code ? "!bg-zinc-200 text-zinc-900" : "text-zinc-500 hover:text-zinc-300"
          }`}
        >
          {code}
        </button>
      ))}
    </div>
  );
}

function ThemeToggle() {
  const { theme, toggleTheme, t } = usePreferences();
  const label =
    theme === "light"
      ? t(L("Switch to dark mode", "Zum dunklen Modus wechseln"))
      : t(L("Switch to light mode", "Zum hellen Modus wechseln"));

  return (
    <button type="button" onClick={toggleTheme} aria-label={label} title={label} className={iconButtonClass}>
      {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
    </button>
  );
}

function Shell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { t } = usePreferences();

  return (
    <div className="bg-zinc-950 text-zinc-100 min-h-screen font-sans overflow-x-hidden">
      {/* Navbar */}
      <nav className="fixed inset-x-0 top-0 z-50 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-6 sm:px-8">
          <Link
            to="/"
            className="font-mono text-sm text-zinc-100 hover:text-zinc-100"
            onClick={() => setMenuOpen(false)}
          >
            julius<span className="text-zinc-500">.py</span>
          </Link>
          <div className="flex items-center gap-4 md:gap-6">
            {/* Desktop Links */}
            <ul className="hidden items-center gap-6 text-sm md:flex">
              {navLinks.map((link) => (
                <li key={link.to}>
                  <NavLink to={link.to} end className={navLinkClass}>
                    {t(link.label)}
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="flex items-center gap-1">
              <LanguageToggle />
              <ThemeToggle />
              {/* Hamburger Button */}
              <button
                type="button"
                className={`-mr-2 md:hidden ${iconButtonClass}`}
                onClick={() => setMenuOpen(!menuOpen)}
                aria-label={t(L("Toggle menu", "Menü umschalten"))}
                aria-expanded={menuOpen}
              >
                {menuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>
        </div>
        {/* Mobile Menu */}
        {menuOpen && (
          <ul className="border-t border-zinc-800/80 px-6 py-2 text-sm md:hidden">
            {navLinks.map((link) => (
              <li key={link.to}>
                <NavLink
                  to={link.to}
                  end
                  className={(state) => `block py-2 ${navLinkClass(state)}`}
                  onClick={() => setMenuOpen(false)}
                >
                  {t(link.label)}
                </NavLink>
              </li>
            ))}
          </ul>
        )}
      </nav>

      {/* Page Content */}
      <div className="pt-14">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/certifications" element={<Certifications />} />
          <Route path="/books" element={<Books />} />
          <Route path="/blogs" element={<Blogs />} />
          <Route path="/cv" element={<Cv />} />
          <Route path="/flag" element={<Flag />} />
        </Routes>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <PreferencesProvider>
      <Router basename={import.meta.env.BASE_URL}>
        <Shell />
      </Router>
    </PreferencesProvider>
  );
}

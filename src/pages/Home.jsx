import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Star } from "lucide-react";
import { Page, PageHeader, Section, inlineLinkClass } from "../components/Page";
import InterestCloud from "../components/InterestCloud";
import LifeLayer, { LifeStatus } from "../components/LifeLayer";
import { usePreferences } from "../components/preferences-context";
import { L } from "../components/l";

const GITHUB_REPOS_URL =
  "https://api.github.com/users/magicjulio/repos?sort=updated&per_page=100";
const GITHUB_PROFILE_URL = "https://github.com/magicjulio";
const LINKEDIN_URL = "https://www.linkedin.com/in/julius-gro%C3%9Ferode-20219b222/";
const EMAIL = "julius@grossero.de";

const hiddenRepoNames = new Set(["magicjulio", "magicjulio.github.io"]);
const INITIAL_PROJECT_COUNT = 10;

// GitHub's own colours for the languages in my repos.
const languageColors = {
  Python: "#3572A5",
  JavaScript: "#f1e05a",
  TypeScript: "#3178c6",
  Java: "#b07219",
  "Jupyter Notebook": "#DA5B0B",
  HTML: "#e34c26",
  CSS: "#663399",
  C: "#555555",
  "C#": "#178600",
  PowerShell: "#012456",
};

const textLinkClass =
  "group inline-flex items-center gap-1 text-zinc-200 transition hover:text-cyan-300";
const controlBase =
  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-normal transition focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 disabled:pointer-events-none disabled:opacity-40";
const controlQuiet = `${controlBase} border-zinc-800 bg-transparent text-zinc-300 hover:border-zinc-600 hover:text-zinc-100`;

function formatDate(date, lang) {
  return new Intl.DateTimeFormat(lang, {
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

function ProjectRow({ project }) {
  const { t, lang } = usePreferences();

  return (
    <li className="group relative flex flex-col gap-2 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-10">
      <div className="min-w-0">
        <a
          href={project.repoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-sm text-zinc-100 transition after:absolute after:inset-0 group-hover:text-cyan-300"
        >
          {project.name}
        </a>
        {project.description && (
          <p className="mt-1 text-sm leading-6 text-zinc-400">{project.description}</p>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-zinc-500">
        {project.homepage && (
          <a
            href={project.homepage}
            target="_blank"
            rel="noopener noreferrer"
            className="relative z-10 inline-flex items-center gap-1 text-zinc-300 hover:text-cyan-300"
          >
            Live <ArrowUpRight size={12} />
          </a>
        )}
        {project.language && (
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2 ring-1 ring-inset ring-white/15"
              style={{ backgroundColor: languageColors[project.language] ?? "#71717a" }}
            />
            {project.language}
          </span>
        )}
        {project.stars > 0 && (
          <span className="inline-flex items-center gap-1">
            <Star size={12} aria-hidden="true" />
            {project.stars}
            <span className="sr-only"> {t(L("stars", "Sterne"))}</span>
          </span>
        )}
        <span className="tabular-nums sm:w-16 sm:text-right">
          {formatDate(project.updatedAt, lang)}
        </span>
      </div>
    </li>
  );
}

export default function Home() {
  const { t, lang } = usePreferences();
  const [projects, setProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [projectsError, setProjectsError] = useState(false);
  const [showAllProjects, setShowAllProjects] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchProjects() {
      try {
        const response = await fetch(GITHUB_REPOS_URL, {
          signal: controller.signal,
          headers: {
            Accept: "application/vnd.github+json",
          },
        });

        if (!response.ok) {
          throw new Error("GitHub repositories could not be loaded.");
        }

        const repos = await response.json();
        const visibleRepos = repos
          .filter(
            (repo) =>
              !repo.archived && !repo.fork && !hiddenRepoNames.has(repo.name)
          )
          .map((repo) => ({
            id: repo.id,
            name: repo.name,
            description: repo.description,
            language: repo.language,
            stars: repo.stargazers_count,
            updatedAt: repo.pushed_at || repo.updated_at,
            repoUrl: repo.html_url,
            homepage: repo.homepage,
          }));

        setProjects(visibleRepos);
      } catch (error) {
        if (error.name !== "AbortError") {
          setProjectsError(true);
        }
      } finally {
        setProjectsLoading(false);
      }
    }

    fetchProjects();

    return () => controller.abort();
  }, []);

  const visibleProjects = showAllProjects
    ? projects
    : projects.slice(0, INITIAL_PROJECT_COUNT);

  return (
    <LifeLayer>
      <Page className="pb-12 !pt-20 sm:!pt-28">
        <PageHeader
          title="Julius Grosserode"
          intro={
            lang === "de" ? (
              <>
                Ich studiere Informatik an der Leibniz Universität Hannover. Mein Hauptinteresse gilt der technischen KI-Sicherheit.
                Ich bin Gründer und Leiter von{" "}
                <a
                  href="https://ai-safety-hannover.de/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={inlineLinkClass}
                >
                  AI Safety Hannover
                </a>{" "}
                sowie des offiziellen CTF-Teams der LUH.
              </>
            ) : (
              <>
                I study computer science at Leibniz University Hannover. My main
                interest is technical AI safety. I am the founder and leader of{" "}
                <a
                  href="https://ai-safety-hannover.de/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={inlineLinkClass}
                >
                  AI Safety Hannover
                </a>{" "}
                and the university's CTF team.
              </>
            )
          }
        >
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <li>
              <Link to="/cv" className={textLinkClass}>
                {t(L("Read my CV", "Mein Lebenslauf"))}
                <ArrowRight size={14} className="text-zinc-500 group-hover:text-cyan-300" />
              </Link>
            </li>
            <li>
              <a
                href={GITHUB_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={textLinkClass}
              >
                GitHub
                <ArrowUpRight size={14} className="text-zinc-500 group-hover:text-cyan-300" />
              </a>
            </li>
            <li>
              <a
                href={LINKEDIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={textLinkClass}
              >
                LinkedIn
                <ArrowUpRight size={14} className="text-zinc-500 group-hover:text-cyan-300" />
              </a>
            </li>
          </ul>
        </PageHeader>

        <div className="mt-20 space-y-20">
          <Section id="about" label={t(L("About", "Über mich"))}>
            <InterestCloud />
          </Section>

          <Section
            id="projects"
            label={t(L("Projects", "Projekte"))}
            action={
              <a
                href={`${GITHUB_PROFILE_URL}?tab=repositories`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-zinc-400 transition hover:text-zinc-100"
              >
                {t(L("All repositories on GitHub", "Alle Repositories auf GitHub"))} <ArrowUpRight size={12} />
              </a>
            }
          >
            {projectsLoading && (
              <ul aria-hidden="true" data-life-solid className="-mt-4 divide-y divide-zinc-900">
                {[0, 1, 2, 3].map((item) => (
                  <li key={item} className="py-4">
                    <div className="h-3.5 w-40 rounded-sm bg-zinc-900 motion-safe:animate-pulse" />
                    <div className="mt-2.5 h-3 w-full max-w-md rounded-sm bg-zinc-900 motion-safe:animate-pulse" />
                  </li>
                ))}
              </ul>
            )}

            {projectsError && (
              <p className="text-[15px] text-zinc-400">
                {t(
                  L(
                    "The project list couldn't be loaded from GitHub.",
                    "Die Projektliste konnte nicht von GitHub geladen werden."
                  )
                )}{" "}
                <a
                  href={`${GITHUB_PROFILE_URL}?tab=repositories`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={inlineLinkClass}
                >
                  {t(L("Browse them on GitHub", "Direkt auf GitHub ansehen"))}
                </a>
                .
              </p>
            )}

            {!projectsLoading && !projectsError && (
              <>
                <ul data-life-solid className="-mt-4 divide-y divide-zinc-900">
                  {visibleProjects.map((project) => (
                    <ProjectRow key={project.id} project={project} />
                  ))}
                </ul>
                {!showAllProjects && projects.length > INITIAL_PROJECT_COUNT && (
                  <button
                    type="button"
                    onClick={() => setShowAllProjects(true)}
                    className={`mt-4 ${controlQuiet}`}
                  >
                    {t(
                      L(
                        `Show all ${projects.length} repositories`,
                        `Alle ${projects.length} Repositories anzeigen`
                      )
                    )}
                  </button>
                )}
              </>
            )}
          </Section>

          <Section id="contact" label={t(L("Contact", "Kontakt"))}>
            <p className="text-[15px] text-zinc-400">
              {t(L("I'm open to work.", "Ich bin offen für neue Jobs."))}
            </p>
            <a
              href={`mailto:${EMAIL}`}
              className="mt-2 inline-block font-serif text-3xl font-normal text-zinc-50 transition hover:text-cyan-300 sm:text-5xl"
            >
              {EMAIL}
            </a>
          </Section>
        </div>

        <footer className="mt-24 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-zinc-900 pt-6 font-mono text-xs text-zinc-600">
          <span>Hannover, {new Date().getFullYear()}</span>
          <LifeStatus />
          <a
            href="https://github.com/magicjulio/julius"
            target="_blank"
            rel="noopener noreferrer"
            className="font-normal text-zinc-500 transition hover:text-zinc-300"
          >
            {t(L("Source on GitHub", "Quellcode auf GitHub"))}
          </a>
        </footer>
      </Page>
    </LifeLayer>
  );
}

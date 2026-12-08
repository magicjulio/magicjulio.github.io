import { ArrowUpRight } from "lucide-react";
import { Page, PageHeader, Section } from "../components/Page";
import { usePreferences } from "../components/preferences-context";
import { L } from "../components/l";

const blogs = [
  {
    name: "Medium",
    href: "https://medium.com/@julius.grosserode.19",
    host: "medium.com",
    description: L(
      "Technical blog about what I learn in bug bounty hunting, explaining different types of vulnerabilities.",
      "Technischer Blog über das, was ich beim Bug-Bounty-Hunting lerne, mit Erklärungen zu verschiedenen Arten von Schwachstellen."
    ),
  },
  {
    name: "Substack",
    href: "https://juliuspy.substack.com/",
    host: "juliuspy.substack.com",
    description: L(
      "Philosophy and politics. Not very active at the moment.",
      "Philosophie und Politik. Gerade nicht sehr aktiv."
    ),
  },
  {
    name: "Dreierlei",
    href: "https://www.instagram.com/dreierlei6/",
    host: "instagram.com/dreierlei6",
    description: L("A blog on Instagram.", "Ein Blog auf Instagram."),
  },
];

export default function Blogs() {
  const { t } = usePreferences();

  return (
    <Page>
      <PageHeader
        title="Blogs"
        intro={t(L("I write about security and philosophy.", "Ich schreibe über IT-Sicherheit und Philosophie."))}
      />

      <div className="mt-14 space-y-16">
        <Section label={t(L("Where I write", "Wo ich schreibe"))}>
          <ul className="-mt-5 divide-y divide-zinc-900">
            {blogs.map((blog) => (
              <li
                key={blog.name}
                className="group relative flex flex-col gap-2 py-5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-10"
              >
                <div className="min-w-0 max-w-2xl">
                  <a
                    href={blog.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-serif text-2xl font-normal text-zinc-50 transition after:absolute after:inset-0 group-hover:text-cyan-300"
                  >
                    {blog.name}
                  </a>
                  <p className="mt-1 text-[15px] leading-7 text-zinc-400">{t(blog.description)}</p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs text-zinc-500 group-hover:text-zinc-300">
                  {blog.host}
                  <ArrowUpRight size={12} />
                </span>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </Page>
  );
}

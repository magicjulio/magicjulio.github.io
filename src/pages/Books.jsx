import { ArrowUpRight } from "lucide-react";
import { Page, PageHeader, labelClass } from "../components/Page";
import { usePreferences } from "../components/preferences-context";
import { L } from "../components/l";
import { asset } from "../components/asset";

const books = [
  {
    title: "Gedanken um 3 Uhr nachts",
    kind: L("Essays", "Essays"),
    cover: asset("/cover1.webp"),
    description: L(
      "A collection of philosophical essays on a wide range of topics.",
      "Eine Sammlung von philosophischen Essays über eine große Breite an Themen."
    ),
    shop: { label: "Amazon", href: "https://amzn.eu/d/4QYHuPu" },
  },
  {
    title: "Alles was nichts bedeutet",
    kind: L("Short story", "Kurzgeschichte"),
    cover: asset("/cover2.webp"),
    description: L(
      "A philosophical short story about the meaning of life.",
      "Eine philosophische Kurzgeschichte über den Sinn des Lebens."
    ),
    shop: {
      label: "Thalia",
      href: "https://www.thalia.de/shop/home/artikeldetails/A1069583813",
    },
  },
];

export default function Books() {
  const { t, lang } = usePreferences();

  return (
    <Page>
      <PageHeader
        title={t(L("Books", "Bücher"))}
        intro={t(
          L(
            "I have written two books on philosophy, both in German.",
            "Ich habe zwei Bücher über Philosophie geschrieben."
          )
        )}
      />

      <ul className="mt-14 space-y-12">
        {books.map((book) => (
          <li
            key={book.title}
            className="flex flex-col gap-6 border-t border-zinc-800/80 pt-8 sm:flex-row sm:gap-10"
          >
            <img
              src={book.cover}
              alt={t(L(`Cover of ${book.title}`, `Cover von ${book.title}`))}
              className="w-36 shrink-0 self-start rounded-sm shadow-[0_16px_40px_-12px_rgb(0_0_0/0.9)] ring-1 ring-white/10 sm:w-44"
            />
            <div className="min-w-0 max-w-xl">
              <p className={labelClass}>{t(book.kind)}</p>
              <h2 lang="de" className="mt-2 font-serif text-3xl leading-tight text-zinc-50">
                {book.title}
              </h2>
              <p lang={lang} className="mt-3 text-[15px] leading-7 text-zinc-400">
                {t(book.description)}
              </p>
              <a
                href={book.shop.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group mt-5 inline-flex items-center gap-1 text-sm text-zinc-200 transition hover:text-cyan-300"
              >
                {t(L(`Order on ${book.shop.label}`, `Bei ${book.shop.label} bestellen`))}
                <ArrowUpRight size={14} className="text-zinc-500 group-hover:text-cyan-300" />
              </a>
            </div>
          </li>
        ))}
      </ul>
    </Page>
  );
}

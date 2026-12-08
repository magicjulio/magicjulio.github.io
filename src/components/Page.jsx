/** Layout pieces shared by the pages, so they all read as one site. */

export const labelClass = "text-[11px] uppercase tracking-[0.2em] text-zinc-500";
export const inlineLinkClass =
  "text-zinc-200 underline decoration-zinc-600 underline-offset-4 transition hover:text-cyan-300 hover:decoration-cyan-300";
export function Page({ children, className = "pb-24" }) {
  return (
    <div className={`mx-auto max-w-5xl px-6 pt-14 sm:px-8 ${className}`}>{children}</div>
  );
}

export function PageHeader({ title, intro, children }) {
  return (
    <header className="max-w-2xl">
      <h1 className="font-serif !text-4xl font-normal tracking-tight text-balance text-zinc-50 sm:!text-5xl">
        {title}
      </h1>
      {intro && <p className="mt-5 text-[17px] leading-8 text-zinc-400">{intro}</p>}
      {children}
    </header>
  );
}

export function Section({ id, label, action, children }) {
  return (
    <section id={id} className="scroll-mt-20 border-t border-zinc-800/80 pt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 className={labelClass}>{label}</h2>
        {action}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

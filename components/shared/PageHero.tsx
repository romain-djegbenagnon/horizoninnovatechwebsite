type PageHeroProps = {
  eyebrow: string;
  title: string;
  text?: string;
};

export function PageHero({ eyebrow, title, text }: PageHeroProps) {
  return (
    <section className="blueprint-grid relative overflow-hidden bg-[var(--color-navy-950)] pb-16 pt-40 sm:pb-20 sm:pt-44">
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[var(--color-brand-600)]/20 blur-3xl"
        aria-hidden
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="flex items-center gap-3 text-[13px] font-bold uppercase tracking-[0.22em] text-[var(--color-brand-400)]">
          <span className="hazard h-2.5 w-8 rounded-sm" aria-hidden />
          {eyebrow}
        </p>
        <h1 className="font-display mt-5 max-w-3xl text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl">
          {title}
        </h1>
        {text && <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-white/70">{text}</p>}
      </div>
      <div className="hazard absolute inset-x-0 bottom-0 h-2" aria-hidden />
    </section>
  );
}

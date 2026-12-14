type SectionHeadingProps = {
  eyebrow: string;
  title: string;
  text?: string;
  dark?: boolean;
  align?: "left" | "center";
};

export function SectionHeading({ eyebrow, title, text, dark = false, align = "left" }: SectionHeadingProps) {
  const centered = align === "center";
  return (
    <div className={`${centered ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}`}>
      <p
        className={`flex items-center gap-3 text-[13px] font-bold uppercase tracking-[0.22em] ${
          centered ? "justify-center" : ""
        } ${dark ? "text-[var(--color-brand-400)]" : "text-[var(--color-brand-600)]"}`}
      >
        <span className="hazard h-2.5 w-8 rounded-sm" aria-hidden />
        {eyebrow}
      </p>
      <h2
        className={`font-display mt-4 text-3xl font-extrabold leading-[1.12] tracking-tight sm:text-4xl lg:text-[42px] ${
          dark ? "text-white" : "text-[var(--color-navy-900)]"
        }`}
      >
        {title}
      </h2>
      {text && (
        <p className={`mt-4 text-[17px] leading-relaxed ${dark ? "text-white/70" : "text-slate-600"}`}>{text}</p>
      )}
    </div>
  );
}

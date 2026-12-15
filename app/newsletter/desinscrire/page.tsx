import type { Metadata } from "next";
import { Suspense } from "react";
import { NewsletterAction } from "@/components/forms/NewsletterAction";

export const metadata: Metadata = {
  title: "Désinscription newsletter",
  robots: { index: false, follow: false },
};

export default function NewsletterDesinscrirePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  return (
    <main className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--color-navy-900)]">
        Se désinscrire de la newsletter
      </h1>
      <p className="mx-auto mt-4 max-w-md text-[16px] leading-relaxed text-slate-600">
        Confirmez ci-dessous : vous ne recevrez plus nos e-mails d’actualités. Votre demande est
        prise en compte immédiatement.
      </p>
      <div className="mt-8 flex justify-center">
        <Suspense fallback={<p className="text-slate-500">Chargement…</p>}>
          <DesinscrireContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function DesinscrireContent({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return <NewsletterAction token={typeof token === "string" ? token : ""} action="desinscrire" />;
}

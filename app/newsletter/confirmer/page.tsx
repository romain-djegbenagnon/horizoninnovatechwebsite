import type { Metadata } from "next";
import { Suspense } from "react";
import { NewsletterAction } from "@/components/forms/NewsletterAction";

export const metadata: Metadata = {
  title: "Confirmation d'inscription newsletter",
  robots: { index: false, follow: false },
};

export default function NewsletterConfirmerPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  return (
    <main className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--color-navy-900)]">
        Confirmer votre inscription
      </h1>
      <p className="mx-auto mt-4 max-w-md text-[16px] leading-relaxed text-slate-600">
        Vous avez demandé à recevoir les actualités Horizon Innovatech. Confirmez ci-dessous : nous
        ne vous écrirons qu’après cette confirmation.
      </p>
      <div className="mt-8 flex justify-center">
        <Suspense fallback={<p className="text-slate-500">Chargement…</p>}>
          <ConfirmerContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function ConfirmerContent({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return <NewsletterAction token={typeof token === "string" ? token : ""} action="confirmer" />;
}

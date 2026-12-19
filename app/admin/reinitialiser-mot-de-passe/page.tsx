import { Suspense } from "react";
import type { Metadata } from "next";
import { Logo } from "@/components/layout/Logo";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Réinitialiser le mot de passe",
  description: "Choisissez un nouveau mot de passe pour votre compte administrateur Horizon Innovatech.",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<{ token?: string }>;

async function ResetContent({ searchParams }: { searchParams: SearchParams }) {
  const { token } = await searchParams;
  return <ResetPasswordForm initialToken={token ?? ""} />;
}

/**
 * Page de réinitialisation atteinte depuis le bouton de l'e-mail.
 * Mise en page identique à l'écran de connexion du tableau de bord :
 * panneau gauche sombre (logo, titre, description) et formulaire à droite.
 */
export default function ResetPasswordPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="grid min-h-screen md:grid-cols-2">
      {/* Colonne de gauche : logo, titre et description */}
      <section className="blueprint-grid relative flex flex-col justify-center overflow-hidden bg-[var(--color-navy-950)] px-5 py-8 text-white sm:px-8 sm:py-10 lg:px-16">
        <div className="mx-auto w-full max-w-lg">
          <Logo />
          <span className="hazard mt-6 h-2.5 w-10 rounded-sm sm:mt-8 lg:mt-10" aria-hidden />
          <h1 className="font-display mt-4 text-[26px] font-extrabold leading-tight sm:mt-6 sm:text-3xl lg:text-4xl">
            Réinitialiser votre mot de passe
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-white/70 sm:mt-4 sm:text-base">
            Choisissez un nouveau mot de passe pour votre compte (8 caractères minimum).
          </p>
        </div>
        <div className="hazard absolute inset-x-0 bottom-0 h-2" aria-hidden />
      </section>

      {/* Colonne de droite : formulaire */}
      <section className="flex items-center justify-center bg-white px-4 py-8 sm:px-8 sm:py-10">
        <div className="w-full max-w-md">
          <Suspense fallback={<div className="h-[420px] animate-pulse rounded-2xl bg-slate-100" aria-hidden />}>
            <ResetContent searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
    </div>
  );
}

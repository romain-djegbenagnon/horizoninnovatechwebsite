"use client";

import { CheckCircle2, Circle } from "lucide-react";
import { passwordChecks } from "@/lib/password-policy";

/**
 * Checklist en direct des conditions de mot de passe :
 * 8 à 12 caractères, majuscule, minuscule, chiffre et caractère spécial.
 */
export function PasswordChecklist({ password }: { password: string }) {
  const checks = passwordChecks(password);
  const items: { label: string; ok: boolean }[] = [
    { label: "8 à 12 caractères", ok: checks.length },
    { label: "Une majuscule (A-Z)", ok: checks.uppercase },
    { label: "Une minuscule (a-z)", ok: checks.lowercase },
    { label: "Un chiffre (0-9)", ok: checks.digit },
    { label: "Un caractère spécial (! @ # $…)", ok: checks.special },
  ];

  return (
    <ul className="mt-2 space-y-1.5" aria-label="Conditions du mot de passe">
      {items.map((item) => (
        <li
          key={item.label}
          className={`flex items-center gap-2 text-[13px] font-medium transition-colors ${
            item.ok ? "text-emerald-600" : "text-slate-400"
          }`}
          aria-checked={item.ok}
          role="checkbox"
        >
          {item.ok ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
          ) : (
            <Circle className="h-4 w-4 shrink-0" aria-hidden />
          )}
          {item.label}
        </li>
      ))}
    </ul>
  );
}

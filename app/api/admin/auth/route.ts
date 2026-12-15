import { NextResponse } from "next/server";
import { clearSessionCookieValue, createResetToken, createSessionToken, hashPassword, hashResetToken, passwordFingerprint, sessionCookieValue, tokenFromRequest, verifyPassword, verifySessionToken } from "@/lib/auth";
import { sendPasswordResetEmail } from "@/lib/email";
import { checkRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { readContent, writeContent } from "@/lib/server-content";
import type { AdminUser } from "@/lib/admin-store";

/**
 * API d'authentification de démonstration du tableau de bord.
 *
 * POST { action: "login", identifier, password }        -> { ok, user } + cookie httpOnly
 * POST { action: "register", name, email, password, role? } -> { token, user }
 *        (role "Administrateur" accepté uniquement avec une session admin valide)
 * POST { action: "forgot", email }                       -> { ok, demoResetToken? }
 *        (en production : envoyer le code par e-mail, ne jamais le retourner)
 * POST { action: "reset", token, newPassword }           -> { ok }
 * POST { action: "change-password", currentPassword, newPassword } -> { token, user }
 *        (session requise : changement du mot de passe du compte connecté)
 * POST { action: "delete-account", password }            -> { ok }
 *        (session requise : suppression du compte connecté, refusée si
 *         c'est le dernier administrateur)
 */

type Body = Record<string, unknown>;

function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

/** Utilisateur identifié par le jeton de session (en-tête Authorization), ou null. */
function sessionUser(request: Request, users: AdminUser[]): AdminUser | null {
  const payload = verifySessionToken(tokenFromRequest(request));
  if (!payload) return null;
  const user = users.find((u) => u.id === payload.sub) ?? null;
  // Révocation Phase A : un changement de mot de passe invalide les anciens jetons.
  if (user && payload.ph && passwordFingerprint(user.passwordHash) !== payload.ph) {
    return null;
  }
  return user;
}

/** Réponse authentifiée : identité en JSON + session en cookie httpOnly. */
function sessionResponse(user: AdminUser) {
  const res = NextResponse.json({
    ok: true,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
  res.headers.set("Set-Cookie", sessionCookieValue(createSessionToken(user)));
  return res;
}

const MIN_PASSWORD = 8;

export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
  }

  const action = str(body.action);
  const db = await readContent();

  /* ------------------------------ Déconnexion ------------------------------ */
  if (action === "logout") {
    const res = NextResponse.json({ ok: true });
    res.headers.set("Set-Cookie", clearSessionCookieValue());
    return res;
  }

  /* ------------------------------ Connexion ------------------------------ */
  if (action === "login") {
    const identifier = str(body.identifier).trim().toLowerCase();
    const password = str(body.password);
    const rl = await checkRateLimit(rateLimitKey(request, "login", identifier), 8, 15 * 60_000);
    if (!rl.ok) {
      return NextResponse.json(
        { error: "Trop de tentatives de connexion. Réessayez plus tard." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } },
      );
    }
    const user = db.users.find(
      (u) => u.email.toLowerCase() === identifier || u.name.trim().toLowerCase() === identifier,
    );
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Identifiant ou mot de passe incorrect." },
        { status: 401 },
      );
    }
    return sessionResponse(user);
  }

  /* ------------------------------ Inscription ---------------------------- */
  if (action === "register") {
    const name = str(body.name).trim();
    const email = str(body.email).trim().toLowerCase();
    const password = str(body.password);
    const requestedRole = str(body.role);

    if (name.length < 2) return NextResponse.json({ error: "Le nom complet est requis." }, { status: 422 });
    if (!isValidEmail(email)) return NextResponse.json({ error: "Adresse e-mail invalide." }, { status: 422 });
    if (password.length < MIN_PASSWORD)
      return NextResponse.json({ error: `Mot de passe trop court (${MIN_PASSWORD} caractères minimum).` }, { status: 422 });
    if (db.users.some((u) => u.email.toLowerCase() === email))
      return NextResponse.json({ error: "Un compte existe déjà avec cet e-mail. Connectez-vous ou réinitialisez votre mot de passe." }, { status: 409 });

    // Création de compte réservée à un administrateur connecté (Phase A).
    // Exception amorçage : base sans aucun utilisateur -> premier compte = Administrateur.
    const rl = await checkRateLimit(rateLimitKey(request, "register"), 5, 15 * 60_000);
    if (!rl.ok) {
      return NextResponse.json(
        { error: "Trop de tentatives. Réessayez plus tard." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } },
      );
    }
    const creator = sessionUser(request, db.users);
    const bootstrap = db.users.length === 0;
    if (!bootstrap && (!creator || creator.role !== "Administrateur")) {
      return NextResponse.json({ error: "Seul un administrateur connecté peut créer un compte." }, { status: 403 });
    }
    const role: AdminUser["role"] =
      bootstrap || requestedRole === "Administrateur" ? "Administrateur" : "Éditeur";

    const user: AdminUser = {
      id: `user-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      email,
      role,
      createdAt: new Date().toISOString().slice(0, 10),
      passwordHash: hashPassword(password),
    };
    await writeContent({ ...db, users: [...db.users, user] });

    // Pas de cookie ici : la session de l'administrateur connecté reste inchangée.
    return NextResponse.json({
      ok: true,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  }

  /* --------------------------- Mot de passe oublié ------------------------ */
  if (action === "forgot") {
    const email = str(body.email).trim().toLowerCase();
    const rl = await checkRateLimit(rateLimitKey(request, "forgot", email), 3, 15 * 60_000);
    if (!rl.ok) {
      return NextResponse.json(
        { error: "Trop de demandes. Réessayez plus tard." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } },
      );
    }
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      // Réponse générique : ne pas révéler si le compte existe
      return NextResponse.json({ ok: true });
    }
    const { token, tokenHash, expiresAt } = createResetToken();
    await writeContent({
      ...db,
      users: db.users.map((u) =>
        u.id === user.id ? { ...u, resetTokenHash: tokenHash, resetTokenExpires: expiresAt } : u,
      ),
    });
    // Phase A : le code est envoyé par e-mail (lib/email.ts). Il n'est
    // retourné dans la réponse que si le driver e-mail est "console"
    // (dev local sans clé Resend) — jamais en production.
    const delivered = await sendPasswordResetEmail(email, token);
    return NextResponse.json(
      delivered.delivered === "console" ? { ok: true, demoResetToken: token } : { ok: true },
    );
  }

  /* --------------------------- Réinitialisation --------------------------- */
  if (action === "reset") {
    const token = str(body.token).trim();
    const newPassword = str(body.newPassword);
    if (newPassword.length < MIN_PASSWORD)
      return NextResponse.json({ error: `Mot de passe trop court (${MIN_PASSWORD} caractères minimum).` }, { status: 422 });

    const tokenHash = hashResetToken(token);
    const user = db.users.find((u) => u.resetTokenHash === tokenHash);
    if (!user || !user.resetTokenExpires || new Date(user.resetTokenExpires).getTime() < Date.now()) {
      return NextResponse.json({ error: "Code invalide ou expiré. Demandez un nouveau code." }, { status: 422 });
    }

    await writeContent({
      ...db,
      users: db.users.map((u) =>
        u.id === user.id
          ? { ...u, passwordHash: hashPassword(newPassword), resetTokenHash: undefined, resetTokenExpires: undefined }
          : u,
      ),
    });
    return NextResponse.json({ ok: true });
  }

  /* ----------------- Changement du mot de passe (compte connecté) ----------------- */
  if (action === "change-password") {
    const user = sessionUser(request, db.users);
    if (!user)
      return NextResponse.json({ error: "Session invalide. Veuillez vous reconnecter." }, { status: 401 });
    if (!verifyPassword(str(body.currentPassword), user.passwordHash))
      return NextResponse.json({ error: "Mot de passe actuel incorrect." }, { status: 401 });
    const newPassword = str(body.newPassword);
    if (newPassword.length < MIN_PASSWORD)
      return NextResponse.json({ error: `Mot de passe trop court (${MIN_PASSWORD} caractères minimum).` }, { status: 422 });

    const updated: AdminUser = {
      ...user,
      passwordHash: hashPassword(newPassword),
      resetTokenHash: undefined,
      resetTokenExpires: undefined,
    };
    await writeContent({ ...db, users: db.users.map((u) => (u.id === user.id ? updated : u)) });
    return sessionResponse(updated);
  }

  /* --------------------- Suppression du compte connecté --------------------- */
  if (action === "delete-account") {
    const user = sessionUser(request, db.users);
    if (!user)
      return NextResponse.json({ error: "Session invalide. Veuillez vous reconnecter." }, { status: 401 });
    if (!verifyPassword(str(body.password), user.passwordHash))
      return NextResponse.json({ error: "Mot de passe incorrect." }, { status: 401 });
    const admins = db.users.filter((u) => u.role === "Administrateur");
    if (user.role === "Administrateur" && admins.length <= 1)
      return NextResponse.json(
        {
          error:
            "Impossible de supprimer le dernier compte administrateur. Créez un autre administrateur depuis « Utilisateurs » avant de supprimer ce compte.",
        },
        { status: 409 },
      );

    await writeContent({ ...db, users: db.users.filter((u) => u.id !== user.id) });
    const res = NextResponse.json({ ok: true });
    res.headers.set("Set-Cookie", clearSessionCookieValue());
    return res;
  }

  return NextResponse.json({ error: "Action inconnue." }, { status: 422 });
}

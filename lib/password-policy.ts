/**
 * Politique de mot de passe (partagée client/serveur) :
 * - 8 à 12 caractères
 * - au moins une majuscule (A-Z)
 * - au moins une minuscule (a-z)
 * - au moins un chiffre (0-9)
 * - au moins un caractère spécial (tout caractère hors A-Za-z0-9)
 */

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 12;

export type PasswordChecks = {
  length: boolean;
  uppercase: boolean;
  lowercase: boolean;
  digit: boolean;
  special: boolean;
};

export function passwordChecks(password: string): PasswordChecks {
  return {
    length: password.length >= PASSWORD_MIN_LENGTH && password.length <= PASSWORD_MAX_LENGTH,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    digit: /\d/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };
}

export function passwordIsValid(password: string): boolean {
  const c = passwordChecks(password);
  return c.length && c.uppercase && c.lowercase && c.digit && c.special;
}

/** Message d'erreur en français, ou null si le mot de passe est conforme. */
export function validatePassword(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH) {
    return `Le mot de passe doit contenir entre ${PASSWORD_MIN_LENGTH} et ${PASSWORD_MAX_LENGTH} caractères.`;
  }
  if (!/[A-Z]/.test(password)) return "Le mot de passe doit contenir au moins une majuscule (A-Z).";
  if (!/[a-z]/.test(password)) return "Le mot de passe doit contenir au moins une minuscule (a-z).";
  if (!/\d/.test(password)) return "Le mot de passe doit contenir au moins un chiffre (0-9).";
  if (!/[^A-Za-z0-9]/.test(password)) return "Le mot de passe doit contenir au moins un caractère spécial (ex. ! @ # $).";
  return null;
}

import { describe, expect, test } from "bun:test";
import { isValidEmail, isValidPhone, str } from "../lib/validation";

describe("isValidEmail", () => {
  test("accepte les adresses usuelles", () => {
    expect(isValidEmail("contact@horizoninnovatech.com")).toBe(true);
    expect(isValidEmail("prenom.nom+tag@sous.domaine.bj")).toBe(true);
  });
  test("rejette les formes invalides", () => {
    expect(isValidEmail("")).toBe(false);
    expect(isValidEmail("sans-arobase")).toBe(false);
    expect(isValidEmail("a@b")).toBe(false);
    expect(isValidEmail("a@b.c")).toBe(false);
    expect(isValidEmail("a b@c.com")).toBe(false);
  });
});

describe("isValidPhone", () => {
  test("accepte les formats internationaux et locaux", () => {
    expect(isValidPhone("+2290100000000")).toBe(true);
    expect(isValidPhone("+229 01 00 00 00 00")).toBe(true);
    expect(isValidPhone("0100000000")).toBe(true);
    expect(isValidPhone("(229) 01-00-00-00")).toBe(true);
  });
  test("rejette trop court, trop long ou non numerique", () => {
    expect(isValidPhone("").valueOf()).toBe(false);
    expect(isValidPhone("1234567")).toBe(false);
    expect(isValidPhone("+229010000000000000")).toBe(false);
    expect(isValidPhone("abcdefghij")).toBe(false);
  });
});

describe("str (FormData)", () => {
  test("trim et tronque", () => {
    expect(str("  abc  ")).toBe("abc");
    expect(str("abcdef", 3)).toBe("abc");
    expect(str(null)).toBe("");
    expect(str(undefined)).toBe("");
  });
});

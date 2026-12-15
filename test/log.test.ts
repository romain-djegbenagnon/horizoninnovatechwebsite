import { describe, expect, test, spyOn } from "bun:test";
import { buildLogLine, redactMeta } from "../lib/log";
import { reportError } from "../lib/monitoring";

describe("redactMeta", () => {
  test("masque les cles sensibles, conserve les autres", () => {
    const out = redactMeta({
      email: "client@test.local",
      phone: "+2290100000000",
      token: "abc",
      passwordHash: "x",
      reference: "DEV-2026-ABC12",
      count: 3,
    });
    expect(out.email).toBe("[redacted]");
    expect(out.phone).toBe("[redacted]");
    expect(out.token).toBe("[redacted]");
    expect(out.passwordHash).toBe("[redacted]");
    expect(out.reference).toBe("DEV-2026-ABC12");
    expect(out.count).toBe(3);
    expect(redactMeta(undefined)).toEqual({});
  });
});

describe("buildLogLine", () => {
  test("ligne JSON structuree avec ts/level/context/message", () => {
    const parsed = JSON.parse(buildLogLine("error", "devis:persistance", "boom", { reference: "DEV-1" }));
    expect(parsed.level).toBe("error");
    expect(parsed.context).toBe("devis:persistance");
    expect(parsed.message).toBe("boom");
    expect(parsed.reference).toBe("DEV-1");
    expect(typeof parsed.ts).toBe("string");
  });
});

describe("reportError", () => {
  test("sans webhook configure : false, aucune exception", async () => {
    delete process.env.MONITORING_WEBHOOK_URL;
    delete process.env.MONITORING_WEBHOOK_SECRET;
    const spy = spyOn(console, "error").mockImplementation(() => {});
    try {
      await expect(reportError("test:ctx", new Error("boom"))).resolves.toBe(false);
    } finally {
      spy.mockRestore();
    }
  });

  test("avec webhook : POST redige, secret en en-tete, true si 2xx", async () => {
    const originalFetch = globalThis.fetch;
    let capturedUrl = "";
    let capturedInit: RequestInit | undefined;
    process.env.MONITORING_WEBHOOK_URL = "https://hooks.example.com/alert";
    process.env.MONITORING_WEBHOOK_SECRET = "s3cr3t";
    globalThis.fetch = (async (input: unknown, init?: RequestInit) => {
      capturedUrl = String(input);
      capturedInit = init;
      return new Response("ok", { status: 200 });
    }) as typeof fetch;
    const spy = spyOn(console, "error").mockImplementation(() => {});
    try {
      const sent = await reportError("test:ctx", new Error("boom"), {
        email: "client@test.local",
        reference: "DEV-2026-ABC12",
      });
      expect(sent).toBe(true);
      expect(capturedUrl).toBe("https://hooks.example.com/alert");
      const headers = capturedInit?.headers as Record<string, string>;
      expect(headers["x-hook-secret"]).toBe("s3cr3t");
      const body = JSON.parse(String(capturedInit?.body));
      expect(body.context).toBe("test:ctx");
      expect(body.error).toContain("boom");
      expect(body.meta.email).toBe("[redacted]");
      expect(body.meta.reference).toBe("DEV-2026-ABC12");
    } finally {
      spy.mockRestore();
      globalThis.fetch = originalFetch;
      delete process.env.MONITORING_WEBHOOK_URL;
      delete process.env.MONITORING_WEBHOOK_SECRET;
    }
  });

  test("webhook en erreur reseau : false, jamais d'exception", async () => {
    const originalFetch = globalThis.fetch;
    process.env.MONITORING_WEBHOOK_URL = "https://hooks.example.com/alert";
    globalThis.fetch = (async () => {
      throw new Error("down");
    }) as unknown as typeof fetch;
    const spy = spyOn(console, "error").mockImplementation(() => {});
    try {
      await expect(reportError("test:ctx", new Error("boom"))).resolves.toBe(false);
    } finally {
      spy.mockRestore();
      globalThis.fetch = originalFetch;
      delete process.env.MONITORING_WEBHOOK_URL;
    }
  });
});

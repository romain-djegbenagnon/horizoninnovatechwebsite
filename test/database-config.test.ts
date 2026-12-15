import { describe, expect, test } from "bun:test";
import { buildPoolConfig } from "../lib/prisma";
import { migrateUrl } from "../prisma.config";

const AIVEN_URL =
  "postgresql://avnadmin:secret@pg-123.projet.aivencloud.com:12345/defaultdb?sslmode=require";
const CA_PEM = "-----BEGIN CERTIFICATE-----\nFAKECA\n-----END CERTIFICATE-----";

function sslOf(cfg: ReturnType<typeof buildPoolConfig>) {
  return cfg.ssl as
    | { ca?: string; cert?: string; key?: string; rejectUnauthorized?: boolean }
    | undefined;
}

describe("buildPoolConfig (Aiven)", () => {
  test("sans sslmode ni CA : pas de SSL explicite, pool par defaut 5", () => {
    const cfg = buildPoolConfig("postgresql://u:p@localhost:5432/db", {});
    expect(cfg.ssl).toBeUndefined();
    expect(cfg.max).toBe(5);
    expect(cfg.connectionString).toContain("localhost");
  });

  test("sslmode=require + CA PEM : verification stricte, sslmode retire de l'URI", () => {
    const cfg = buildPoolConfig(AIVEN_URL, { DATABASE_SSL_CA_CERT: CA_PEM });
    expect(sslOf(cfg)).toMatchObject({ ca: CA_PEM, rejectUnauthorized: true });
    expect(cfg.connectionString).not.toContain("sslmode");
    expect(cfg.connectionString).toContain("aivencloud.com");
  });

  test("sslmode=require sans CA : SSL strict quand meme (fail-closed)", () => {
    const cfg = buildPoolConfig(AIVEN_URL, {});
    expect(cfg.ssl).toBeDefined();
    expect(sslOf(cfg)?.rejectUnauthorized).toBe(true);
    expect(sslOf(cfg)?.ca).toBeUndefined();
  });

  test("DATABASE_SSL_REJECT_UNAUTHORIZED=false : dev local uniquement", () => {
    const cfg = buildPoolConfig(AIVEN_URL, {
      DATABASE_SSL_CA_CERT: CA_PEM,
      DATABASE_SSL_REJECT_UNAUTHORIZED: "false",
    });
    expect(sslOf(cfg)?.rejectUnauthorized).toBe(false);
  });

  test("certificat client PEM + cle PEM propages", () => {
    const cfg = buildPoolConfig(AIVEN_URL, {
      DATABASE_SSL_CA_CERT: CA_PEM,
      DATABASE_SSL_CERT: "CERT-PEM",
      DATABASE_SSL_KEY: "KEY-PEM",
    });
    expect(sslOf(cfg)).toMatchObject({ cert: "CERT-PEM", key: "KEY-PEM" });
  });

  test("DATABASE_SSL_CA_CERT_PATH inexistant : ignore sans erreur", () => {
    const cfg = buildPoolConfig(AIVEN_URL, {
      DATABASE_SSL_CA_CERT_PATH: "/chemin/inexistant/pgca.pem",
    });
    expect(sslOf(cfg)?.ca).toBeUndefined();
    expect(sslOf(cfg)?.rejectUnauthorized).toBe(true);
  });

  test("DATABASE_POOL_MAX : entier valide respecte, sinon defaut 5", () => {
    expect(buildPoolConfig(AIVEN_URL, { DATABASE_POOL_MAX: "9" }).max).toBe(9);
    expect(buildPoolConfig(AIVEN_URL, { DATABASE_POOL_MAX: "abc" }).max).toBe(5);
    expect(buildPoolConfig(AIVEN_URL, { DATABASE_POOL_MAX: "0" }).max).toBe(5);
  });
});

describe("migrateUrl (prisma.config)", () => {
  const KEYS = ["DATABASE_URL", "DATABASE_DIRECT_URL", "DATABASE_SSL_CA_CERT_PATH"] as const;

  function withEnv(env: Record<string, string | undefined>, fn: () => void) {
    const saved: Record<string, string | undefined> = {};
    for (const k of KEYS) saved[k] = process.env[k];
    for (const k of KEYS) {
      if (env[k] === undefined) delete process.env[k];
      else process.env[k] = env[k];
    }
    try {
      fn();
    } finally {
      for (const k of KEYS) {
        if (saved[k] === undefined) delete process.env[k];
        else process.env[k] = saved[k];
      }
    }
  }

  test("aucune URL : repli localhost (generate sans base)", () => {
    withEnv({}, () => {
      expect(migrateUrl()).toBe("postgresql://localhost:5432/horizon_innovatech");
    });
  });

  test("hote Aiven sans sslmode : sslmode=require ajoute", () => {
    withEnv(
      { DATABASE_URL: "postgresql://avnadmin:p@pg-1.projet.aivencloud.com:12345/defaultdb" },
      () => {
        expect(migrateUrl()).toContain("sslmode=require");
      },
    );
  });

  test("hote local : aucun sslmode ajoute", () => {
    withEnv({ DATABASE_URL: "postgresql://u:p@localhost:5432/db" }, () => {
      expect(migrateUrl()).not.toContain("sslmode");
    });
  });

  test("DATABASE_DIRECT_URL prime sur DATABASE_URL (pooler)", () => {
    withEnv(
      {
        DATABASE_URL: "postgresql://u:p@pooler.example.com:6432/db",
        DATABASE_DIRECT_URL: "postgresql://u:p@pg-1.projet.aivencloud.com:12345/db",
      },
      () => {
        const url = migrateUrl();
        expect(url).toContain("aivencloud.com");
        expect(url).toContain("sslmode=require");
      },
    );
  });

  test("DATABASE_SSL_CA_CERT_PATH ajoute sslrootcert une seule fois", () => {
    withEnv(
      {
        DATABASE_URL: AIVEN_URL,
        DATABASE_SSL_CA_CERT_PATH: "/tmp/pgca.pem",
      },
      () => {
        const url = migrateUrl();
        expect(url).toContain("sslrootcert=%2Ftmp%2Fpgca.pem");
        expect(url.match(/sslrootcert/g)).toHaveLength(1);
      },
    );
  });
});

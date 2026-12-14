"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as MapboxMap } from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import {
  MapPin,
  Loader2,
  TriangleAlert,
  Map as MapIcon,
  Box,
} from "lucide-react";
import { SITE } from "@/lib/content";

type Status = "loading" | "ready" | "no-token" | "error";
type MapMode = "plan" | "3d";

const TOKEN = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
const INITIAL_STYLE =
  process.env.NEXT_PUBLIC_MAPBOX_STYLE || "mapbox://styles/mapbox/streets-v12";

const STYLE_URLS: Record<MapMode, string> = {
  plan: "mapbox://styles/mapbox/streets-v12",
  // Le mode 3D utilise le même fond clair, augmenté des bâtiments en extrusion éclairés.
  "3d": "mapbox://styles/mapbox/streets-v12",
};

/**
 * Applique le style « vue 3D claire réaliste » sur le fond de plan clair :
 * terrain, bâtiments en extrusion aux teintes de béton clair éclairées
 * par une lumière chaude, ciel clair. Idempotent.
 */
function setup3D(map: MapboxMap) {
  try {
    // Ciel clair à l'horizon pour les vues inclinées.
    // setSky existe au runtime (v3) mais pas encore dans ses types publics.
    const maybeSky = map as unknown as {
      setSky?: (spec: Record<string, unknown>) => void;
      setLight?: (spec: Record<string, unknown>) => void;
      setFog?: (spec: Record<string, unknown>) => void;
    };
    maybeSky.setSky?.({
      "sky-color": "#7db3e8",
      "horizon-color": "#cfe4f7",
      "fog-color": "#dfe9f5",
      "fog-ground-blend": 0.3,
      "horizon-fog-blend": 0.3,
      "sky-horizon-blend": 0.4,
      "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 0, 1, 12, 1],
    });
    // Lumière du jour rasante et chaude : ombrage réaliste des façades en extrusion
    maybeSky.setLight?.({
      anchor: "map",
      position: [1.5, 210, 35],
      color: "#fff2df",
      intensity: 0.55,
    });
    // Brouillard atmosphérique léger pour la profondeur (réalisme)
    maybeSky.setFog?.({
      range: [0.8, 12],
      color: "#dfe9f5",
      "horizon-blend": 0.08,
    });
  } catch {
    /* ciel/lumière non supportés par le style : ignoré */
  }

  try {
    if (!map.getSource("mapbox-dem")) {
      map.addSource("mapbox-dem", {
        type: "raster-dem",
        url: "mapbox://mapbox.mapbox-terrain-dem-v1",
        tileSize: 512,
        maxzoom: 14,
      });
    }
    map.setTerrain({ source: "mapbox-dem", exaggeration: 1.2 });

    const layers = map.getStyle().layers;
    const labelLayer = layers.find((l) => {
      const layout = (l as { layout?: Record<string, unknown> }).layout;
      return l.type === "symbol" && !!layout?.["text-field"];
    });
    const beforeId = labelLayer?.id;

    // Bâtiments en extrusion réalistes : béton clair chaud, dégradé vertical et lumière chaude
    if (!map.getLayer("add-3d-buildings")) {
      map.addLayer(
        {
          id: "add-3d-buildings",
          source: "composite",
          "source-layer": "building",
          filter: ["==", "extrude", "true"],
          type: "fill-extrusion",
          minzoom: 14,
          paint: {
            // Béton clair ensoleillé, dégradé selon la hauteur (matériau réaliste, contraste sur fond clair)
            "fill-extrusion-color": [
              "interpolate",
              ["linear"],
              ["get", "height"],
              0, "#a08b6f",
              20, "#bda888",
              60, "#d3bd9c",
            ],
            "fill-extrusion-vertical-gradient": true,
            "fill-extrusion-height": [
              "interpolate",
              ["linear"],
              ["zoom"],
              14, 0,
              14.05, ["get", "height"],
            ],
            "fill-extrusion-base": [
              "interpolate",
              ["linear"],
              ["zoom"],
              14, 0,
              14.05, ["get", "min_height"],
            ],
            "fill-extrusion-opacity": 1,
          },
        } as never,
        beforeId,
      );
    }
  } catch (err) {
    console.warn("[Mapbox] activation 3D impossible", err);
  }
}

/**
 * Carte Mapbox du bureau Horizon Innovatech (page Contact), en style
 * « navigation 3D réaliste » par défaut : fond clair, bâtiments en relief éclairés,
 * vue inclinée.
 *
 * Configuration : renseigner NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN (jeton public
 * "pk.") dans .env.local / les variables Vercel — voir .env.example.
 * Sans jeton, un repli propre est affiché à la place de la carte.
 */
export function MapboxLocation({
  latitude = SITE.latitude,
  longitude = SITE.longitude,
  siteName = SITE.name,
  address = SITE.address,
  phoneDisplay = SITE.phoneDisplay,
  phoneHref = SITE.phoneHref,
}: {
  latitude?: number;
  longitude?: number;
  siteName?: string;
  address?: string;
  phoneDisplay?: string;
  phoneHref?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapboxMap | null>(null);
  const [status, setStatus] = useState<Status>(TOKEN ? "loading" : "no-token");
  const [mode, setMode] = useState<MapMode>("3d");

  useEffect(() => {
    if (!TOKEN) return;

    let cancelled = false;
    let safetyTimeout: number | undefined;
    let resizeObserver: ResizeObserver | undefined;

    void (async () => {
      try {
        const mapboxgl = (await import("mapbox-gl")).default;
        if (cancelled || !containerRef.current) return;

        // Garde anti-double-montage (StrictMode en développement)
        mapRef.current?.remove();

        mapboxgl.accessToken = TOKEN;
        const map = new mapboxgl.Map({
          container: containerRef.current,
          style: INITIAL_STYLE,
          center: [longitude, latitude],
          zoom: 15.5,
          pitch: 60,
          maxPitch: 85,
        });
        mapRef.current = map;

        // Style 3D « navigation » appliqué dès que le style de base est prêt
        let applied3D = false;
        let attempts3D = 0;
        const applyInitial3D = () => {
          if (cancelled || applied3D) return;
          if (!map.isStyleLoaded()) {
            attempts3D += 1;
            if (attempts3D < 40) window.setTimeout(applyInitial3D, 300);
            return;
          }
          applied3D = true;
          setup3D(map);
          map.jumpTo({ pitch: 60, zoom: Math.max(map.getZoom(), 15.5) });
          map.resize();
        };
        map.once("load", applyInitial3D);
        window.setTimeout(applyInitial3D, 1200);

        const markReady = () => {
          // Recalcule la taille réelle du conteneur une fois la carte prête
          map.resize();
          if (!cancelled) setStatus("ready");
        };
        map.on("load", markReady);

        // Secours : ne jamais bloquer l'UI sur le seul événement "load".
        safetyTimeout = window.setTimeout(() => {
          if (cancelled) return;
          if (map.isStyleLoaded()) {
            markReady();
          } else {
            setStatus("error");
          }
        }, 10000);

        // La carte doit toujours remplir exactement l'espace qui lui est réservé
        resizeObserver = new ResizeObserver(() => map.resize());
        resizeObserver.observe(containerRef.current);

        map.addControl(
          new mapboxgl.NavigationControl({ visualizePitch: true }),
          "top-right",
        );

        const popup = new mapboxgl.Popup({ offset: 24 }).setHTML(
          `<strong>${siteName}</strong><br/>${address}<br/>` +
            `<a href="${phoneHref}">${phoneDisplay}</a>`,
        );
        const marker = new mapboxgl.Marker({ color: "#e85d0c" })
          .setLngLat([longitude, latitude])
          .setPopup(popup)
          .addTo(map);
        // Popup ouverte une fois la carte réellement prête
        map.once("load", () => marker.togglePopup());

        // Les erreurs isolées de tuiles ne doivent pas masquer la carte :
        // seul un rejet d'authentification du jeton bascule en repli.
        map.on("error", (event) => {
          const message = event.error?.message ?? "";
          console.warn("[Mapbox]", message);
          if (!cancelled && /token|auth|401|403/i.test(message)) {
            setStatus("error");
          }
        });
      } catch (err) {
        console.warn("[Mapbox] initialisation impossible", err);
        if (!cancelled) setStatus("error");
      }
    })();

    return () => {
      cancelled = true;
      if (safetyTimeout !== undefined) window.clearTimeout(safetyTimeout);
      resizeObserver?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [latitude, longitude, siteName, address, phoneDisplay, phoneHref]);

  function applyMode(nextMode: MapMode) {
    const map = mapRef.current;
    setMode(nextMode);
    if (!map) return;

    try {
      map.setTerrain(null);
    } catch {
      /* pas de terrain actif : ignoré */
    }
    map.setStyle(STYLE_URLS[nextMode]);

    // Attendre prudemment la fin du chargement du nouveau style :
    // "styledata" peut se déclencher trop tôt (style pas encore prêt).
    let applied = false;
    let attempts = 0;
    const tryApply = () => {
      if (applied) return;
      if (!map.isStyleLoaded()) {
        attempts += 1;
        if (attempts < 40) window.setTimeout(tryApply, 300);
        return;
      }
      applied = true;
      if (nextMode === "3d") {
        setup3D(map);
        map.easeTo({
          pitch: 60,
          zoom: Math.max(map.getZoom(), 15.5),
          duration: 1500,
        });
      } else {
        // Plan clair en perspective inclinée (sans bâtiments en relief)
        map.easeTo({ pitch: 45, duration: 800 });
      }
      map.resize();
    };
    map.once("load", tryApply);
    window.setTimeout(tryApply, 1500);
  }

  const ready = status === "ready";

  const modeButtons: { mode: MapMode; label: string; Icon: typeof MapIcon }[] = [
    { mode: "plan", label: "Plan", Icon: MapIcon },
    { mode: "3d", label: "3D", Icon: Box },
  ];

  return (
    <div className="relative h-[380px] overflow-hidden rounded-3xl shadow-sm ring-1 ring-slate-200/70 sm:h-[440px]">
      {/* Conteneur de la carte Mapbox : doit occuper tout l'espace réservé.
          NB : ne pas utiliser `absolute` ici : la classe .mapboxgl-map ajoutée
          par Mapbox impose `position: relative` (CSS non layeré, prioritaire
          sur les utilities Tailwind en cascade layers) et effondrerait la hauteur. */}
      <div ref={containerRef} className="h-full w-full" aria-label="Carte de localisation du bureau Horizon Innovatech à Cotonou" />

      {/* Chargement */}
      {status === "loading" && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[var(--color-sand-100)]">
          <Loader2 className="h-8 w-8 animate-spin text-[var(--color-brand-600)]" aria-hidden />
          <p className="text-sm font-medium text-slate-500">Chargement de la carte…</p>
        </div>
      )}

      {/* Repli : pas de jeton configuré ou erreur de chargement */}
      {(status === "no-token" || status === "error") && (
        <div className="dot-grid-light absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[var(--color-sand-100)] px-6 text-center">
          {status === "error" ? (
            <TriangleAlert className="h-10 w-10 text-[var(--color-brand-600)]" aria-hidden />
          ) : (
            <MapPin className="h-10 w-10 text-[var(--color-brand-600)]" aria-hidden />
          )}
          <p className="font-display text-lg font-bold text-[var(--color-navy-900)]">
            {siteName} — {address}
          </p>
          <p className="max-w-md text-sm leading-relaxed text-slate-600">
            {status === "error"
              ? "La carte n'a pas pu être chargée. Vérifiez votre connexion ou le jeton Mapbox configuré (NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN)."
              : "La carte Mapbox s'affichera ici dès que le jeton public (NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN) sera configuré — voir le fichier .env.example."}
          </p>
        </div>
      )}

      {/* Sélecteur de style clair (Plan / 3D) */}
      {ready && (
        <div
          className="absolute bottom-4 left-4 z-20 flex gap-1.5 rounded-full bg-[var(--color-navy-950)]/85 p-1.5 shadow-lg backdrop-blur"
          role="group"
          aria-label="Style de la carte"
        >
          {modeButtons.map(({ mode: m, label, Icon }) => (
            <button
              key={m}
              type="button"
              onClick={() => applyMode(m)}
              aria-pressed={mode === m}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold transition ${
                mode === m
                  ? "bg-[#2f7bff] text-white shadow"
                  : "text-white/75 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden />
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

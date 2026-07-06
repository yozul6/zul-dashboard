// Client-side identity resolution. Not a backend call — this is a
// keyless public geoip probe cached per tab, with a localStorage
// override for self-hosted pins. It's here so the footer keeps a
// truthful origin readout even before any real backend is wired.

export type Identity = {
  version: string;
  city: string;
  region: string;
  lat: number;
  lng: number;
  scope: string;
  source: "override" | "geoip" | "fallback";
};

const IDENTITY_FALLBACK = { city: "unknown", region: "—", lat: 0, lng: 0 };
const VERSION = "0.1.0";
let identityCache: Promise<Identity> | null = null;

function readIdentityOverride(): Partial<Identity> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem("zul_identity");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      typeof parsed?.lat === "number" &&
      typeof parsed?.lng === "number" &&
      typeof parsed?.city === "string"
    ) {
      return parsed;
    }
  } catch {
    /* ignore malformed override */
  }
  return null;
}

async function fetchGeoIp(): Promise<Partial<Identity> | null> {
  if (typeof window === "undefined") return null;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    const res = await fetch(
      "https://ipwho.is/?fields=city,region_code,latitude,longitude,success",
      { signal: ctrl.signal, cache: "force-cache" },
    );
    clearTimeout(timer);
    if (!res.ok) return null;
    const j = await res.json();
    if (j?.success === false) return null;
    if (typeof j?.latitude !== "number" || typeof j?.longitude !== "number") return null;
    return {
      city: String(j.city ?? IDENTITY_FALLBACK.city).toLowerCase(),
      region: String(j.region_code ?? IDENTITY_FALLBACK.region),
      lat: j.latitude,
      lng: j.longitude,
    };
  } catch {
    return null;
  }
}

export function resolveIdentity(): Promise<Identity> {
  if (identityCache) return identityCache;
  identityCache = (async () => {
    const override = readIdentityOverride();
    if (override) {
      return {
        version: VERSION,
        scope: "local",
        source: "override",
        ...IDENTITY_FALLBACK,
        ...override,
      } as Identity;
    }
    const geo = await fetchGeoIp();
    if (geo) {
      return {
        version: VERSION,
        scope: "local",
        source: "geoip",
        ...IDENTITY_FALLBACK,
        ...geo,
      } as Identity;
    }
    return {
      version: VERSION,
      scope: "local",
      source: "fallback",
      ...IDENTITY_FALLBACK,
    } as Identity;
  })();
  return identityCache;
}

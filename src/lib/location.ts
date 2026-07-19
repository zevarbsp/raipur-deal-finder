export type UserLocation = {
  source: "gps" | "manual";
  lat?: number;
  lng?: number;
  city: string;
  area?: string;
  pincode?: string;
  accuracy?: number;
  updatedAt: number;
};

export const LOCATION_STORAGE_KEY = "rd:user-location:v1";
export const LOCATION_PROMPT_KEY = "rd:location-prompted:v1";

export const DEFAULT_LOCATION: UserLocation = {
  source: "manual",
  city: "Raipur",
  updatedAt: 0,
};

export function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 6371;
  const toRad = (v: number) => (v * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}

export function estimateTravelMinutes(km: number, kmh = 22): number {
  return Math.max(1, Math.round((km / kmh) * 60));
}

export function readStoredLocation(): UserLocation | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LOCATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserLocation;
    if (!parsed?.city) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeStoredLocation(loc: UserLocation): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(loc));
}

export function markLocationPrompted(): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCATION_PROMPT_KEY, "1");
}

export function hasBeenPrompted(): boolean {
  if (typeof window === "undefined") return true;
  return window.localStorage.getItem(LOCATION_PROMPT_KEY) === "1";
}
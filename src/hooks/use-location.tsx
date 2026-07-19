import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  DEFAULT_LOCATION,
  hasBeenPrompted,
  markLocationPrompted,
  readStoredLocation,
  writeStoredLocation,
  type UserLocation,
} from "@/lib/location";
import { reverseGeocode } from "@/lib/location.functions";

type LocationCtx = {
  location: UserLocation;
  isDetecting: boolean;
  showPermissionModal: boolean;
  showPicker: boolean;
  hydrated: boolean;
  requestGps: () => Promise<void>;
  setManualLocation: (loc: Omit<UserLocation, "source" | "updatedAt">) => void;
  openPicker: () => void;
  closePicker: () => void;
  dismissPermission: () => void;
  openPermissionModal: () => void;
};

const Ctx = createContext<LocationCtx | null>(null);

export function LocationProvider({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState<UserLocation>(DEFAULT_LOCATION);
  const [hydrated, setHydrated] = useState(false);
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const geocode = useServerFn(reverseGeocode);

  useEffect(() => {
    const stored = readStoredLocation();
    if (stored) setLocation(stored);
    setHydrated(true);
    if (!stored && !hasBeenPrompted()) {
      const t = setTimeout(() => setShowPermissionModal(true), 900);
      return () => clearTimeout(t);
    }
  }, []);

  const persist = useCallback((next: UserLocation) => {
    setLocation(next);
    writeStoredLocation(next);
  }, []);

  const requestGps = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast.error("Your browser doesn't support location.");
      return;
    }
    setIsDetecting(true);
    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 60000,
        });
      });
      const { latitude: lat, longitude: lng, accuracy } = pos.coords;
      let city = "Raipur";
      let area: string | undefined;
      let pincode: string | undefined;
      try {
        const g = await geocode({ data: { lat, lng } });
        city = g.city;
        area = g.area;
        pincode = g.pincode;
      } catch {
        /* fallback to defaults */
      }
      const next: UserLocation = {
        source: "gps",
        lat,
        lng,
        city,
        area,
        pincode,
        accuracy,
        updatedAt: Date.now(),
      };
      persist(next);
      markLocationPrompted();
      setShowPermissionModal(false);
      toast.success(`Location set to ${area ? `${area}, ` : ""}${city}`);
    } catch (err) {
      const msg =
        err instanceof GeolocationPositionError
          ? err.code === 1
            ? "Location permission denied."
            : "Couldn't detect your location."
          : "Couldn't detect your location.";
      toast.error(msg);
      markLocationPrompted();
      setShowPicker(true);
    } finally {
      setIsDetecting(false);
    }
  }, [geocode, persist]);

  const setManualLocation = useCallback(
    (loc: Omit<UserLocation, "source" | "updatedAt">) => {
      const next: UserLocation = {
        ...loc,
        source: "manual",
        updatedAt: Date.now(),
      };
      persist(next);
      markLocationPrompted();
      setShowPermissionModal(false);
      setShowPicker(false);
      toast.success(`Location set to ${loc.area ? `${loc.area}, ` : ""}${loc.city}`);
    },
    [persist],
  );

  const dismissPermission = useCallback(() => {
    markLocationPrompted();
    setShowPermissionModal(false);
  }, []);

  const value = useMemo<LocationCtx>(
    () => ({
      location,
      isDetecting,
      showPermissionModal,
      showPicker,
      hydrated,
      requestGps,
      setManualLocation,
      openPicker: () => setShowPicker(true),
      closePicker: () => setShowPicker(false),
      dismissPermission,
      openPermissionModal: () => setShowPermissionModal(true),
    }),
    [
      location,
      isDetecting,
      showPermissionModal,
      showPicker,
      hydrated,
      requestGps,
      setManualLocation,
      dismissPermission,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLocation(): LocationCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useLocation must be used inside LocationProvider");
  return ctx;
}
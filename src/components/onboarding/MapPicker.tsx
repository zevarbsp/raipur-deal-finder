import { useEffect, useRef, useState } from "react";
import { APIProvider, Map, Marker, useMap } from "@vis.gl/react-google-maps";
import { RAIPUR_CENTER } from "@/lib/onboarding/config";

type Props = {
  value?: { lat: number; lng: number } | null;
  onChange: (v: { lat: number; lng: number }) => void;
};

function InnerMap({ value, onChange }: Props) {
  const map = useMap();
  const center = value ?? RAIPUR_CENTER;
  useEffect(() => {
    if (map && value) map.panTo(value);
  }, [map, value?.lat, value?.lng]);

  return (
    <Map
      defaultCenter={center}
      defaultZoom={13}
      gestureHandling="greedy"
      disableDefaultUI={false}
      onClick={(e) => {
        const ll = e.detail.latLng;
        if (ll) onChange({ lat: ll.lat, lng: ll.lng });
      }}
      style={{ width: "100%", height: 380 }}
    >
      <Marker
        position={value ?? center}
        draggable
        onDragEnd={(e) => {
          const ll = e.latLng;
          if (ll) onChange({ lat: ll.lat(), lng: ll.lng() });
        }}
      />
    </Map>
  );
}

export function MapPicker(props: Props) {
  const key = import.meta.env.VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY as string | undefined;
  const [manual, setManual] = useState({
    lat: props.value?.lat?.toString() ?? "",
    lng: props.value?.lng?.toString() ?? "",
  });

  if (!key) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-secondary/50 p-4 text-sm text-muted-foreground">
        Map is unavailable. Enter coordinates manually.
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <input
            inputMode="decimal"
            placeholder="Latitude"
            value={manual.lat}
            onChange={(e) => setManual({ ...manual, lat: e.target.value })}
            className="h-10 rounded-xl border border-border bg-background px-3 text-sm"
          />
          <input
            inputMode="decimal"
            placeholder="Longitude"
            value={manual.lng}
            onChange={(e) => setManual({ ...manual, lng: e.target.value })}
            className="h-10 rounded-xl border border-border bg-background px-3 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            const lat = Number(manual.lat);
            const lng = Number(manual.lng);
            if (Number.isFinite(lat) && Number.isFinite(lng)) props.onChange({ lat, lng });
          }}
          className="mt-3 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold"
        >
          Use coordinates
        </button>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border">
      <APIProvider apiKey={key}>
        <InnerMap {...props} />
      </APIProvider>
    </div>
  );
}
import { createServerFn } from "@tanstack/react-start";

type ReverseGeocodeResult = {
  city: string;
  area?: string;
  pincode?: string;
  formatted?: string;
};

/**
 * Reverse-geocode lat/lng to a city + locality using the Google Maps
 * connector gateway. Falls back to Raipur when the API is unavailable so the
 * user always gets a usable label.
 */
export const reverseGeocode = createServerFn({ method: "POST" })
  .inputValidator((input: { lat: number; lng: number }) => {
    if (typeof input?.lat !== "number" || typeof input?.lng !== "number") {
      throw new Error("lat and lng are required");
    }
    return input;
  })
  .handler(async ({ data }): Promise<ReverseGeocodeResult> => {
    const lovableKey = process.env.LOVABLE_API_KEY;
    const gmapsKey = process.env.GOOGLE_MAPS_API_KEY;
    const fallback: ReverseGeocodeResult = { city: "Raipur" };
    if (!lovableKey || !gmapsKey) return fallback;

    try {
      const url = `https://connector-gateway.lovable.dev/google_maps/maps/api/geocode/json?latlng=${data.lat},${data.lng}&result_type=street_address|sublocality|locality|postal_code`;
      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${lovableKey}`,
          "X-Connection-Api-Key": gmapsKey,
        },
      });
      if (!res.ok) return fallback;
      const json = (await res.json()) as {
        results?: Array<{
          formatted_address?: string;
          address_components?: Array<{
            long_name: string;
            types: string[];
          }>;
        }>;
      };
      const first = json.results?.[0];
      if (!first?.address_components) return fallback;

      let city: string | undefined;
      let area: string | undefined;
      let pincode: string | undefined;
      for (const c of first.address_components) {
        if (c.types.includes("postal_code")) pincode = c.long_name;
        if (c.types.includes("locality")) city = c.long_name;
        if (!city && c.types.includes("administrative_area_level_2"))
          city = c.long_name;
        if (c.types.includes("sublocality") || c.types.includes("neighborhood"))
          area = area ?? c.long_name;
      }
      return {
        city: city ?? "Raipur",
        area,
        pincode,
        formatted: first.formatted_address,
      };
    } catch {
      return fallback;
    }
  });
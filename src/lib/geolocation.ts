export interface DetectedLocation {
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
  locality: string;
  landmark: string;
  formattedAddress: string;
  source: "gps-reverse-geocode" | "gps-coordinates-only";
  detectedAt: string;
}

interface NominatimAddress {
  amenity?: string;
  building?: string;
  shop?: string;
  office?: string;
  house_number?: string;
  road?: string;
  pedestrian?: string;
  footway?: string;
  neighbourhood?: string;
  suburb?: string;
  quarter?: string;
  city_district?: string;
  village?: string;
  town?: string;
  city?: string;
  county?: string;
  state_district?: string;
  state?: string;
  postcode?: string;
}

interface NominatimReverseResponse {
  display_name?: string;
  name?: string;
  address?: NominatimAddress;
}

function uniqueNonEmpty(parts: Array<string | undefined>): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of parts) {
    const trimmed = raw?.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result;
}

export async function reverseGeocodeCoordinates(
  latitude: number,
  longitude: number,
  timeoutMs = 7000
): Promise<{
  locality: string;
  landmark: string;
  formattedAddress: string;
  source: "gps-reverse-geocode" | "gps-coordinates-only";
}> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const url = new URL("https://nominatim.openstreetmap.org/reverse");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("lat", latitude.toString());
    url.searchParams.set("lon", longitude.toString());
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("zoom", "18");

    const response = await fetch(url.toString(), {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Reverse geocoding failed with status ${response.status}`);
    }

    const data = (await response.json()) as NominatimReverseResponse;
    const addr = data.address ?? {};

    const locality =
      addr.suburb ||
      addr.neighbourhood ||
      addr.quarter ||
      addr.city_district ||
      addr.village ||
      addr.town ||
      addr.city ||
      addr.county ||
      addr.state_district ||
      "";

    const streetLine = uniqueNonEmpty([
      data.name && data.name !== locality ? data.name : undefined,
      addr.amenity || addr.building || addr.shop || addr.office,
      addr.house_number && (addr.road || addr.pedestrian || addr.footway)
        ? `${addr.house_number} ${addr.road || addr.pedestrian || addr.footway}`
        : addr.road || addr.pedestrian || addr.footway,
      addr.neighbourhood && addr.neighbourhood !== locality ? addr.neighbourhood : undefined,
    ]).join(", ");

    const fallbackDisplay = data.display_name
      ? data.display_name
          .split(",")
          .map((part) => part.trim())
          .filter(Boolean)
          .slice(0, 3)
          .join(", ")
      : "";

    const landmark =
      streetLine.length >= 3
        ? streetLine.slice(0, 180)
        : fallbackDisplay.length >= 3
          ? fallbackDisplay.slice(0, 180)
          : `GPS ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;

    const formattedAddress =
      data.display_name?.trim() ||
      uniqueNonEmpty([landmark, locality]).join(", ") ||
      `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;

    return {
      locality: locality.slice(0, 120),
      landmark,
      formattedAddress,
      source: "gps-reverse-geocode",
    };
  } catch {
    const coordsText = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
    return {
      locality: "",
      landmark: `GPS Coordinates: ${coordsText}`,
      formattedAddress: `GPS Coordinates: ${coordsText}`,
      source: "gps-coordinates-only",
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export function detectCurrentLocation(options?: {
  timeoutMs?: number;
}): Promise<DetectedLocation> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      reject(
        new Error(
          "Automatic location tracking is not supported by your browser. Please enter your address manually."
        )
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        const geocoded = await reverseGeocodeCoordinates(latitude, longitude);
        resolve({
          latitude,
          longitude,
          accuracyMeters: Number.isFinite(accuracy) ? Math.round(accuracy) : null,
          locality: geocoded.locality,
          landmark: geocoded.landmark,
          formattedAddress: geocoded.formattedAddress,
          source: geocoded.source,
          detectedAt: new Date().toISOString(),
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(
            new Error(
              "Location permission was denied. Allow location access in your browser to auto-fill, or enter your address manually below."
            )
          );
          return;
        }
        if (err.code === err.POSITION_UNAVAILABLE) {
          reject(
            new Error(
              "Your GPS location is currently unavailable. Please retry or enter your address manually below."
            )
          );
          return;
        }
        if (err.code === err.TIMEOUT) {
          reject(
            new Error(
              "Location detection timed out. Please retry or enter your address manually below."
            )
          );
          return;
        }
        reject(
          new Error(
            "Unable to detect your location automatically. Please enter your address manually below."
          )
        );
      },
      {
        enableHighAccuracy: true,
        timeout: options?.timeoutMs ?? 12000,
        maximumAge: 60000,
      }
    );
  });
}

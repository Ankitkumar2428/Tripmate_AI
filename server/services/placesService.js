/**
 * Modular OpenStreetMap Nominatim + Wikipedia GeoSearch integration.
 * Resolves real destination coordinates and nearby landmarks without requiring paid API keys.
 * Gracefully degrades if external services are unavailable.
 */

const HEADERS = {
  'User-Agent': 'TripMateAI/1.0 (multi-agent-travel-planner)',
  Accept: 'application/json',
};

export async function geocodePlace(query) {
  if (!query || typeof query !== 'string') return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
      query.trim()
    )}`;
    const res = await fetch(url, { headers: HEADERS, signal: controller.signal });
    clearTimeout(timeout);

    if (!res.ok) return null;
    const results = await res.json();
    if (!Array.isArray(results) || results.length === 0) return null;

    const top = results[0];
    const latitude = Number.parseFloat(top.lat);
    const longitude = Number.parseFloat(top.lon);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;

    return {
      latitude,
      longitude,
      displayName: top.display_name || query,
      source: 'OpenStreetMap Nominatim',
    };
  } catch {
    clearTimeout(timeout);
    return null;
  }
}

export async function fetchNearbyLandmarks(latitude, longitude, limit = 10) {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return [];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6500);

  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&list=geosearch&gscoord=${latitude}%7C${longitude}&gsradius=10000&gslimit=${limit}&format=json`;
    const res = await fetch(url, { headers: HEADERS, signal: controller.signal });
    clearTimeout(timeout);

    if (!res.ok) return [];
    const data = await res.json();
    const list = data?.query?.geosearch;
    if (!Array.isArray(list)) return [];

    return list.map((item) => ({
      name: item.title,
      latitude: item.lat,
      longitude: item.lon,
      distanceMeters: item.dist,
    }));
  } catch {
    clearTimeout(timeout);
    return [];
  }
}

export async function getDestinationGeoContext(destination) {
  const coords = await geocodePlace(destination);
  if (!coords) {
    return {
      available: false,
      coordinates: {
        latitude: null,
        longitude: null,
        displayName: destination,
        source: 'Unavailable',
      },
      nearbyLandmarks: [],
    };
  }

  const nearbyLandmarks = await fetchNearbyLandmarks(coords.latitude, coords.longitude, 12);

  return {
    available: true,
    coordinates: coords,
    nearbyLandmarks,
  };
}

export default getDestinationGeoContext;

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin } from 'lucide-react';

// Fix default marker icon paths for Vite bundling using clean SVG divIcon
function createPinIcon(isGem = false, isCenter = false) {
  const color = isCenter ? '#a855f7' : isGem ? '#f59e0b' : '#22d3ee';
  return L.divIcon({
    className: 'tripmate-map-pin',
    html: `<div style="width:28px;height:28px;border-radius:9999px;background:${color};border:3px solid #0f172a;box-shadow:0 4px 14px rgba(0,0,0,0.55);display:flex;align-items:center;justify-content:center;">
      <div style="width:8px;height:8px;border-radius:9999px;background:#ffffff;"></div>
    </div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

export default function TripMap({ destination, coordinates, attractions = [] }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);

  const mappableAttractions = attractions.filter(
    (a) => Number.isFinite(a.latitude) && Number.isFinite(a.longitude)
  );

  const hasCenter =
    Number.isFinite(coordinates?.latitude) && Number.isFinite(coordinates?.longitude);

  const centerLat = hasCenter
    ? coordinates.latitude
    : mappableAttractions[0]?.latitude ?? null;
  const centerLon = hasCenter
    ? coordinates.longitude
    : mappableAttractions[0]?.longitude ?? null;

  useEffect(() => {
    if (!containerRef.current || centerLat === null || centerLon === null) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(containerRef.current, {
      center: [centerLat, centerLon],
      zoom: 12,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    markersRef.current = [];
    const bounds = [];

    if (hasCenter) {
      const centerMarker = L.marker([coordinates.latitude, coordinates.longitude], {
        icon: createPinIcon(false, true),
      })
        .addTo(map)
        .bindPopup(`<strong>${destination}</strong><br/><span style="color:#94a3b8;font-size:12px;">Destination Center</span>`);
      markersRef.current.push({ name: destination, marker: centerMarker, coords: [coordinates.latitude, coordinates.longitude] });
      bounds.push([coordinates.latitude, coordinates.longitude]);
    }

    mappableAttractions.forEach((place) => {
      const marker = L.marker([place.latitude, place.longitude], {
        icon: createPinIcon(place.isHiddenGem, false),
      })
        .addTo(map)
        .bindPopup(
          `<div style="min-width:170px;">
            <div style="font-weight:700;font-size:13px;margin-bottom:2px;">${place.name}</div>
            <div style="font-size:11px;color:#38bdf8;margin-bottom:4px;">${place.category}${place.isHiddenGem ? ' • Hidden Gem' : ''}</div>
            <div style="font-size:11px;color:#cbd5e1;">${place.location || ''}</div>
          </div>`
        );
      markersRef.current.push({ name: place.name, marker, coords: [place.latitude, place.longitude] });
      bounds.push([place.latitude, place.longitude]);
    });

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
    }

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [centerLat, centerLon, destination, hasCenter, mappableAttractions.length]);

  const focusMarker = (idx) => {
    const entry = markersRef.current[idx];
    if (entry && mapRef.current) {
      mapRef.current.setView(entry.coords, 14, { animate: true });
      entry.marker.openPopup();
    }
  };

  if (centerLat === null || centerLon === null) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center">
        <MapPin className="w-8 h-8 text-slate-500 mx-auto mb-2" />
        <p className="text-sm text-slate-300 font-medium">
          Interactive map coordinates were unavailable for {destination}.
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Attractions and locations are still listed in the itinerary and places section.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div
        ref={containerRef}
        className="w-full h-[360px] rounded-2xl overflow-hidden border border-slate-700/70 z-0"
      />
      <div className="flex flex-wrap gap-2">
        {markersRef.current.length === 0 && hasCenter && (
          <span className="text-xs text-slate-400">Click markers on the map to inspect locations.</span>
        )}
        {mappableAttractions.map((place, i) => (
          <button
            key={`${place.name}-${i}`}
            type="button"
            onClick={() => focusMarker(hasCenter ? i + 1 : i)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-slate-200 transition"
          >
            <span
              className={`w-2 h-2 rounded-full ${place.isHiddenGem ? 'bg-amber-400' : 'bg-cyan-400'}`}
            />
            {place.name}
          </button>
        ))}
      </div>
    </div>
  );
}

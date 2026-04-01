import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase/firebase";

export async function fetchRoutes() {
  const snapshot = await getDocs(collection(db, "routes"));
  return snapshot.docs.map((docSnap) => {
    const data = docSnap.data();

    const resolveCoords = (obj) => {
      if (!obj) return { lat: 0, lng: 0 };
      if (typeof obj.latitude === "number")  return { lat: obj.latitude,  lng: obj.longitude };
      if (typeof obj._lat    === "number")   return { lat: obj._lat,      lng: obj._long };
      return { lat: parseFloat(obj.lat ?? 0), lng: parseFloat(obj.lng ?? 0) };
    };

    const rawStops = data.Stops ?? data.stops ?? [];
    const stops = Array.isArray(rawStops)
      ? rawStops
          .map((s) => {
            const { lat, lng } = resolveCoords(s.coordinates ?? s);
            const kmVal = s.cumulativeKm ?? s.cummulativekm ?? s.cumulativekm ?? "0.00";
            return {
              order:        Number(s.order ?? 0),
              name:         String(s.name  ?? ""),
              lat,
              lng,
              cumulativeKm: String(kmVal).trim(),
            };
          })
          .filter((s) =>
            !isNaN(s.lat) && !isNaN(s.lng)
            && s.lat > 10.0 && s.lat < 10.6
            && s.lng > 123.5 && s.lng < 124.2
          )
          .sort((a, b) => a.order - b.order)
      : [];

    const rawGeometry = data.geometry ?? [];
    const geometry = Array.isArray(rawGeometry)
      ? rawGeometry
          .map((pt) => {
            if (pt && typeof pt.lat === "number" && typeof pt.lng === "number")
              return [pt.lat, pt.lng];
            if (pt && typeof pt.latitude === "number")
              return [pt.latitude, pt.longitude];
            if (pt && typeof pt._lat === "number")
              return [pt._lat, pt._long];
            if (Array.isArray(pt) && pt.length >= 2)
              return [pt[0], pt[1]];
            return null;
          })
          .filter((pt) => {
            if (pt === null) return false;
            const [lat, lng] = pt;
            return lat > 10.0 && lat < 10.6 && lng > 123.5 && lng < 124.2;
          })
      : [];

    const rawName   = data.route_name ?? "";
    const codeMatch = rawName.match(/([A-Z0-9]+[A-Z])$/i);
    const code    = rawName.replace(/^Route\s+/i, "").trim(); // "Route MI-05A" → "MI-05A"

    // DEBUG — check geometry loading (open browser console to see)
    console.log(`[Route ${code}] stops: ${stops.length}, geometry points: ${geometry.length}`);

    return {
      id:          docSnap.id,
      code,
      name:        rawName,
      description: data.Description ?? "",
      color:       "#e53e3e",
      lastSeen:    "—",
      stops,
      coords:      geometry.length >= 2 ? geometry : stops.map((s) => [s.lat, s.lng]),
    };
  });
}

// ── fetchPlaces ───────────────────────────────────────────────────────────────
export async function fetchPlaces() {
  const routes = await fetchRoutes();
  const seen   = new Set();
  const places = [];

  routes.forEach((route) => {
    route.stops.forEach((stop) => {
      const key = stop.name.toLowerCase().trim();
      if (!key || seen.has(key)) return;
      seen.add(key);
      places.push({
        id:     `${route.id}-${stop.order}`,
        name:   stop.name,
        type:   "stop",
        coords: [stop.lat, stop.lng],
        lat:    stop.lat,
        lng:    stop.lng,
      });
    });
  });

  return places;
}

// ── searchPlaces ──────────────────────────────────────────────────────────────
export function searchPlaces(query, places) {
  if (!query || query.trim().length < 2) return [];
  const q = query.toLowerCase();
  return places.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 6);
}

// ── Haversine distance in metres ──────────────────────────────────────────────
function haversineM(lat1, lng1, lat2, lng2) {
  const R    = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a    =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) *
    Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ── Nearest point on the geometry line ───────────────────────────────────────
function pointToLineDistance(lat, lng, coords) {
  let bestDist = Infinity;
  let bestIdx  = 0;
  for (let i = 0; i < coords.length; i++) {
    const d = haversineM(lat, lng, coords[i][0], coords[i][1]);
    if (d < bestDist) { bestDist = d; bestIdx = i; }
  }
  return { distM: bestDist, nearestIdx: bestIdx };
}

// 300m threshold — a point must be within this distance of the route line
const THRESHOLD_M = 300;

// ── getRoutesForTrip ──────────────────────────────────────────────────────────
export function getRoutesForTrip(origin, destination, routes) {
  if (!origin || !destination) return routes ?? [];

  const isCoord = (v) => v && typeof v === 'object' && typeof v.lat === 'number';

  const nearestGeomIdx = (coords, lat, lng) => {
    let best = 0, bestDist = Infinity;
    for (let i = 0; i < coords.length; i++) {
      const d = (coords[i][0] - lat) ** 2 + (coords[i][1] - lng) ** 2;
      if (d < bestDist) { bestDist = d; best = i; }
    }
    return best;
  };

  const findStopByName = (route, query) => {
    if (!query || typeof query !== 'string') return -1;
    const q = query.toLowerCase().trim();
    let idx = route.stops.findIndex(s => s.name.toLowerCase() === q);
    if (idx !== -1) return idx;
    return route.stops.findIndex(s => s.name.toLowerCase().includes(q));
  };

  const resolve = (value, route, coords) => {
    if (isCoord(value)) {
      const { distM, nearestIdx } = pointToLineDistance(value.lat, value.lng, coords);
      // DEBUG — log distance for each route so we can tune the threshold
      console.log(`[${route.code}] distM: ${Math.round(distM)}m (threshold: ${THRESHOLD_M}m)`);
      if (distM > THRESHOLD_M) return null;
      const sIdx = nearestGeomIdx(route.stops.map(s => [s.lat, s.lng]), value.lat, value.lng);
      const stop = route.stops[sIdx] ?? { name: value.name ?? 'Unknown', lat: value.lat, lng: value.lng, cumulativeKm: '0' };
      return { geomIdx: nearestIdx, stop, distM };
    } else {
      const str  = typeof value === 'string' ? value : value?.name ?? '';
      const sIdx = findStopByName(route, str);
      if (sIdx === -1) return null;
      const stop    = route.stops[sIdx];
      const geomIdx = coords.length >= 2 ? nearestGeomIdx(coords, stop.lat, stop.lng) : sIdx;
      return { geomIdx, stop, distM: 0 };
    }
  };

  const matched = [];

  for (const route of (routes ?? [])) {
    const coords = route.coords ?? [];
    if (coords.length < 2) continue;

    const oResult = resolve(origin,      route, coords);
    const dResult = resolve(destination, route, coords);

    if (!oResult || !dResult)                continue;
    if (oResult.geomIdx === dResult.geomIdx) continue;
    if (oResult.stop    === dResult.stop)    continue;

    const gStart = Math.min(oResult.geomIdx, dResult.geomIdx);
    const gEnd   = Math.max(oResult.geomIdx, dResult.geomIdx);

    const originStop = oResult.geomIdx <= dResult.geomIdx ? oResult.stop : dResult.stop;
    const destStop   = oResult.geomIdx <= dResult.geomIdx ? dResult.stop : oResult.stop;

    matched.push({
      ...route,
      originIdx:     route.stops.indexOf(originStop),
      destIdx:       route.stops.indexOf(destStop),
      segmentCoords: coords.slice(gStart, gEnd + 1),
      originStop,
      destStop,
    });
  }

  return matched;
}

// ── findNearestStop ───────────────────────────────────────────────────────────
export function findNearestStop(lat, lng, routes) {
  let nearestName = null;
  let bestDist    = Infinity;
  for (const route of (routes ?? [])) {
    for (const stop of (route.stops ?? [])) {
      if (!stop.lat || !stop.lng) continue;
      const d = (stop.lat - lat) ** 2 + (stop.lng - lng) ** 2;
      if (d < bestDist) { bestDist = d; nearestName = stop.name; }
    }
  }
  return nearestName;
}

export const RECENT_ROUTES = [
  { id: 1, name: "South Bus Terminal",             type: "terminal" },
  { id: 2, name: "Southwestern University PHINMA", type: "school"   },
  { id: 3, name: "Southpole Central Hotel",         type: "hotel"    },
];
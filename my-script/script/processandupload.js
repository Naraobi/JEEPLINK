// scripts/processAndUpload.js
//
// Reads every .geojson and .kml file in scripts/geojson/
// Extracts road geometry + stops, calculates cumulative km,
// then uploads all routes to Firestore in one batch.
//
// Setup:
//   npm install @tmcw/togeojson @xmldom/xmldom firebase
//
// Run:
//   node scripts/processAndUpload.js

import { initializeApp }            from "firebase/app";
import { getFirestore, collection, writeBatch, doc } from "firebase/firestore";
import { kml }                      from "@tmcw/togeojson";
import { DOMParser }                from "@xmldom/xmldom";
import fs                           from "fs";
import path                         from "path";
import { fileURLToPath }            from "url";

// ── Firebase config — replace with your actual values ────────────────────────
const firebaseConfig = {
  apiKey: "AIzaSyB1MxfyfFFutolNR8unKD8y9SJA8KePYPo",
  authDomain: "jeeplinkweb.firebaseapp.com",
  projectId: "jeeplinkweb",
  storageBucket: "jeeplinkweb.firebasestorage.app",
  messagingSenderId: "517533889138",
  appId: "1:517533889138:web:b6cf6b797db46a6eb3c8eb"
};

const app = initializeApp(firebaseConfig);
const db  = getFirestore(app);

const __dirname  = path.dirname(fileURLToPath(import.meta.url));
const GEOJSON_DIR = path.join(__dirname, "geojson");

// ── Haversine distance between two points (returns km) ───────────────────────
function haversine(lat1, lng1, lat2, lng2) {
  const R    = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a    =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) *
    Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ── Reject coordinates outside Cebu — catches corrupted values ───────────────
function isValidCebu(lat, lng) {
  return lat > 10.0 && lat < 10.6 && lng > 123.5 && lng < 124.2;
}

// ── Find the nearest geometry point index to a given stop coordinate ─────────
function nearestGeomIdx(line, lat, lng) {
  let best = 0, bestDist = Infinity;
  for (let i = 0; i < line.length; i++) {
    const d = (line[i].lat - lat) ** 2 + (line[i].lng - lng) ** 2;
    if (d < bestDist) { bestDist = d; best = i; }
  }
  return best;
}

// ── Load a file as GeoJSON — handles both .geojson and .kml ──────────────────
function loadAsGeoJSON(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");

  if (filePath.endsWith(".kml")) {
    const dom = new DOMParser().parseFromString(raw, "text/xml");
    return kml(dom);
  }

  return JSON.parse(raw);
}

// ── Derive a human-readable route name from the filename ─────────────────────
// "route_03A.geojson" → "Route 03A"
// "route_MI-01A.kml"  → "Route MI-01A"
function routeNameFromFile(filename) {
  return filename
    .replace(/\.(geojson|kml)$/, "")
    .replace(/^route_/i, "Route ");
}

// ── Process one file → extract geometry, stops, cumulative km ────────────────
function processFile(filePath, routeName) {
  let geojson;
  try {
    geojson = loadAsGeoJSON(filePath);
  } catch (err) {
    console.log(`  ✗ Failed to parse file: ${err.message}`);
    return null;
  }

  const features = geojson.features ?? [];

  // ── Extract road geometry from LineString ──
  const lineFeature = features.find(f => f.geometry?.type === "LineString");
  if (!lineFeature) {
    console.log(`  ⚠ No LineString found — skipping`);
    return null;
  }

  const geometry = lineFeature.geometry.coordinates
    .map(([lng, lat]) => ({ lat, lng }))                  // GeoJSON is [lng,lat] — convert to {lat,lng} object
    .filter(pt => isValidCebu(pt.lat, pt.lng));           // drop corrupted points

  if (geometry.length < 2) {
    console.log(`  ⚠ Not enough valid geometry points — skipping`);
    return null;
  }

  // ── Build cumulative distance array along the line ──
  const cumDist = [0];
  for (let i = 1; i < geometry.length; i++) {
    cumDist.push(
      cumDist[i - 1] + haversine(
        geometry[i - 1].lat, geometry[i - 1].lng,
        geometry[i].lat,     geometry[i].lng
      )
    );
  }
  const totalDistance = cumDist[cumDist.length - 1].toFixed(2);

  // ── Extract stops from Point features ──
  const stopFeatures = features.filter(f => {
    if (f.geometry?.type !== "Point") return false;
    const name =
      f.properties?.["MAJOR STOPS"] ??
      f.properties?.name             ??
      f.properties?.Name             ??   // KML uses "Name"
      "";
    return name.trim().length > 0;
  });

  const Stops = stopFeatures
    .map((f, i) => {
      const [lng, lat] = f.geometry.coordinates;
      if (!isValidCebu(lat, lng)) return null;

      const name =
        f.properties?.["MAJOR STOPS"] ??
        f.properties?.name             ??
        f.properties?.Name             ??
        `Stop ${i + 1}`;

      // Find where this stop sits along the geometry line
      const idx          = nearestGeomIdx(geometry, lat, lng);
      const cumulativeKm = cumDist[idx].toFixed(3);

      return {
        order:        i + 1,       // re-numbered after sort below
        name:         name.trim(),
        lat:          parseFloat(lat.toFixed(8)),
        lng:          parseFloat(lng.toFixed(8)),
        cumulativeKm,
      };
    })
    .filter(Boolean)
    // Sort stops by their position along the route
    .sort((a, b) => parseFloat(a.cumulativeKm) - parseFloat(b.cumulativeKm))
    // Re-number in correct order
    .map((s, i) => ({ ...s, order: i + 1 }));

  return { routeName, Stops, geometry, totalDistance };
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function run() {
  // Check the geojson folder exists
  if (!fs.existsSync(GEOJSON_DIR)) {
    console.error(`\n✗ Folder not found: ${GEOJSON_DIR}`);
    console.error("  Create it and add your .geojson or .kml files first.\n");
    process.exit(1);
  }

  // Find all .geojson and .kml files
  const files = fs.readdirSync(GEOJSON_DIR)
    .filter(f => f.endsWith(".geojson") || f.endsWith(".kml"))
    .sort();

  if (files.length === 0) {
    console.error("\n✗ No .geojson or .kml files found in scripts/geojson/\n");
    process.exit(1);
  }

  console.log(`\nFound ${files.length} file(s) in scripts/geojson/`);
  console.log("Processing...\n");

  const routes      = [];
  const skipped     = [];

  for (const file of files) {
    const filePath  = path.join(GEOJSON_DIR, file);
    const routeName = routeNameFromFile(file);

    process.stdout.write(`  ${routeName.padEnd(20)}`);

    const result = processFile(filePath, routeName);

    if (result) {
      routes.push(result);
      console.log(
        `✓  ${result.Stops.length} stops | ` +
        `${result.totalDistance} km | ` +
        `${result.geometry.length} road points`
      );
    } else {
      skipped.push(file);
    }
  }

  if (routes.length === 0) {
    console.error("\n✗ No valid routes to upload.\n");
    process.exit(1);
  }

  console.log(`\n${"─".repeat(55)}`);
  console.log(`Ready to upload: ${routes.length} route(s)`);
  if (skipped.length > 0) {
    console.log(`Skipped:         ${skipped.length} file(s) — ${skipped.join(", ")}`);
  }
  console.log(`${"─".repeat(55)}\n`);

  // ── Upload to Firestore using batch writes ──
  // Firestore batches max 500 operations — split if needed
  const BATCH_SIZE = 400;
  let   uploaded   = 0;

  for (let i = 0; i < routes.length; i += BATCH_SIZE) {
    const chunk = routes.slice(i, i + BATCH_SIZE);
    const batch = writeBatch(db);

    for (const route of chunk) {
      const ref = doc(collection(db, "routes"));
      batch.set(ref, {
        route_name:    route.routeName,
        Description:   "",             // fill in via admin panel after upload
        totalDistance: route.totalDistance,
        base_coverage: "4",            // default — adjust per route if needed
        Stops:         route.Stops,
        geometry:      route.geometry,
        createdAt:     new Date(),
        updatedAt:     new Date(),
      });
    }

    process.stdout.write(`  Uploading batch ${Math.floor(i / BATCH_SIZE) + 1}...`);
    await batch.commit();
    uploaded += chunk.length;
    console.log(` ✓ (${uploaded}/${routes.length})`);
  }

  console.log(`\n✅ Done! ${uploaded} route(s) uploaded to Firestore.\n`);
  console.log("Next steps:");
  console.log("  1. Open your admin panel");
  console.log("  2. Fill in the Description for each route");
  console.log("  3. Adjust base_coverage per route if needed\n");

  process.exit(0);
}

run().catch(err => {
  console.error("\n✗ Upload failed:", err.message);
  console.error(err);
  process.exit(1);
});
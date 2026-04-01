import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { fetchRoutes } from './mockdata';
import './mapview.css';

// Fix default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const CEBU_CENTER  = [10.3157, 123.8854];
const DEFAULT_ZOOM = 14;

export default function MapView({ selectedRoute, searchResult }) {
  const containerRef    = useRef(null);
  const mapRef          = useRef(null);
  const routeLayerRef   = useRef(null);
  const markersRef      = useRef([]);
  const stopMarkersRef  = useRef([]);
  const [mapReady,      setMapReady]  = useState(false);

  const [routeMap, setRouteMap] = useState({});
  const [loadingRoutes, setLoadingRoutes] = useState(true);

  // ── Fetch all routes from Firestore once on mount ──────────────────────────
  useEffect(() => {
    fetchRoutes()
      .then((routes) => {
        const map = {};
        routes.forEach((r) => {
          map[r.code]               = r;
          map[r.name.toLowerCase()] = r;
          map[r.name.toUpperCase()] = r;

          const stripped = r.code.replace(/^[A-Z]+-/i, '');
          if (stripped !== r.code) map[stripped] = r;
          map[`MI-${r.code}`] = r;
        });
        setRouteMap(map);
      })
      .catch((err) => console.error("Failed to load routes from Firestore:", err))
      .finally(() => setLoadingRoutes(false));
  }, []);

  // ── Init Leaflet map ───────────────────────────────────────────────────────
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      if (width > 0 && height > 0 && !mapRef.current) {
        observer.disconnect();
        initMap(container);
      }
    });

    observer.observe(container);

    return () => {
      observer.disconnect();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        setMapReady(false);
      }
    };
  }, []);

  function initMap(container) {
    const map = L.map(container, {
      center:      CEBU_CENTER,
      zoom:        DEFAULT_ZOOM,
      zoomControl: false,
      
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>',
      subdomains:  'abcd',
      maxZoom:     19,
    }).addTo(map);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom:     19,
      opacity:     0.35,
    }).addTo(map);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}{r}.png', {
      attribution: '',
      subdomains:  'abcd',
      maxZoom:     19,
      pane:        'shadowPane',
    }).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    mapRef.current = map;
    setMapReady(true);
  }

  // ── Draw route whenever selectedRoute or routeMap changes ─────────────────
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const map = mapRef.current;

    if (routeLayerRef.current) { map.removeLayer(routeLayerRef.current); routeLayerRef.current = null; }
    markersRef.current.forEach((m)     => map.removeLayer(m));   markersRef.current     = [];
    stopMarkersRef.current.forEach((m) => map.removeLayer(m));   stopMarkersRef.current = [];

    if (!selectedRoute) return;

    const routeData = routeMap[selectedRoute.code] ||
                      routeMap[selectedRoute.code.replace(/^[A-Z]+-/i, '')] ||
                      routeMap[`MI-${selectedRoute.code}`] ||
                      routeMap[(selectedRoute.name ?? "").toLowerCase()] ||
                      selectedRoute;

    const mergedRoute = {
      ...routeData,
      segmentCoords: selectedRoute.segmentCoords ?? routeData.segmentCoords,
      originStop:    selectedRoute.originStop    ?? routeData.originStop,
      destStop:      selectedRoute.destStop      ?? routeData.destStop,
      originIdx:     selectedRoute.originIdx     ?? 0,
      destIdx:       selectedRoute.destIdx       ?? (routeData.stops?.length - 1 ?? 0),
    };

    const hasSegment = mergedRoute.segmentCoords?.length >= 2;
    const coords     = hasSegment
      ? mergedRoute.segmentCoords
      : (routeData?.coords ?? []);

    if (coords.length < 2) {
      console.warn(`No coordinates found for route "${selectedRoute.code}" in Firestore.`);
      return;
    }

    // ── Polyline — blue for segment, grey-dashed for full route context ──
    if (hasSegment && routeData?.coords?.length >= 2) {
      L.polyline(routeData.coords, {
        color: '#cbd5e1', weight: 3, opacity: 0.5,
        lineCap: 'round', lineJoin: 'round', dashArray: '6 4',
      }).addTo(map);
    }

    const polyline = L.polyline(coords, {
      color:     '#1652F0',   // ← blue
      weight:    4,
      opacity:   0.9,
      lineCap:   'round',
      lineJoin:  'round',
    }).addTo(map);
    routeLayerRef.current = polyline;

    // ── Origin dot — blue ──
    const originIcon = L.divIcon({
      html: `<div style="width:14px;height:14px;background:#3b63c8;border:3px solid white;border-radius:50%;box-shadow:0 2px 8px rgba(0,0,0,0.3);"></div>`,
      iconSize: [14, 14], iconAnchor: [7, 7], className: '',
    });

    // ── Destination pin — blue ──
    const destIcon = L.divIcon({
      html: `<div style="width:20px;height:28px;">
        <svg width="20" height="28" viewBox="0 0 20 28" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M10 0C4.48 0 0 4.48 0 10C0 17.5 10 28 10 28S20 17.5 20 10C20 4.48 15.52 0 10 0Z" fill="#1652F0"/>
          <circle cx="10" cy="10" r="4" fill="white"/>
        </svg>
      </div>`,
      iconSize: [20, 28], iconAnchor: [10, 28], className: '',
    });

    const originCoord = coords[0];
    const destCoord   = coords[coords.length - 1];

    // permanent: false ensures tooltips only show on hover, not permanently
    const originMarker = L.marker(originCoord, { icon: originIcon })
      .bindTooltip(mergedRoute.originStop?.name ?? 'Origin', {
        direction: 'top', offset: [0, -4], className: 'stop-tooltip', permanent: false,
      })
      .addTo(map);
    const destMarker = L.marker(destCoord, { icon: destIcon })
      .bindTooltip(mergedRoute.destStop?.name ?? 'Destination', {
        direction: 'top', offset: [0, -30], className: 'stop-tooltip', permanent: false,
      })
      .addTo(map);
    markersRef.current = [originMarker, destMarker];

    // ── Intermediate stops — blue border ──
    const stopIcon = L.divIcon({
      html: `<div style="width:8px;height:8px;background:white;border:2px solid #1652F0;border-radius:50%;box-shadow:0 1px 4px rgba(0,0,0,0.25);"></div>`,
      iconSize: [8, 8], iconAnchor: [4, 4], className: '',
    });

    const segmentStops = hasSegment
      ? (routeData?.stops ?? []).slice(mergedRoute.originIdx + 1, mergedRoute.destIdx)
      : (routeData?.stops ?? []).slice(1, -1);

    segmentStops.forEach((stop) => {
      const m = L.marker([stop.lat, stop.lng], { icon: stopIcon })
        .bindTooltip(stop.name, {
          direction: 'top', offset: [0, -6], className: 'stop-tooltip', permanent: false,
        })
        .addTo(map);
      stopMarkersRef.current.push(m);
    });

    map.fitBounds(polyline.getBounds(), { padding: [60, 60] });

  }, [selectedRoute, mapReady, routeMap]);

  return (
    <div style={{ flex: 1, position: 'relative', height: '100vh', minWidth: 0 }}>
      <div
        ref={containerRef}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      />

      {loadingRoutes && (
        <div style={{
          position: 'absolute', top: 12, left: '50%', transform: 'translateX(-50%)',
          background: 'rgba(255,255,255,0.92)', padding: '6px 16px', borderRadius: 20,
          fontSize: 13, color: '#444', boxShadow: '0 2px 8px rgba(0,0,0,0.15)', zIndex: 1000,
        }}>
          Loading routes…
        </div>
      )}

      {selectedRoute && (
        <div className="route-info-panel">
          <div className="route-info-panel__code">{selectedRoute.code}</div>

          {selectedRoute.originStop && selectedRoute.destStop ? (
            <div className="route-info-panel__trip">
              <div className="route-info-panel__trip-row">
                <span className="route-info-panel__dot origin" />
                <span>{selectedRoute.originStop.name}</span>
              </div>
              <div className="route-info-panel__trip-line" />
              <div className="route-info-panel__trip-row">
                <span className="route-info-panel__dot dest" />
                <span>{selectedRoute.destStop.name}</span>
              </div>
            </div>
          ) : (
            <div className="route-info-panel__desc">{selectedRoute.description}</div>
          )}
        </div>
      )}
    </div>
  );
}
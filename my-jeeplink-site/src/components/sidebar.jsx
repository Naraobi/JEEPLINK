import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Link } from "react-router-dom";
import './sidebar.css';
import logo from "../assets/logo.png"
import iconbus from "../assets/bus.png"
import { fetchRoutes, fetchPlaces, searchPlaces, getRoutesForTrip, findNearestStop } from './mockdata';
import RouteDetailPanel from './sidebar2';

const IconSearch = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
    <circle cx="11" cy="11" r="7"/>
    <path d="m21 21-4.35-4.35"/>
  </svg>
);

const IconClock = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
    <circle cx="12" cy="12" r="9"/>
    <path d="M12 7v5l3 3"/>
  </svg>
);

const IconX = () => (
  <svg width="8" height="8" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <path d="M2 2l8 8M10 2l-8 8"/>
  </svg>
);

const IconSwap = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M7 16V4m0 0L3 8m4-4l4 4"/>
    <path d="M17 8v12m0 0l4-4m-4 4l-4-4"/>
  </svg>
);

function HighlightMatch({ text, query }) {
  if (!query) return <span>{text}</span>;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return <span>{text}</span>;
  return (
    <span>
      {text.slice(0, idx)}
      <mark>{text.slice(idx, idx + query.length)}</mark>
      {text.slice(idx + query.length)}
    </span>
  );
}

function PlaceTypeIcon({ type }) {
  const icons = { terminal:'🚌', school:'🏫', hotel:'🏨', mall:'🛍️', government:'🏛️', business:'🏢', landmark:'📍', market:'🛒', district:'📍', stop:'🚏' };
  return <span style={{ fontSize: 14 }}>{icons[type] || '📍'}</span>;
}

export default function Sidebar({ onSearch, onSelectRoute, prefilledDest, onPrefilledDestUsed }) {
  const [origin,              setOrigin]              = useState('');
  const [destination,         setDestination]         = useState(prefilledDest?.name ?? '');
  const [activeField,         setActiveField]         = useState(null);
  const [originResults,       setOriginResults]       = useState([]);
  const [destResults,         setDestResults]         = useState([]);
  const [routes,              setRoutes]              = useState([]);
  const [mode,                setMode]                = useState('recent');
  const [selectedRoute,       setSelectedRoute]       = useState(null);
  const [detailRoute,         setDetailRoute]         = useState(null);
  const [selectedOriginPlace, setSelectedOriginPlace] = useState(null);
  const [selectedDestPlace,   setSelectedDestPlace]   = useState(
    prefilledDest?.lat ? { name: prefilledDest.name, lat: prefilledDest.lat, lng: prefilledDest.lng } : null
  );
  const [allRoutes,           setAllRoutes]           = useState([]);
  const [allPlaces,           setAllPlaces]           = useState([]);
  const [dataLoading,         setDataLoading]         = useState(true);

  const [recentSearches, setRecentSearches] = useState(() => {
    try { return JSON.parse(localStorage.getItem('jeeplink_recent') || '[]'); }
    catch { return []; }
  });

  const originRef     = useRef(null);
  const destRef       = useRef(null);
  const debounceTimer = useRef(null);

  const saveRecentSearch = (place) => {
    setRecentSearches((prev) => {
      const filtered = prev.filter((p) => p.name !== place.name);
      const updated  = [place, ...filtered].slice(0, 5);
      try { localStorage.setItem('jeeplink_recent', JSON.stringify(updated)); } catch {}
      return updated;
    });
  };

  useEffect(() => {
    if (!prefilledDest) return;
    setDestination(prefilledDest.name);
    setSelectedDestPlace({
      name: prefilledDest.name,
      lat:  prefilledDest.lat,
      lng:  prefilledDest.lng,
    });
    setMode('searching');
    onPrefilledDestUsed?.();
    setTimeout(() => originRef.current?.focus(), 150);
  }, [prefilledDest]);

  useEffect(() => {
    Promise.all([fetchRoutes(), fetchPlaces()])
      .then(([routeList, placeList]) => {
        console.log('[JeepLink] Loaded routes:', routeList.length, routeList.map(r => r.code));
        console.log('[JeepLink] Loaded places:', placeList.length);
        setAllRoutes(routeList);
        setAllPlaces(placeList);
      })
      .catch((err) => console.error("Sidebar: failed to load Firestore data", err))
      .finally(() => setDataLoading(false));
  }, []);

  const getSidebarState = () => {
    if (mode === 'routes') return 'routes';
    if (activeField === 'origin'      && origin.length >= 2)      return 'origin-search';
    if (activeField === 'destination' && destination.length >= 2) return 'dest-search';
    return 'recent';
  };

  const sidebarState = getSidebarState();

  const queryNominatim = useCallback(async (val) => {
    try {
      const url =
        `https://nominatim.openstreetmap.org/search?` +
        `q=${encodeURIComponent(val + ' Cebu Philippines')}` +
        `&format=json&limit=5&bounded=1&viewbox=123.5,10.0,124.2,10.6`;
      const res  = await fetch(url, { headers: { 'User-Agent': 'JeepLink/1.0' } });
      const data = await res.json();
      return data
        .filter(item => {
          const lat = parseFloat(item.lat), lng = parseFloat(item.lon);
          return lat > 10.0 && lat < 10.6 && lng > 123.5 && lng < 124.2;
        })
        .map((item, i) => ({
          id:         `nom-${i}-${Date.now()}`,
          name:       item.display_name.split(',')[0].trim(),
          type:       item.type ?? 'place',
          coords:     [parseFloat(item.lat), parseFloat(item.lon)],
          isExternal: true,
          lat:        parseFloat(item.lat),
          lng:        parseFloat(item.lon),
        }));
    } catch { return []; }
  }, []);

  const searchWithFallback = useCallback((val, setResults) => {
    if (val.length < 2) { setResults([]); return; }
    const local = searchPlaces(val, allPlaces);
    setResults(local);
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(async () => {
      const external = await queryNominatim(val);
      if (external.length > 0) {
        setResults(prev => {
          const seen   = new Set(prev.map(p => p.name.toLowerCase()));
          const merged = [...prev, ...external.filter(p => !seen.has(p.name.toLowerCase()))].slice(0, 6);
          return merged;
        });
      } else {
        setResults(prev => {
          if (prev.length > 0) return prev;
          const allStops = allPlaces.slice(0, 5).map(p => ({
            ...p,
            type: 'stop',
            hint: `Nearest stop — search for a street or landmark instead`,
          }));
          return allStops;
        });
      }
    }, 600);
  }, [allPlaces, queryNominatim]);

  const handleOriginChange = useCallback((e) => {
    const val = e.target.value;
    setOrigin(val);
    setMode('searching');
    setRoutes([]);
    setSelectedOriginPlace(null);
    searchWithFallback(val, setOriginResults);
  }, [searchWithFallback]);

  const handleDestChange = useCallback((e) => {
    const val = e.target.value;
    setDestination(val);
    setMode('searching');
    setRoutes([]);
    setSelectedDestPlace(null);
    searchWithFallback(val, setDestResults);
  }, [searchWithFallback]);

  const handleSelectOrigin = (place) => {
    setOrigin(place.name);
    setOriginResults([]);
    setActiveField(null);
    setSelectedOriginPlace(place);
    console.log('[JeepLink] origin selected:', place.name, 'lat:', place.lat, 'lng:', place.lng);
    saveRecentSearch(place);
    destRef.current?.focus();
  };

  const handleSelectDest = (place) => {
    setDestination(place.name);
    setDestResults([]);
    setActiveField(null);
    setSelectedDestPlace(place);
    console.log('[JeepLink] dest selected:', place.name, 'lat:', place.lat, 'lng:', place.lng);
    saveRecentSearch(place);
  };

  const handleSwap = () => {
    setOrigin(destination);
    setDestination(origin);
    setSelectedOriginPlace(selectedDestPlace);
    setSelectedDestPlace(selectedOriginPlace);
    setOriginResults([]);
    setDestResults([]);
  };

  const handleSearch = () => {
    if (!origin || !destination) return;

    let resolvedOrigin      = origin.trim();
    let resolvedDestination = destination.trim();

    if (selectedOriginPlace?.lat && selectedOriginPlace?.lng) {
      resolvedOrigin = {
        lat:  selectedOriginPlace.lat,
        lng:  selectedOriginPlace.lng,
        name: origin,
      };
    }

    if (selectedDestPlace?.lat && selectedDestPlace?.lng) {
      resolvedDestination = {
        lat:  selectedDestPlace.lat,
        lng:  selectedDestPlace.lng,
        name: destination,
      };
    }

    console.log('[JeepLink] Searching:', resolvedOrigin, '→', resolvedDestination);
    console.log('[JeepLink] allRoutes loaded:', allRoutes.length);
    console.log('[JeepLink] originPlace:', selectedOriginPlace);
    console.log('[JeepLink] destPlace:', selectedDestPlace);

    const found = getRoutesForTrip(resolvedOrigin, resolvedDestination, allRoutes);

    console.log('[JeepLink] Routes found:', found.length, found.map(r => r.code));

    setRoutes(found);
    setMode('routes');
    setActiveField(null);
    onSearch?.({ origin, destination, routes: found });
  };

  const handleSelectRoute = (route) => {
    setSelectedRoute(route.id);
    onSelectRoute?.(route);
    setDetailRoute(route);
  };

  const clearOrigin = () => {
    setOrigin('');
    setOriginResults([]);
    setSelectedOriginPlace(null);
    originRef.current?.focus();
  };

  const clearDest = () => {
    setDestination('');
    setDestResults([]);
    setSelectedDestPlace(null);
    destRef.current?.focus();
  };

  const RecentList = () => (
    <>
      <div className="list-label">Recent Searches</div>
      {recentSearches.length === 0 && <div className="empty-state">No recent searches yet.</div>}
      {recentSearches.map((item, i) => (
        <button key={i} className="place-item"
          onClick={() => activeField === 'destination' ? handleSelectDest(item) : handleSelectOrigin(item)}
        >
          <div className="place-item__icon"><IconClock /></div>
          <div className="place-item__text"><div className="place-item__name">{item.name}</div></div>
        </button>
      ))}
    </>
  );

  const SearchList = ({ results, query, onSelect, label }) => (
    <>
      <div className="list-label">{label}</div>
      {dataLoading && <div className="empty-state">Loading stops…</div>}
      {!dataLoading && results.length === 0 && query.length >= 2 && (
        <div className="empty-state">
          <div>No results for &ldquo;{query}&rdquo;</div>
          <div style={{ fontSize: 11, marginTop: 6, color: 'var(--color-text-tertiary, #9ca3af)', lineHeight: 1.5 }}>
            Try a nearby landmark, street name,<br/>school, mall, or barangay instead
          </div>
        </div>
      )}
      {results.map((place) => (
        <button key={place.id} className={`place-item ${activeField ? 'place-item--active' : ''}`} onClick={() => onSelect(place)}>
          <div className="place-item__icon place-item__icon--highlight"><PlaceTypeIcon type={place.type} /></div>
          <div className="place-item__text">
            <div className="place-item__name"><HighlightMatch text={place.name} query={query} /></div>
            <div className="place-item__sub">{place.type}</div>
          </div>
        </button>
      ))}
    </>
  );

  const RoutesList = () => (
    <>
      <button className="back-btn" onClick={() => { setMode('searching'); setRoutes([]); setSelectedRoute(null); }}>
        ← Back to search
      </button>
      <div className="list-label">
        {routes.length > 0 ? `${routes.length} route${routes.length !== 1 ? 's' : ''} found` : 'Routes'}
      </div>
      {routes.length === 0 && <div className="empty-state">No routes connect these stops.</div>}
      {routes.map((route) => (
        <button key={route.id} className="route-item" onClick={() => handleSelectRoute(route)}
          style={selectedRoute === route.id ? { background: 'var(--bg-hover)' } : {}}
        >
          <div className="route-item__badge">
            <img src={iconbus} alt="Bus" className="route-item__icon" />
          </div>
          <div className="route-item__info">
            <div className="route-item__code">{route.code}</div>
            <div className="route-item__time"><span className="route-item__dot" />{route.lastSeen}</div>
          </div>
        </button>
      ))}
    </>
  );

  const canSearch = origin.trim().length > 0 && destination.trim().length > 0;

  if (detailRoute) {
    return (
      <RouteDetailPanel
        route={detailRoute}
        originStop={detailRoute.originStop}
        destStop={detailRoute.destStop}
        onClose={() => setDetailRoute(null)}
      />
    );
  }

  return (
    <aside style={{ width:'300px', minWidth:'300px', maxWidth:'300px', height:'100vh', background:'#ffffff',
      display:'flex', flexDirection:'column', boxShadow:'2px 0 16px rgba(0,0,0,0.10)',
      zIndex:100, flexShrink:0, overflow:'hidden', position:'relative' }}>

      {/* Header */}
      <div className="sidebar__header">
        <div className="sidebar__logo-wrap">
    <Link to="/">
      <img 
        src={logo} 
        alt="JeepLink Logo" 
        onError={(e) => { e.target.style.display = "none"; }} />
      </Link>     
   </div>
        <span className="sidebar__brand">JeepLink</span>
      </div>

      {/* Search fields — hidden when viewing routes */}
      {mode !== 'routes' && (
        <div className="sidebar__fields">
          <div className="field-group">
            <label className="field-group__label">Origin</label>
            <div className="field-group__input-wrap">
              <input
                ref={originRef}
                className="field-group__input"
                placeholder="Enter origin"
                value={origin}
                onChange={handleOriginChange}
                autoComplete="off"
                onFocus={() => setActiveField('origin')}
                onBlur={() => setTimeout(() => setActiveField(f => f === 'origin' ? null : f), 150)}
              />
              {origin && <button className="field-group__clear" onClick={clearOrigin} tabIndex={-1}><IconX /></button>}
            </div>
          </div>

          <div className="field-group">
            <label className="field-group__label">Destination</label>
            <div className="field-group__input-wrap">
              <input
                ref={destRef}
                className="field-group__input"
                placeholder="Enter destination"
                value={destination}
                onChange={handleDestChange}
                autoComplete="off"
                onFocus={() => setActiveField('destination')}
                onBlur={() => setTimeout(() => setActiveField(f => f === 'destination' ? null : f), 150)}
              />
              {destination && <button className="field-group__clear" onClick={clearDest} tabIndex={-1}><IconX /></button>}
            </div>
             <button className="swap-btn" onClick={handleSwap} title="Swap origin and destination">
              <IconSwap />
            </button>
          </div>
        </div>
      )}

      {/* List section */}
      <div className="sidebar__list-section">
        {sidebarState === 'recent'        && <RecentList />}
        {sidebarState === 'origin-search' && <SearchList results={originResults} query={origin}      onSelect={handleSelectOrigin} label="Search" />}
        {sidebarState === 'dest-search'   && <SearchList results={destResults}   query={destination} onSelect={handleSelectDest}   label="Search" />}
        {sidebarState === 'routes'        && <RoutesList />}
      </div>

      {/* Search button — hidden once routes are shown */}
      {mode !== 'routes' && (
        <div className="sidebar__footer">
          <button className="search-btn" onClick={handleSearch} disabled={!canSearch}>
            <IconSearch /> Search
          </button>
        </div>
      )}
    </aside>
  );
}
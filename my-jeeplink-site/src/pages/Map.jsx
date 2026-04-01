  import React, { useState, useEffect } from 'react';
  import { useLocation } from 'react-router-dom';
  import Sidebar from '../components/sidebar';
  import MapView from '../components/mapview';
  import "../style.css"

  export default function App() {
    const location = useLocation();

    const [selectedRoute, setSelectedRoute] = useState(null);
    const [searchResult,  setSearchResult]  = useState(null);
    const [prefilledDest, setPrefilledDest] = useState(null);

    // ── Read destination passed from the home page SearchSection ─────────────
    // When the user searches on the home page and clicks Go, React Router
    // navigates here with location.state.destination = { name, lat, lng }
    useEffect(() => {
      if (location.state?.destination) {
        setPrefilledDest(location.state.destination);
      }
    }, [location.state]);

    return (
      <div style={{
        display: 'flex',
        flexDirection: 'row',
        height: '100vh',
        width: '100vw',
        overflow: 'hidden',
        position: 'fixed',
        top: 0, left: 0,
        margin: 0, padding: 0,
      }}>
        <Sidebar
          onSearch={(result) => { setSearchResult(result); setSelectedRoute(null); }}
          onSelectRoute={setSelectedRoute}
          prefilledDest={prefilledDest}
          onPrefilledDestUsed={() => setPrefilledDest(null)}
        />
        <MapView
          selectedRoute={selectedRoute}
          searchResult={searchResult}
        />
      </div>
    );
  }
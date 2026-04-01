import './SearchSection.css'
import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

async function searchNominatim(query) {
  try {
    const url =
      `https://nominatim.openstreetmap.org/search?` +
      `q=${encodeURIComponent(query + ' Cebu Philippines')}` +
      `&format=json&limit=6&bounded=1` +
      `&viewbox=123.5,10.0,124.2,10.6`;
    const res  = await fetch(url, { headers: { 'User-Agent': 'JeepLink/1.0' } });
    const data = await res.json();
    return data
      .filter(item => {
        const lat = parseFloat(item.lat), lng = parseFloat(item.lon);
        return lat > 10.0 && lat < 10.6 && lng > 123.5 && lng < 124.2;
      })
      .map(item => ({
        name:    item.display_name.split(',')[0].trim(),
        address: item.display_name.split(',').slice(1, 3).join(',').trim(),
        lat:     parseFloat(item.lat),
        lng:     parseFloat(item.lon),
      }));
  } catch { return []; }
}

function SearchSection() {
  const navigate      = useNavigate();
  const [destination, setDestination] = useState('');
  const [results,     setResults]     = useState([]);
  const [loading,     setLoading]     = useState(false);
  const [open,        setOpen]        = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const debounceTimer = useRef(null);
  const sectionRef    = useRef(null);

  const goToMap = (place) => {
    navigate('/map', {
      state: { destination: { name: place.name, lat: place.lat, lng: place.lng } }
    });
  };

  const handleSelect = (place) => {
    setDestination(place.name);
    setOpen(false);
    setResults([]);
    goToMap(place);
  };

  const handleGo = () => {
    if (!destination.trim()) return;
    if (highlighted >= 0 && results[highlighted]) {
      handleSelect(results[highlighted]);
    } else if (results.length > 0) {
      handleSelect(results[0]);
    } else {
      searchNominatim(destination).then(found => {
        if (found[0]) handleSelect(found[0]);
        else navigate('/map', { state: { destination: { name: destination, lat: null, lng: null } } });
      });
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlighted(h => Math.min(h + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlighted(h => Math.max(h - 1, -1));
    } else if (e.key === 'Enter') {
      handleGo();
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const handleChange = (e) => {
    const val = e.target.value;
    setDestination(val);
    setHighlighted(-1);
    if (val.trim().length < 2) {
      setResults([]); setOpen(false); setLoading(false);
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
      return;
    }
    setLoading(true); setOpen(true);
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(async () => {
      const found = await searchNominatim(val);
      setResults(found);
      setLoading(false);
    }, 500);
  };

  useEffect(() => {
    const handler = (e) => {
      if (!sectionRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="search-section" ref={sectionRef}>
      <h1>The Public Transportation Guide that You Need!</h1>
      <div className="search-bar">
        <input
          type="text"
          placeholder="Where are you going?(Ex.Urgello)"
          value={destination}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onFocus={() => destination.length >= 2 && setOpen(true)}
          autoComplete="off"
        />
        <button onClick={handleGo}>Go</button>
      </div>

      {open && (loading || results.length > 0) && (
        <ul className="search-dropdown">
          {loading && <li className="search-dropdown__loading">Searching…</li>}
          {!loading && results.map((place, i) => (
            <li
              key={i}
              className={`search-dropdown__item${highlighted === i ? ' search-dropdown__item--active' : ''}`}
              onMouseEnter={() => setHighlighted(i)}
              onMouseDown={(e) => { e.preventDefault(); handleSelect(place); }}
            >
              <span className="search-dropdown__name">{place.name}</span>
              {place.address && <span className="search-dropdown__address">{place.address}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default SearchSection
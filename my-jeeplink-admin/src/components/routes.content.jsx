import { useState, useCallback, memo, useEffect } from "react";
import {
  collection,
  onSnapshot,
  deleteDoc,
  doc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase";
import logo from "../assets/logo.png";
import "./routes.content.css";

// ── Fixed standard fares (government-regulated, never stored in Firestore) ────
const FIXED_FARES = {
  modern: {
    base_price:               "15",
    discount_price:           "12",
    additional_priceperkm:    "2.20",
    additional_discountprice: "1.76",
  },
  traditional: {
    base_price:                "13",
    discount_price:            "10.5",
    additional_priceperkm:     "1.80",
    additional_discountedprice:"1.44",
  },
};

// ── Normalize stops ───────────────────────────────────────────────────────────

function normalizeStops(data) {
  const raw = data.Stops ?? data.stops ?? [];
  if (!Array.isArray(raw) || raw.length === 0) return [];
  return raw
    .map((stop) => {
      const orderVal =
        stop["order"] ??
        stop["order "] ??
        Object.entries(stop).find(([k]) => k.trim() === "order")?.[1] ??
        0;

      const kmVal =
        stop["cumulativeKm"] ??
        stop["cummulativekm"] ??
        stop["cumulativekm"] ??
        Object.entries(stop).find(([k]) =>
          k.trim().toLowerCase().replace(/m+/, "m") === "cumulativekm"
        )?.[1] ??
        "0.00";

      const coords = stop.coordinates;
      const lat = coords?.latitude  ?? coords?._lat  ?? stop.lat  ?? "";
      const lng = coords?.longitude ?? coords?._long ?? stop.lng  ?? "";

      return {
        order:        Number(orderVal) || 0,
        name:         String(stop.name || "—"),
        lat:          String(lat),
        lng:          String(lng),
        cumulativeKm: String(kmVal).trim(),
      };
    })
    .sort((a, b) => a.order - b.order);
}

// ── Date helpers ──────────────────────────────────────────────────────────────

function formatDate(timestamp) {
  if (!timestamp) return "—";
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatDateTime(timestamp) {
  if (!timestamp) return "—";
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleString("en-US", {
    month: "short", day: "numeric", year: "numeric",
    hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true,
  });
}

// ── Editable Stop Row ─────────────────────────────────────────────────────────

function StopRow({ stop, index, onChange, onDelete }) {
  const set = (field) => (e) => onChange(index, field, e.target.value);
  return (
    <div className="stop-edit-row">
      <div className="stop-order">{stop.order}</div>
      <div className="stop-edit-fields">
        <input type="text" value={stop.name} onChange={set("name")} placeholder="Stop name" className="stop-input stop-input-name" />
        <div className="stop-input-row">
          <input type="text" value={stop.lat}          onChange={set("lat")}          placeholder="Latitude"      className="stop-input" />
          <input type="text" value={stop.lng}          onChange={set("lng")}          placeholder="Longitude"     className="stop-input" />
          <input type="text" value={stop.cumulativeKm} onChange={set("cumulativeKm")} placeholder="Cumulative km" className="stop-input stop-input-km" />
        </div>
      </div>
      <button className="stop-delete-btn" onClick={() => onDelete(index)} title="Remove stop">✕</button>
    </div>
  );
}

// ── View/Edit Modal ───────────────────────────────────────────────────────────

const RouteModal = memo(function RouteModal({ route, mode, onClose, onSave }) {
  const isView = mode === "view";
  const [tab,    setTab]    = useState("overview");
  const [saving, setSaving] = useState(false);

  const toForm = (r) => ({
    route_name:    r.route_name    || "",
    Description:   r.Description   || "",
    totalDistance: r.totalDistance || "",
    base_coverage: r.base_coverage || "",
    Stops:         r.Stops         || [],
  });

  const [form, setForm] = useState(toForm(route));

  const handleBackdrop = useCallback((e) => { if (e.target === e.currentTarget) onClose(); }, [onClose]);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleStopChange = useCallback((index, field, value) => {
    setForm((f) => {
      const stops = [...f.Stops];
      stops[index] = { ...stops[index], [field]: value };
      return { ...f, Stops: stops };
    });
  }, []);

  const handleAddStop = useCallback(() => {
    setForm((f) => ({
      ...f,
      Stops: [...f.Stops, { order: f.Stops.length + 1, name: "", lat: "", lng: "", cumulativeKm: "0.00" }],
    }));
  }, []);

  const handleDeleteStop = useCallback((index) => {
    setForm((f) => {
      const stops = f.Stops.filter((_, i) => i !== index).map((s, i) => ({ ...s, order: i + 1 }));
      return { ...f, Stops: stops };
    });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        route_name:    form.route_name,
        Description:   form.Description,
        totalDistance: form.totalDistance,
        base_coverage: form.base_coverage,
        Stops:         form.Stops,
        updatedAt:     serverTimestamp(),
        createdAt:     route?.rawCreatedAt ?? serverTimestamp(),
      };
      await onSave(payload);
      onClose();
    } catch (err) {
      console.error("Save error:", err);
      alert("Failed to save route.");
    } finally {
      setSaving(false);
    }
  };

  const TABS = [
    { id: "overview", label: "📋 Overview" },
    { id: "fares",    label: "💰 Fares"    },
    { id: "stops",    label: "📍 Stops"    },
  ];

  return (
    <div className="modal-overlay" onClick={handleBackdrop}>
      <div className="modal-content modal-split modal-email">
        <button className="modal-close" onClick={onClose} aria-label="Close">&times;</button>

        <div className="modal-left">
          <img src={logo} alt="Jeeplink Logo" />
          <h3>JEEPLINK</h3>
          <div className="modal-tab-switcher">
            {TABS.map((t) => (
              <button key={t.id} className={`tab-btn ${tab === t.id ? "active" : ""}`} onClick={() => setTab(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="modal-right">

          {/* ── OVERVIEW ── */}
          {tab === "overview" && (
            <>
              <h2>{isView ? "Route Details" : "Edit Route"}</h2>
              <div className="review-details">
                <div className="detail-row">
                  <label>Route ID</label>
                  <p>{route.id}</p>
                </div>
                <div className="detail-row">
                  <label>Route Name</label>
                  {isView ? <p>{route.route_name}</p>
                    : <input type="text" value={form.route_name} onChange={set("route_name")} placeholder="e.g. Route 01K" />}
                </div>
                <div className="detail-row">
                  <label>Description</label>
                  {isView ? <p>{route.Description}</p>
                    : <input type="text" value={form.Description} onChange={set("Description")} placeholder="e.g. SWU PHINMA — Colon — Parkmall" />}
                </div>
                <div className="detail-row">
                  <label>Total Distance (km)</label>
                  {isView ? <p>{route.totalDistance} km</p>
                    : <input type="number" value={form.totalDistance} onChange={set("totalDistance")} placeholder="e.g. 7.92" />}
                </div>
                <div className="detail-row">
                  <label>Base Coverage (km)</label>
                  {isView ? <p>{route.base_coverage} km</p>
                    : <input type="number" value={form.base_coverage} onChange={set("base_coverage")} placeholder="e.g. 4" />}
                </div>
                {isView && (
                  <>
                    <div className="detail-row">
                      <label>Created At</label>
                      <p>{formatDateTime(route.rawCreatedAt)}</p>
                    </div>
                    <div className="detail-row">
                      <label>Last Updated</label>
                      <p>{formatDateTime(route.rawUpdatedAt)}</p>
                    </div>
                  </>
                )}
              </div>
              <button className="submit-btn" onClick={() => setTab("fares")}>
                {isView ? "💰 View Fares" : "Next: Fares →"}
              </button>
            </>
          )}

          {/* ── FARES ── */}
          {tab === "fares" && (
            <>
              <h2>Fare Structure</h2>
              <p className="muted-hint" style={{ marginBottom: 16 }}>
                Fares are government-regulated and fixed across all routes.
              </p>
              <div className="review-details">
                <div className="detail-row full-width">
                  <label className="section-label">🚌 Modern Jeepney</label>
                </div>
                <div className="detail-row">
                  <label>Base Price (₱)</label>
                  <p>₱{FIXED_FARES.modern.base_price}</p>
                </div>
                <div className="detail-row">
                  <label>Discounted Price (₱)</label>
                  <p>₱{FIXED_FARES.modern.discount_price}</p>
                </div>
                <div className="detail-row">
                  <label>Additional / km (₱)</label>
                  <p>₱{FIXED_FARES.modern.additional_priceperkm}/km</p>
                </div>
                <div className="detail-row">
                  <label>Discounted Add-on / km (₱)</label>
                  <p>₱{FIXED_FARES.modern.additional_discountprice}/km</p>
                </div>
                <div className="detail-row full-width" style={{ marginTop: 12 }}>
                  <label className="section-label">🚐 Traditional Jeepney</label>
                </div>
                <div className="detail-row">
                  <label>Base Price (₱)</label>
                  <p>₱{FIXED_FARES.traditional.base_price}</p>
                </div>
                <div className="detail-row">
                  <label>Discounted Price (₱)</label>
                  <p>₱{FIXED_FARES.traditional.discount_price}</p>
                </div>
                <div className="detail-row">
                  <label>Additional / km (₱)</label>
                  <p>₱{FIXED_FARES.traditional.additional_priceperkm}/km</p>
                </div>
                <div className="detail-row">
                  <label>Discounted Add-on / km (₱)</label>
                  <p>₱{FIXED_FARES.traditional.additional_discountedprice}/km</p>
                </div>
              </div>
              <button className="submit-btn" onClick={() => setTab("stops")}>
                {isView ? "📍 View Stops" : "Next: Stops →"}
              </button>
            </>
          )}

          {/* ── STOPS ── */}
          {tab === "stops" && (
            <>
              <h2>Route Stops</h2>
              {isView && (
                <div className="review-details">
                  {!route.Stops || route.Stops.length === 0 ? (
                    <p className="muted-hint">No stops recorded.</p>
                  ) : (
                    <>
                      <p className="muted-hint" style={{ marginBottom: 8 }}>
                        {route.Stops.length} stop{route.Stops.length !== 1 ? "s" : ""}
                      </p>
                      <div className="stops-list">
                        {route.Stops.map((stop, i) => (
                          <div key={i} className="stop-item">
                            <div className="stop-order">{stop.order}</div>
                            <div className="stop-info">
                              <strong>{stop.name}</strong>
                              <span>{stop.cumulativeKm} km</span>
                              <span className="stop-coords">{stop.lat}, {stop.lng}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
              {!isView && (
                <div className="stops-edit-container">
                  <div className="stops-edit-list">
                    {form.Stops.length === 0 && (
                      <p className="muted-hint">No stops yet. Click "+ Add Stop" to begin.</p>
                    )}
                    {form.Stops.map((stop, i) => (
                      <StopRow key={i} stop={stop} index={i} onChange={handleStopChange} onDelete={handleDeleteStop} />
                    ))}
                  </div>
                  <button className="btn-add-stop" onClick={handleAddStop}>+ Add Stop</button>
                  <button className="submit-btn" onClick={handleSave} disabled={saving} style={{ marginTop: "12px" }}>
                    {saving ? "Saving..." : "✓ Save Changes"}
                  </button>
                </div>
              )}
            </>
          )}

        </div>
      </div>
    </div>
  );
});

// ── RouteRow ──────────────────────────────────────────────────────────────────

const RouteRow = memo(function RouteRow({ route, onView, onEdit, onDelete }) {
  return (
    <tr>
      <td>{route.route_name}</td>
      <td className="comment-cell"><div className="comment-preview">{route.Description || "—"}</div></td>
      <td>{route.totalDistance ? `${route.totalDistance} km` : "—"}</td>
      <td>{(route.Stops || []).length}</td>
      <td>
        <div>Base: <strong>₱{FIXED_FARES.modern.base_price}</strong></div>
        <div className="fare-sub">Disc: ₱{FIXED_FARES.modern.discount_price}</div>
      </td>
      <td>
        <div>Base: <strong>₱{FIXED_FARES.traditional.base_price}</strong></div>
        <div className="fare-sub">Disc: ₱{FIXED_FARES.traditional.discount_price}</div>
      </td>
      <td>
        <button className="btn-view"   onClick={() => onView(route)}>View</button>
        <button className="btn-edit"   onClick={() => onEdit(route)}>Edit</button>
        <button className="btn-delete" onClick={() => onDelete(route.id)}>Delete</button>
      </td>
    </tr>
  );
});

// ── Main Component ────────────────────────────────────────────────────────────

export default function RoutesContent() {
  const [routes,     setRoutes]     = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [search,     setSearch]     = useState("");
  const [modalState, setModalState] = useState(null);

  useEffect(() => {
    setLoading(true);
    const unsubscribe = onSnapshot(
      collection(db, "routes"),
      (snapshot) => {
        const list = snapshot.docs.map((docSnap) => {
          const data  = docSnap.data();
          const stops = normalizeStops(data);
          const rawDate = data.createdAt?.toDate?.()?.getTime() || null;
          return {
            id:            docSnap.id,
            route_name:    data.route_name    || "—",
            Description:   data.Description   || "—",
            totalDistance: data.totalDistance || "—",
            base_coverage: data.base_coverage || "—",
            Stops:         stops,
            rawDate,
            rawCreatedAt:  data.createdAt || null,
            rawUpdatedAt:  data.updatedAt || null,
          };
        });
        list.sort((a, b) => (b.rawDate || 0) - (a.rawDate || 0));
        setRoutes(list);
        setLoading(false);
      },
      (error) => { console.error("Firestore routes error:", error); setLoading(false); }
    );
    return () => unsubscribe();
  }, []);

  const filtered = routes.filter((r) => {
    const q = search.toLowerCase();
    return (
      (r.route_name    || "").toLowerCase().includes(q) ||
      (r.Description   || "").toLowerCase().includes(q) ||
      (r.totalDistance || "").toLowerCase().includes(q)
    );
  });

  const handleDelete = useCallback(async (id) => {
    if (!window.confirm("Delete this route? This cannot be undone.")) return;
    try { await deleteDoc(doc(db, "routes", id)); }
    catch (err) { console.error(err); alert("Failed to delete route."); }
  }, []);

  const handleSave = useCallback(async (payload) => {
    await updateDoc(doc(db, "routes", modalState.route.id), payload);
  }, [modalState]);

  const openView   = useCallback((r) => setModalState({ mode: "view", route: r }), []);
  const openEdit   = useCallback((r) => setModalState({ mode: "edit", route: r }), []);
  const closeModal = useCallback(()  => setModalState(null),                        []);

  const totalStops  = routes.reduce((acc, r) => acc + (r.Stops || []).length, 0);
  const avgDistance = routes.length
    ? (routes.reduce((acc, r) => acc + parseFloat(r.totalDistance || 0), 0) / routes.length).toFixed(2)
    : "—";

  return (
    <main className="main-content">
      <header className="topbar">
        <h1>Route Management</h1>
        <div className="search-container">
          <input type="text" placeholder="Search routes..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </header>

      <section className="reviews-stats-section">
        {[
          { icon: "🗺️", value: routes.length,  label: "Total Routes"  },
          { icon: "📍", value: totalStops,      label: "Total Stops"   },
          { icon: "📏", value: avgDistance === "—" ? "—" : `${avgDistance} km`, label: "Avg Distance" },
          { icon: "🚌", value: routes.length > 0 ? routes[0].route_name : "—", label: "Latest Route"  },
        ].map(({ icon, value, label }) => (
          <div className="reviews-stat-card" key={label}>
            <div className="reviews-stat-icon">{icon}</div>
            <div className="reviews-stat-info"><h3>{value}</h3><p>{label}</p></div>
          </div>
        ))}
      </section>

      <section className="table-section">
        <table>
          <thead>
            <tr>
              <th>Route Name</th><th>Description</th><th>Distance</th>
              <th>Stops</th><th>Modern Fare</th><th>Traditional Fare</th><th>Operation</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7}><div className="empty-state">Loading routes...</div></td></tr>
            ) : filtered.length > 0 ? (
              filtered.map((route) => (
                <RouteRow key={route.id} route={route} onView={openView} onEdit={openEdit} onDelete={handleDelete} />
              ))
            ) : (
              <tr><td colSpan={7}><div className="empty-state">
                {search ? `No routes matching "${search}"` : "No routes yet."}
              </div></td></tr>
            )}
          </tbody>
        </table>
      </section>

      {modalState && (
        <RouteModal
          route={modalState.route}
          mode={modalState.mode}
          onClose={closeModal}
          onSave={handleSave}
        />
      )}
    </main>
  );
}
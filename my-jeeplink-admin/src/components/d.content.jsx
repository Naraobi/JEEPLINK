import { useState, useEffect, useRef, useCallback, useMemo, memo } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import "./d.content.css";

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(d) {
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatTime(d) {
  return d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function timeAgo(timestamp) {
  if (!timestamp) return "";
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const diff = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diff < 60) return `${diff} second${diff !== 1 ? "s" : ""} ago`;
  if (diff < 3600) { const m = Math.floor(diff / 60); return `${m} minute${m !== 1 ? "s" : ""} ago`; }
  if (diff < 86400) { const h = Math.floor(diff / 3600); return `${h} hour${h !== 1 ? "s" : ""} ago`; }
  const d2 = Math.floor(diff / 86400); return `${d2} day${d2 !== 1 ? "s" : ""} ago`;
}

function useFontsReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!document.fonts) { setReady(true); return; }
    document.fonts.ready.then(() => setReady(true)).catch(() => setReady(true));
  }, []);
  return ready;
}

function useAnimatedCount(target, duration = 1200) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let cancelled = false;
    let start = 0;
    const step = target / (duration / 16);
    const timer = setInterval(() => {
      start = Math.min(start + step, target);
      if (!cancelled) setValue(Math.floor(start));
      if (start >= target) clearInterval(timer);
    }, 16);
    return () => { cancelled = true; clearInterval(timer); };
  }, [target, duration]);
  return value;
}

// ── Build activity chart data ─────────────────────────────────────────────────

function buildChartData(users, routes, period) {
  const now = new Date();

  if (period === "week") {
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const labels = [];
    const values = Array(7).fill(0);
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      labels.push(days[d.getDay()]);
    }
    [...users, ...routes].forEach((item) => {
      const ts = item.createdAt;
      if (!ts) return;
      const d = ts.toDate ? ts.toDate() : new Date(ts);
      const daysAgo = Math.floor((now - d) / 86400000);
      if (daysAgo >= 0 && daysAgo < 7) values[6 - daysAgo] += 1;
    });
    return { labels, values };
  }

  if (period === "month") {
    const labels = ["Wk 1", "Wk 2", "Wk 3", "Wk 4"];
    const values = Array(4).fill(0);
    [...users, ...routes].forEach((item) => {
      const ts = item.createdAt;
      if (!ts) return;
      const d = ts.toDate ? ts.toDate() : new Date(ts);
      const daysAgo = Math.floor((now - d) / 86400000);
      if (daysAgo < 7)        values[3] += 1;
      else if (daysAgo < 14)  values[2] += 1;
      else if (daysAgo < 21)  values[1] += 1;
      else if (daysAgo < 28)  values[0] += 1;
    });
    return { labels, values };
  }

  const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const labels = [];
  const values = Array(12).fill(0);
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    labels.push(monthNames[d.getMonth()]);
  }
  [...users, ...routes].forEach((item) => {
    const ts = item.createdAt;
    if (!ts) return;
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    const monthsAgo =
      (now.getFullYear() - d.getFullYear()) * 12 +
      (now.getMonth() - d.getMonth());
    if (monthsAgo >= 0 && monthsAgo < 12) values[11 - monthsAgo] += 1;
  });
  return { labels, values };
}

// ── PieChart ──────────────────────────────────────────────────────────────────

const PieChart = memo(function PieChart({ activeUsers, inactiveUsers, newRegistrations }) {
  const PIE_DATA = [
    { label: "Active Users",      value: activeUsers,      color: "#FCCE1A" },
    { label: "Inactive Users",    value: inactiveUsers,    color: "#D62C01" },
    { label: "New Registrations", value: newRegistrations, color: "#0B45D0" },
  ];

  const total = PIE_DATA.reduce((s, d) => s + d.value, 0);
  const R = 90, cx = 100, cy = 100;
  let cumAngle = 0;

  const slices = PIE_DATA.map((d) => {
    const angle = total === 0 ? 0 : (d.value / total) * 2 * Math.PI;
    const x1 = cx + R * Math.cos(cumAngle);
    const y1 = cy + R * Math.sin(cumAngle);
    cumAngle += angle;
    const x2 = cx + R * Math.cos(cumAngle);
    const y2 = cy + R * Math.sin(cumAngle);
    const large = angle > Math.PI ? 1 : 0;
    return {
      ...d,
      d: `M ${cx} ${cy} L ${x1} ${y1} A ${R} ${R} 0 ${large} 1 ${x2} ${y2} Z`,
    };
  });

  // Fallback: if all zero, show a grey placeholder ring
  const isEmpty = total === 0;

  return (
    <>
      <div className="pie-chart-container">
        <div className="pie-chart">
          <svg className="svg-pie" width="200" height="200" viewBox="0 0 200 200">
            {isEmpty ? (
              <circle cx={cx} cy={cy} r={R} fill="#e8ecf1" />
            ) : (
              slices.map((s, i) => (
                <path key={i} className="pie-slice" d={s.d} fill={s.color} />
              ))
            )}
          </svg>
          <div className="pie-center">
            <div className="pie-dot" />
          </div>
        </div>
      </div>
      <div className="pie-legend">
        {PIE_DATA.map((d, i) => (
          <div className="legend-item" key={i}>
            <div className="legend-color" style={{ background: d.color }} />
            <span className="legend-label">{d.label}</span>
            <span className="legend-value">{d.value.toLocaleString()}</span>
          </div>
        ))}
      </div>
    </>
  );
});

// ── LineChart ─────────────────────────────────────────────────────────────────

function LineChart({ labels, values, fontsReady }) {
  const canvasRef = useRef(null);

  const draw = useCallback(
    (canvas) => {
      const W = canvas.offsetWidth;
      const H = canvas.offsetHeight;
      if (W === 0 || H === 0) return;

      const ctx = canvas.getContext("2d");
      canvas.width = W;
      canvas.height = H;

      const pad = { top: 20, right: 20, bottom: 40, left: 50 };
      const chartW = W - pad.left - pad.right;
      const chartH = H - pad.top - pad.bottom;
      const maxV = Math.max(...values, 1) * 1.15;

      ctx.clearRect(0, 0, W, H);

      ctx.strokeStyle = "#e8ecf1";
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const y = pad.top + (chartH / 4) * i;
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(pad.left + chartW, y);
        ctx.stroke();
        ctx.fillStyle = "#999";
        ctx.font = "11px 'DM Sans', Arial, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(Math.round(maxV - (maxV / 4) * i), pad.left - 8, y + 4);
      }

      const pts = values.map((v, i) => ({
        x: pad.left + (chartW / Math.max(labels.length - 1, 1)) * i,
        y: pad.top + chartH - (v / maxV) * chartH,
      }));

      const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + chartH);
      grad.addColorStop(0, "rgba(0,56,168,0.18)");
      grad.addColorStop(1, "rgba(0,56,168,0)");
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pad.top + chartH);
      pts.forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.lineTo(pts[pts.length - 1].x, pad.top + chartH);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      pts.forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.strokeStyle = "#0038A8";
      ctx.lineWidth = 3;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.stroke();

      pts.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = "#0038A8";
        ctx.fill();
        ctx.strokeStyle = "white";
        ctx.lineWidth = 2;
        ctx.stroke();
      });

      ctx.fillStyle = "#666";
      ctx.font = "12px 'DM Sans', Arial, sans-serif";
      ctx.textAlign = "center";
      labels.forEach((l, i) => ctx.fillText(l, pts[i].x, H - 10));
    },
    [labels, values]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    draw(canvas);
    const ro = new ResizeObserver(() => draw(canvas));
    ro.observe(canvas.parentElement);
    return () => ro.disconnect();
  }, [draw, fontsReady]);

  return (
    <canvas ref={canvasRef} id="lineChart" style={{ width: "100%", height: "100%" }} />
  );
}

// ── LiveClock ─────────────────────────────────────────────────────────────────

const LiveClock = memo(function LiveClock() {
  const dateRef = useRef(null);
  const timeRef = useRef(null);

  useEffect(() => {
    function tick() {
      const now = new Date();
      if (dateRef.current) dateRef.current.textContent = formatDate(now);
      if (timeRef.current) timeRef.current.textContent = formatTime(now);
    }
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="date-time">
      <div className="date" ref={dateRef} />
      <div className="time" ref={timeRef} />
    </div>
  );
});

// ── StatCard ──────────────────────────────────────────────────────────────────

const StatCard = memo(function StatCard({ cls, icon, label, target, change, positive }) {
  const value = useAnimatedCount(target);
  return (
    <div className={`stat-card ${cls}`}>
      <div className="stat-icon">{icon}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value.toLocaleString()}</div>
      <div className={`stat-change ${positive ? "positive" : "negative"}`}>{change}</div>
    </div>
  );
});

// ── Activity classifier ───────────────────────────────────────────────────────

function classifyActivity(item) {
  switch (item._collection) {
    case "users":
      return { icon: "👤", type: "user",  text: `User ${item.name || item.email || "unknown"} registered` };
    case "routes":
      return { icon: "🚍", type: "route", text: `Route ${item.route_name || "unnamed"} added` };
    case "reviews":
      return { icon: "💬", type: "route", text: `New review by ${item.userName || item.userId || "a user"}` };
    default:
      return { icon: "📌", type: "user",  text: "New activity" };
  }
}

// ── Dashboard ─────────────────────────────────────────────────────────────────

export default function Dashboard() {
  const [period,           setPeriod]           = useState("week");
  const [totalUsers,       setTotalUsers]       = useState(0);
  const [activeToday,      setActiveToday]      = useState(0);
  const [totalReviews,     setTotalReviews]     = useState(0);
  const [totalRoutes,      setTotalRoutes]      = useState(0);

  // Pie chart state — derived from real user docs
  const [activeUsers,      setActiveUsers]      = useState(0);
  const [inactiveUsers,    setInactiveUsers]    = useState(0);
  const [newRegistrations, setNewRegistrations] = useState(0);

  const [userDocs,         setUserDocs]         = useState([]);
  const [routeDocs,        setRouteDocs]        = useState([]);
  const [recentItems,      setRecentItems]      = useState([]);

  const fontsReady = useFontsReady();

  // ── Firestore: users ───────────────────────────────────────────────────────
  useEffect(() => {
    const unsubUsers = onSnapshot(collection(db, "users"), (snap) => {
      const now = new Date();
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const docs = snap.docs.map((d) => ({ ...d.data(), _collection: "users", _id: d.id }));

      setTotalUsers(snap.size);

      const active = docs.filter((d) => (d.status || "").toLowerCase() === "active").length;
      const inactive = docs.filter((d) => (d.status || "").toLowerCase() === "inactive").length;
      const newRegs = docs.filter((d) => {
        const ts = d.createdAt;
        if (!ts) return false;
        const date = ts.toDate ? ts.toDate() : new Date(ts);
        return date >= sevenDaysAgo;
      }).length;

      setActiveToday(active);
      setActiveUsers(active);
      setInactiveUsers(inactive);
      setNewRegistrations(newRegs);
      setUserDocs(docs);
    });
    return () => unsubUsers();
  }, []);

  // ── Firestore: routes ──────────────────────────────────────────────────────
  useEffect(() => {
    const unsubRoutes = onSnapshot(collection(db, "routes"), (snap) => {
      setTotalRoutes(snap.size);
      setRouteDocs(snap.docs.map((d) => ({ ...d.data(), _collection: "routes", _id: d.id })));
    });
    return () => unsubRoutes();
  }, []);

  // ── Firestore: reviews ─────────────────────────────────────────────────────
  useEffect(() => {
    const unsubReviews = onSnapshot(collection(db, "reviews"), (snap) => {
      setTotalReviews(snap.size);
    });
    return () => unsubReviews();
  }, []);

  // ── Recent activity feed ───────────────────────────────────────────────────
  useEffect(() => {
    const all = [
      ...userDocs.map((d) => ({ ...d, _sortTs: d.createdAt })),
      ...routeDocs.map((d) => ({ ...d, _sortTs: d.createdAt || d.updatedAt })),
    ]
      .filter((item) => item._sortTs)
      .sort((a, b) => {
        const ta = a._sortTs?.toDate?.() ?? new Date(a._sortTs);
        const tb = b._sortTs?.toDate?.() ?? new Date(b._sortTs);
        return tb - ta;
      })
      .slice(0, 8);
    setRecentItems(all);
  }, [userDocs, routeDocs]);

  // ── Chart data ─────────────────────────────────────────────────────────────
  const { labels, values } = useMemo(
    () => buildChartData(userDocs, routeDocs, period),
    [userDocs, routeDocs, period]
  );

  const periodButtons = useMemo(
    () =>
      ["week", "month", "year"].map((p) => (
        <button
          key={p}
          className={`filter-btn ${period === p ? "active" : ""}`}
          onClick={() => setPeriod(p)}
        >
          {p.charAt(0).toUpperCase() + p.slice(1)}
        </button>
      )),
    [period]
  );

  return (
    <main className="main-content">
      <header className="topbar">
        <div className="topbar-left">
          <h1>Dashboard</h1>
          <p>Welcome back! Here's what's happening today.</p>
        </div>
        <div className="topbar-right">
          <LiveClock />
        </div>
      </header>

      <section className="stats-grid">
        <StatCard cls="users"      icon="👥" label="Total Users"    target={totalUsers}   change="Live from database" positive={true} />
        <StatCard cls="routes"     icon="🚍" label="Active Routes"  target={totalRoutes}  change="Live from database" positive={true} />
        <StatCard cls="active"     icon="✓"  label="Active Today"   target={activeToday}  change="Live from database" positive={true} />
        <StatCard cls="favourites" icon="💬" label="Total Comments" target={totalReviews} change="Live from database" positive={true} />
      </section>

      <section className="charts-row">
        <div className="chart-card">
          <div className="chart-header">
            <h3>User &amp; Route Activity</h3>
            <div className="chart-filter">{periodButtons}</div>
          </div>
          <div className="chart-container">
            <LineChart labels={labels} values={values} fontsReady={fontsReady} />
          </div>
        </div>
        <div className="chart-card">
          <div className="chart-header"><h3>User Status</h3></div>
          <PieChart
            activeUsers={activeUsers}
            inactiveUsers={inactiveUsers}
            newRegistrations={newRegistrations}
          />
        </div>
      </section>

      <section className="activity-section">
        <h3>Recent Activity</h3>
        {recentItems.length === 0 ? (
          <p style={{ color: "#999", fontSize: 14 }}>No recent activity yet.</p>
        ) : (
          recentItems.map((item, i) => {
            const { icon, type, text } = classifyActivity(item);
            return (
              <div className="activity-item" key={`${item._collection}-${item._id}-${i}`}>
                <div className={`activity-icon ${type}`}>{icon}</div>
                <div className="activity-content">
                  <div className="activity-text">{text}</div>
                  <div className="activity-time">{timeAgo(item._sortTs)}</div>
                </div>
              </div>
            );
          })
        )}
      </section>
    </main>
  );
}
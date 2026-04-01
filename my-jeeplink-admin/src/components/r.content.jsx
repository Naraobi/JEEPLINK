import { useState, useEffect, useMemo, useCallback, memo } from "react";
import { collection, onSnapshot, deleteDoc, doc } from "firebase/firestore";
import { db } from "../firebase";
import "./r.content.css";
import logo from "../assets/logo.png";

// ── Helpers ───────────────────────────────────────────────────────────────────

function Stars({ rating, large = false }) {
  return (
    <div className={large ? "stars-large" : "stars"}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={`star ${n <= rating ? "filled" : ""}`}>★</span>
      ))}
    </div>
  );
}

// ── Format Firestore timestamp → readable date ────────────────────────────────

function formatDate(timestamp) {
  if (!timestamp) return "—";
  // Firestore serverTimestamp returns an object with .toDate()
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day:   "numeric",
    year:  "numeric",
  });
}

// ── View Modal ────────────────────────────────────────────────────────────────

const ViewModal = memo(function ViewModal({ review, onClose }) {
  const handleBackdrop = useCallback((e) => {
    if (e.target === e.currentTarget) onClose();
  }, [onClose]);

  return (
    <div className="modal-overlay" onClick={handleBackdrop}>
      <div className="modal-content modal-split">

        <button className="modal-close" onClick={onClose} aria-label="Close">
          &times;
        </button>

        {/* Left panel */}
        <div className="modal-left">
          <img src={logo} alt="Jeeplink Logo" />
          <h3>JEEPLINK</h3>
        </div>

        {/* Right panel */}
        <div className="modal-right">
          <h2>Review Details</h2>
          <div className="review-details">

            <div className="detail-row">
              <label>Review ID</label>
              <p>{review.reviewId}</p>
            </div>

            <div className="detail-row">
              <label>Username</label>
              <p>{review.username}</p>
            </div>

            <div className="detail-row">
              <label>Rating</label>
              <Stars rating={review.rating} large />
            </div>

            <div className="detail-row">
              <label>Comment</label>
              <div className="comment-full">{review.comment}</div>
            </div>

            <div className="detail-row">
              <label>Date Submitted</label>
              <p>{review.date}</p>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
});

// ── ReviewRow ─────────────────────────────────────────────────────────────────

const ReviewRow = memo(function ReviewRow({ review, onView, onDelete }) {
  return (
    <tr>
      <td>{review.reviewId}</td>
      <td>{review.username}</td>
      <td><Stars rating={review.rating} /></td>
      <td className="comment-cell">
        <div className="comment-preview">{review.comment}</div>
      </td>
      <td>{review.date}</td>
      <td>
        <button className="btn-view"   onClick={() => onView(review)}>View</button>
        <button className="btn-delete" onClick={() => onDelete(review.id)}>Delete</button>
      </td>
    </tr>
  );
});

// ── Derived stats ─────────────────────────────────────────────────────────────

function useReviewStats(reviews) {
  return useMemo(() => {
    if (!reviews.length) return { avg: "—", total: 0, positive: "—", thisWeek: 0 };
    const avg      = (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1);
    const positive = Math.round((reviews.filter((r) => r.rating >= 4).length / reviews.length) * 100);

    // "this week" — reviews submitted in the last 7 days
    const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const thisWeek   = reviews.filter((r) => r.rawDate && r.rawDate >= oneWeekAgo).length;

    return { avg, total: reviews.length, positive: `${positive}%`, thisWeek };
  }, [reviews]);
}

// ── Filter options ────────────────────────────────────────────────────────────

const FILTER_OPTIONS = [
  { label: "All Reviews",     value: "all" },
  { label: "5 Stars",         value: "5"   },
  { label: "4 Stars",         value: "4"   },
  { label: "3 Stars",         value: "3"   },
  { label: "2 Stars & Below", value: "2"   },
];

// ── Reviews page (default export) ────────────────────────────────────────────

export default function Reviews() {
  const [reviews,       setReviews]       = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [search,        setSearch]        = useState("");
  const [activeFilter,  setActiveFilter]  = useState("all");
  const [viewingReview, setViewingReview] = useState(null);

  // ── Real-time Firestore listener ──────────────────────────────────────────
  useEffect(() => {
    setLoading(true);
    const unsubscribe = onSnapshot(
      collection(db, "reviews"),
      (snapshot) => {
        const list = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const rawDate = data.date?.toDate?.()?.getTime() || null;
          return {
            id:       docSnap.id,          // Firestore document ID (for delete)
            reviewId: data.reviewId || "—", // readable "REV2026001"
            username: data.username || "—",
            rating:   data.rating   || 0,
            comment:  data.comment  || "—",
            date:     formatDate(data.date), // formatted for display
            rawDate,                         // ms timestamp for "this week" calc
          };
        });

        // Sort newest first
        list.sort((a, b) => (b.rawDate || 0) - (a.rawDate || 0));

        setReviews(list);
        setLoading(false);
      },
      (error) => {
        console.error("Firestore reviews error:", error);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const stats = useReviewStats(reviews);

  // ── Filtered list ─────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    return reviews.filter((r) => {
      // Star filter
      if (activeFilter !== "all") {
        const threshold = parseInt(activeFilter, 10);
        if (activeFilter === "2" ? r.rating > 2 : r.rating !== threshold) return false;
      }
      // Search filter
      if (search) {
        const q = search.toLowerCase();
        return (
          (r.reviewId  || "").toLowerCase().includes(q) ||
          (r.username  || "").toLowerCase().includes(q) ||
          (r.comment   || "").toLowerCase().includes(q) ||
          (r.date      || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [reviews, activeFilter, search]);

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleDelete = useCallback(async (id) => {
    if (!window.confirm("Delete this review?")) return;
    try {
      await deleteDoc(doc(db, "reviews", id));
    } catch (error) {
      console.error("Error deleting review:", error);
      alert("Failed to delete review.");
    }
  }, []);

  const handleView  = useCallback((review) => setViewingReview(review), []);
  const closeModal  = useCallback(() => setViewingReview(null), []);

  return (
    <main className="main-content">

      {/* TOP BAR */}
      <header className="topbar">
        <h1>User Reviews</h1>
        <div className="search-container">
          <input
            type="text"
            placeholder="Search reviews..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </header>

      {/* STATS */}
      <section className="reviews-stats-section">
        {[
          { icon: "⭐", value: stats.avg,      label: "Average Rating"   },
          { icon: "📝", value: stats.total,    label: "Total Reviews"    },
          { icon: "✅", value: stats.positive, label: "Positive Reviews" },
          { icon: "💬", value: stats.thisWeek, label: "This Week"        },
        ].map(({ icon, value, label }) => (
          <div className="reviews-stat-card" key={label}>
            <div className="reviews-stat-icon">{icon}</div>
            <div className="reviews-stat-info">
              <h3>{value}</h3>
              <p>{label}</p>
            </div>
          </div>
        ))}
      </section>

      {/* TABLE SECTION */}
      <section className="table-section">

        {/* Filter buttons */}
        <div className="filter-section">
          {FILTER_OPTIONS.map(({ label, value }) => (
            <button
              key={value}
              className={`filter-btn ${activeFilter === value ? "active" : ""}`}
              onClick={() => setActiveFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Table */}
        <table>
          <thead>
            <tr>
              <th>Review ID</th>
              <th>Username</th>
              <th>Rating</th>
              <th>Comment</th>
              <th>Date</th>
              <th>Operation</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6}>
                  <div className="empty-state">Loading reviews...</div>
                </td>
              </tr>
            ) : filtered.length > 0 ? (
              filtered.map((review) => (
                <ReviewRow
                  key={review.id}
                  review={review}
                  onView={handleView}
                  onDelete={handleDelete}
                />
              ))
            ) : (
              <tr>
                <td colSpan={6}>
                  <div className="empty-state">
                    {search
                      ? `No reviews matching "${search}"`
                      : "No reviews yet."}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>

      </section>

      {/* View Modal */}
      {viewingReview && (
        <ViewModal review={viewingReview} onClose={closeModal} />
      )}

    </main>
  );
}
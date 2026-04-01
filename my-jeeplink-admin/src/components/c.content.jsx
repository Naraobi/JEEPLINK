import { useState, useCallback, memo, useEffect } from "react";
import { collection, onSnapshot, deleteDoc, doc } from "firebase/firestore";
import { db } from "../firebase";
import logo from "../assets/logo.png";
import "./c.content.css";

// ── View Modal ────────────────────────────────────────────────────────────────

const ViewModal = memo(function ViewModal({ message, onClose }) {
  const handleBackdrop = useCallback((e) => {
    if (e.target === e.currentTarget) onClose();
  }, [onClose]);

  const defaultSubject = `Re: Your message to Jeeplink (${message.messageId})`;
  const defaultBody = `Dear ${message.name},\n\nThank you for reaching out to us at Jeeplink. We have received your message and appreciate you taking the time to contact us.\n\nRegarding your inquiry:\n"${message.message}"\n\nWe will get back to you as soon as possible.\n\nBest regards,\nJeeplink Support Team`;

  const [tab,     setTab]     = useState("details"); // "details" | "reply"
  const [subject, setSubject] = useState(defaultSubject);
  const [body,    setBody]    = useState(defaultBody);
  const [sending, setSending] = useState(false);
  const [sent,    setSent]    = useState(false);

  const handleSend = useCallback(() => {
    // Opens the user's default mail client with pre-filled fields
    const mailto = `mailto:${message.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailto;
    setSending(true);
    setTimeout(() => { setSending(false); setSent(true); }, 1000);
  }, [message.email, subject, body]);

  return (
    <div className="modal-overlay" onClick={handleBackdrop}>
      <div className="modal-content modal-split modal-email">
        <button className="modal-close" onClick={onClose} aria-label="Close">&times;</button>

        {/* Left panel */}
        <div className="modal-left">
          <img src={logo} alt="Jeeplink Logo" />
          <h3>JEEPLINK</h3>
          <div className="modal-tab-switcher">
            <button
              className={`tab-btn ${tab === "details" ? "active" : ""}`}
              onClick={() => setTab("details")}
            >
              📋 Details
            </button>
            <button
              className={`tab-btn ${tab === "reply" ? "active" : ""}`}
              onClick={() => setTab("reply")}
            >
              ✉️ Reply
            </button>
          </div>
        </div>

        {/* Right panel */}
        <div className="modal-right">

          {/* ── DETAILS TAB ── */}
          {tab === "details" && (
            <>
              <h2>Message Details</h2>
              <div className="review-details">
                <div className="detail-row">
                  <label>Message ID</label>
                  <p>{message.messageId}</p>
                </div>
                <div className="detail-row">
                  <label>Name</label>
                  <p>{message.name}</p>
                </div>
                <div className="detail-row">
                  <label>Email</label>
                  <p>{message.email}</p>
                </div>
                <div className="detail-row">
                  <label>Message</label>
                  <div className="comment-full">{message.message}</div>
                </div>
                <div className="detail-row">
                  <label>Date Sent</label>
                  <p>{message.date}</p>
                </div>
              </div>
              <button className="submit-btn" onClick={() => setTab("reply")}>
                ✉️ Reply to this message
              </button>
            </>
          )}

          {/* ── REPLY TAB ── */}
          {tab === "reply" && (
            <>
              <h2>Reply via Email</h2>
              <div className="email-composer">

                <div className="email-field">
                  <label>To</label>
                  <input type="text" value={message.email} disabled className="email-to" />
                </div>

                <div className="email-field">
                  <label>Subject</label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                  />
                </div>

                <div className="email-field">
                  <label>Message</label>
                  <textarea
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    rows={10}
                  />
                </div>

                <button
                  className={`submit-btn ${sent ? "btn-sent" : ""}`}
                  onClick={handleSend}
                  disabled={sending || sent}
                >
                  {sent ? "✓ Email Client Opened!" : sending ? "Opening..." : "📤 Send Reply"}
                </button>

                <p className="email-note">
                  This will open your default email client with the message pre-filled.
                </p>
              </div>
            </>
          )}

        </div>
      </div>
    </div>
  );
});
// ── MessageRow ────────────────────────────────────────────────────────────────

const MessageRow = memo(function MessageRow({ message, onView, onDelete }) {
  return (
    <tr>
      <td>{message.messageId}</td>
      <td>{message.name}</td>
      <td>{message.email}</td>
      <td className="comment-cell">
        <div className="comment-preview">{message.message}</div>
      </td>
      <td>{message.date}</td>
      <td>
        <button className="btn-view"   onClick={() => onView(message)}>View</button>
        <button className="btn-delete" onClick={() => onDelete(message.id)}>Delete</button>
      </td>
    </tr>
  );
});

// ── Format timestamp ──────────────────────────────────────────────────────────

function formatDate(timestamp) {
  if (!timestamp) return "—";
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric",
  });
}

// ── Contact page (default export) ────────────────────────────────────────────

export default function Contact() {
  const [messages,      setMessages]      = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [search,        setSearch]        = useState("");
  const [viewingMsg,    setViewingMsg]    = useState(null);

  // ── Real-time Firestore listener ──────────────────────────────────────────
  useEffect(() => {
    setLoading(true);
    const unsubscribe = onSnapshot(
      collection(db, "messages"),
      (snapshot) => {
        const list = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const rawDate = data.date?.toDate?.()?.getTime() || null;
          return {
            id:        docSnap.id,
            messageId: data.messageId || "—",
            name:      data.name      || "—",
            email:     data.email     || "—",
            message:   data.message   || "—",
            date:      formatDate(data.date),
            rawDate,
          };
        });
        list.sort((a, b) => (b.rawDate || 0) - (a.rawDate || 0));
        setMessages(list);
        setLoading(false);
      },
      (error) => {
        console.error("Firestore messages error:", error);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  // ── Filtered list ─────────────────────────────────────────────────────────
  const filtered = messages.filter((m) => {
    const q = search.toLowerCase();
    return (
      (m.messageId || "").toLowerCase().includes(q) ||
      (m.name      || "").toLowerCase().includes(q) ||
      (m.email     || "").toLowerCase().includes(q) ||
      (m.message   || "").toLowerCase().includes(q) ||
      (m.date      || "").toLowerCase().includes(q)
    );
  });

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleDelete = useCallback(async (id) => {
    if (!window.confirm("Delete this message?")) return;
    try {
      await deleteDoc(doc(db, "messages", id));
    } catch (error) {
      console.error("Error deleting message:", error);
      alert("Failed to delete message.");
    }
  }, []);

  const handleView = useCallback((msg) => setViewingMsg(msg), []);
  const closeModal = useCallback(() => setViewingMsg(null), []);

  return (
    <main className="main-content">

      {/* TOP BAR */}
      <header className="topbar">
        <h1>Contact Messages</h1>
        <div className="search-container">
          <input
            type="text"
            placeholder="Search messages..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </header>

      {/* STATS */}
      <section className="reviews-stats-section">
        {[
          { icon: "📨", value: messages.length,                                          label: "Total Messages"   },
          { icon: "📅", value: messages.filter(m => {
              const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
              return m.rawDate && m.rawDate >= oneWeekAgo;
            }).length,                                                                    label: "This Week"        },
          { icon: "📧", value: new Set(messages.map(m => m.email)).size,                 label: "Unique Senders"   },
          { icon: "🕐", value: messages.length > 0 ? messages[0].date : "—",            label: "Latest Message"   },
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

      {/* TABLE */}
      <section className="table-section">
        <table>
          <thead>
            <tr>
              <th>Message ID</th>
              <th>Name</th>
              <th>Email</th>
              <th>Message</th>
              <th>Date</th>
              <th>Operation</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6}>
                  <div className="empty-state">Loading messages...</div>
                </td>
              </tr>
            ) : filtered.length > 0 ? (
              filtered.map((msg) => (
                <MessageRow
                  key={msg.id}
                  message={msg}
                  onView={handleView}
                  onDelete={handleDelete}
                />
              ))
            ) : (
              <tr>
                <td colSpan={6}>
                  <div className="empty-state">
                    {search ? `No messages matching "${search}"` : "No messages yet."}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      {/* View Modal */}
      {viewingMsg && (
        <ViewModal message={viewingMsg} onClose={closeModal} />
      )}

    </main>
  );
}
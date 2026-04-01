import { useState, useCallback, memo, useEffect } from "react";
import { collection, onSnapshot, addDoc, doc, updateDoc, deleteDoc } from "firebase/firestore";
import { db } from "../firebase";
import logo from "../assets/logo.png";
import "./u.content.css";

// ── Modal — reused for both Add and Edit ──────────────────────────────────────

const UserModal = memo(function UserModal({ mode, initialData, onClose, onSubmit }) {
  const isEdit = mode === "edit";

  const empty = { username: "", email: "", password: "", status: "Active" };
  const [form, setForm] = useState(isEdit ? { ...initialData, password: "" } : empty);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }, []);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    setSubmitting(true);
    await onSubmit(form);
    setSubmitting(false);
  }, [form, onSubmit]);

  const handleBackdropClick = useCallback((e) => {
    if (e.target === e.currentTarget) onClose();
  }, [onClose]);

  return (
    <div className="modal-overlay" onClick={handleBackdropClick}>
      <div className="modal-content modal-split">

        <button className="modal-close" onClick={onClose} aria-label="Close modal">
          &times;
        </button>

        {/* Left decorative panel */}
        <div className="modal-left">
          <img src={logo} alt="Jeeplink Logo" />
          <h3>JEEPLINK</h3>
        </div>

        {/* Right form panel */}
        <div className="modal-right">
          <h2>{isEdit ? "Edit User" : "Add New User"}</h2>
          <form onSubmit={handleSubmit}>

            {isEdit && (
              <>
                <label htmlFor="modal-id">ID Number</label>
                <input
                  id="modal-id"
                  name="idNumber"
                  type="text"
                  value={form.idNumber || ""}
                  disabled
                />
              </>
            )}

            <label htmlFor="modal-username">Username</label>
            <input
              id="modal-username"
              name="username"
              type="text"
              value={form.username}
              onChange={handleChange}
              required
              placeholder="Full name"
            />

            <label htmlFor="modal-email">Email</label>
            <input
              id="modal-email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              required
              placeholder="user@email.com"
            />

            {!isEdit && (
              <>
                <label htmlFor="modal-password">Password</label>
                <input
                  id="modal-password"
                  name="password"
                  type="password"
                  value={form.password}
                  onChange={handleChange}
                  required
                  placeholder="••••••••"
                />
              </>
            )}

            <label htmlFor="modal-status">Status</label>
            <select
              id="modal-status"
              name="status"
              value={form.status}
              onChange={handleChange}
              required
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>

            <button type="submit" className="submit-btn" disabled={submitting}>
              {submitting ? "Saving..." : isEdit ? "Save Changes" : "Save User"}
            </button>
          </form>
        </div>

      </div>
    </div>
  );
});

// ── UserRow ───────────────────────────────────────────────────────────────────

const UserRow = memo(function UserRow({ user, onEdit, onDelete }) {
  return (
    <tr>
      <td>{user.idNumber}</td>
      <td>{user.username}</td>
      <td>{user.email}</td>
      <td>••••••</td>
      <td>
        <span className={`status-badge ${user.status.toLowerCase()}`}>
          {user.status}
        </span>
      </td>
      <td>
        <button className="btn-edit"   onClick={() => onEdit(user)}>Edit</button>
        <button className="btn-delete" onClick={() => onDelete(user.id)}>Delete</button>
      </td>
    </tr>
  );
});

// ── Users page ────────────────────────────────────────────────────────────────

export default function Users() {
  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [search,  setSearch]  = useState("");
  const [modal,   setModal]   = useState(null); // null | { mode: "add"|"edit", data? }

  // ── Real-time Firestore listener ────────────────────────────────────────────
  useEffect(() => {
    setLoading(true);
    const unsubscribe = onSnapshot(
      collection(db, "users"),
      (snapshot) => {
        const list = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id:       d.id,           // Firestore document ID (used for update/delete)
            idNumber: data.idNumber || "—",
            username: data.username || "—",
            email:    data.email    || "—",
            status:   data.status   || "Active",
          };
        });
        setUsers(list);
        setLoading(false);
      },
      (error) => {
        console.error("Firestore listener error:", error);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  // ── Filtered list ───────────────────────────────────────────────────────────
  const filtered = users.filter((u) => {
    const q = search.toLowerCase();
    return (
      (u.idNumber || "").toLowerCase().includes(q) ||
      (u.username || "").toLowerCase().includes(q) ||
      (u.email    || "").toLowerCase().includes(q) ||
      (u.status   || "").toLowerCase().includes(q)
    );
  });

  // ── Modal open/close ────────────────────────────────────────────────────────
  const openAdd    = useCallback(() => setModal({ mode: "add" }), []);
  const openEdit   = useCallback((user) => setModal({ mode: "edit", data: user }), []);
  const closeModal = useCallback(() => setModal(null), []);

  // ── ADD ─────────────────────────────────────────────────────────────────────
  const handleAdd = useCallback(async (form) => {
    try {
      const existingNumbers = users
        .map((u) => {
          const match = u.idNumber?.match(/USER_(\d+)/);
          return match ? parseInt(match[1], 10) : 0;
        })
        .filter((n) => !isNaN(n));

      const nextNumber = existingNumbers.length > 0
        ? Math.max(...existingNumbers) + 1
        : 1;

      const generatedId = `USER_${String(nextNumber).padStart(3, "0")}`;

      await addDoc(collection(db, "users"), {
        idNumber: generatedId,
        username: form.username,
        email:    form.email,
        password: form.password, // ⚠️ In production, hash this before storing
        status:   form.status,
      });

      setModal(null);
    } catch (err) {
      console.error("Error adding user:", err);
      alert("Failed to add user. Check your Firestore permissions.");
    }
  }, [users]);

  // ── EDIT ────────────────────────────────────────────────────────────────────
  // NOTE: We receive `docId` explicitly to avoid stale closure on `modal`
  const handleEdit = useCallback(async (form) => {
    const docId = form.id; // The Firestore document ID passed in from modal.data
    if (!docId) {
      alert("Cannot edit: missing document ID.");
      return;
    }
    try {
      await updateDoc(doc(db, "users", docId), {
        username: form.username,
        email:    form.email,
        status:   form.status,
      });
      setModal(null);
    } catch (err) {
      console.error("Error updating user:", err);
      alert("Failed to update user. Check your Firestore permissions.");
    }
  }, []);

  // ── DELETE ──────────────────────────────────────────────────────────────────
  const handleDelete = useCallback(async (docId) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;
    try {
      await deleteDoc(doc(db, "users", docId));
      // onSnapshot automatically removes the row from the UI
    } catch (err) {
      console.error("Error deleting user:", err);
      alert("Failed to delete user. Check your Firestore permissions.");
    }
  }, []);

  return (
    <main className="main-content">

      {/* TOP BAR */}
      <header className="topbar">
        <h1>Users</h1>
        <div className="search-container">
          <input
            type="text"
            placeholder="Search users..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </header>

      {/* TABLE SECTION */}
      <section className="table-section">

        <button className="add-btn" onClick={openAdd}>
          + Add New User
        </button>

        {/* Add Modal */}
        {modal?.mode === "add" && (
          <UserModal
            mode="add"
            onClose={closeModal}
            onSubmit={handleAdd}
          />
        )}

        {/* Edit Modal */}
        {modal?.mode === "edit" && (
          <UserModal
            mode="edit"
            initialData={modal.data}
            onClose={closeModal}
            onSubmit={handleEdit}
          />
        )}

        {/* Users Table */}
        <table>
          <thead>
            <tr>
              <th>ID Number</th>
              <th>Name</th>
              <th>Email</th>
              <th>Password</th>
              <th>Status</th>
              <th>Operation</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6}>
                  <div className="empty-state"><p>Loading users...</p></div>
                </td>
              </tr>
            ) : filtered.length > 0 ? (
              filtered.map((user) => (
                <UserRow
                  key={user.id}
                  user={user}
                  onEdit={openEdit}
                  onDelete={handleDelete}
                />
              ))
            ) : (
              <tr>
                <td colSpan={6}>
                  <div className="empty-state">
                    <p>{search ? `No users matching "${search}"` : "No users yet. Add one!"}</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>

      </section>
    </main>
  );
}
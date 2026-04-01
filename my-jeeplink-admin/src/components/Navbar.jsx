import { NavLink, useNavigate } from "react-router-dom";
import logo from "../assets/logo.png";
import "./Navbar.css";

const navItems = [
  { label: "Dashboard", path: "/admin/dashboard" },
  { label: "Users",     path: "/admin/users" },
  { label: "Routes",    path: "/admin/routes" },
  { label: "Review",    path: "/admin/review" },
  { label: "Contact",   path: "/admin/contact" },
];

export default function Sidebar() {
  const navigate = useNavigate();

  function handleLogout() {
    // Clear any auth state here (e.g. Firebase signOut, localStorage, etc.)
    // import { getAuth, signOut } from "firebase/auth";
    // signOut(getAuth()).then(() => navigate("/login"));
    navigate("/admin", { replace: true });
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <img src={logo} alt="JEEPLINK Logo" />
        <h3>JEEPLINK</h3>
      </div>

      <nav>
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button className="logout-btn" onClick={handleLogout}>
          <span className="logout-icon">⏻</span>
          Logout
        </button>
      </div>
    </aside>
  );
}
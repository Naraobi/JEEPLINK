import { Navigate } from "react-router-dom";

export default function AdminRoute({ children }) {
  const isLoggedIn = sessionStorage.getItem("isLoggedIn");

  if (!isLoggedIn) {
    return <Navigate to="/admin" replace />;
  }

  return children;
}
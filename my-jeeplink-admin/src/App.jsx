import { Routes, Route, Navigate } from "react-router-dom"  // ← add Navigate
import AdminRoute  from "./components/AdminRoute"
import Login       from "./pages/login"        
import Dashboard   from "./pages/dashboard"
import Users       from "./pages/Users"
import Contact from "./pages/contact"
import Review      from "./pages/Review"
import Routeroutes from "./pages/routes"

function App() {
  return (
    <Routes>
      <Route path="/"                 element={<Navigate to="/admin" replace />} />
      <Route path="/admin"            element={<Login />} />
      <Route path="/admin/dashboard"  element={<AdminRoute><Dashboard /></AdminRoute>} />
      <Route path="/admin/users"      element={<AdminRoute><Users /></AdminRoute>} />
      <Route path="/admin/review"     element={<AdminRoute><Review /></AdminRoute>} />
      <Route path="/admin/contact"    element={<AdminRoute><Contact /></AdminRoute>} />
      <Route path="/admin/routes"     element={<AdminRoute><Routeroutes /></AdminRoute>} />
    </Routes>
  )
}

export default App
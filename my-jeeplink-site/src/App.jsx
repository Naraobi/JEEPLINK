import { Routes, Route } from "react-router-dom"
import Home from "./pages/Home"
import Features from "./pages/Features"
import Faqs from "./pages/Faqs"
import AboutUs from "./pages/AboutUs"
import Login from "./pages/Login"
import Signup from "./pages/signup"
import SignupEmail from "./pages/SignupEmail"
import Contact from "./pages/contact"
import MapPage from "./pages/Map"
import AccountSuccess from "./pages/signupsuccess"
import Terms from "./pages/Terms"
import Privacy from "./pages/Privacy"
import ForgotPassword from "./pages/forgetpassword" 
function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/features" element={<Features />} />
      <Route path="/faqs" element={<Faqs />} />
      <Route path="/about" element={<AboutUs />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/signup/email" element={<SignupEmail />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/map" element={<MapPage />} />
      <Route path="/signup/success" element={<AccountSuccess />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
    </Routes>
  )
}

export default App  
import { Link } from 'react-router-dom'
import logo from '../assets/logo.png'
import map  from '../assets/map.png'
import "./Footer.css"

function Footer() {
  return (
    <footer>
      <div className="footer-1">
        <div className="footer-image">
          <img src={logo} alt="logo" />
          <h3>JeepLink</h3>
        </div>
        <p>Find your Route. Know your Fare. <br /> Travel with Confidence.</p>
        <div className="social-icons">
          <i className="fab fa-facebook-f"></i>
          <i className="fab fa-linkedin-in"></i>
          <i className="fab fa-x-twitter"></i>
          <i className="fab fa-instagram"></i>
        </div>
        <p><b>Follow Us!</b></p>
      </div>

      <div className="footer-2">
        <h3>Quick Links</h3>
         <Link to="/">
           <p>Home</p>
         </Link>
         <Link to="/features">
        <p>Features</p>
        </Link>
         <Link to="/faqs">
        <p>FAQs</p>
        </Link>
         <Link to="/about">
        <p>About Us</p>
        </Link>
      </div>

      <div className="footer-3">
        <h3>Contact us</h3>
        <p><i className="fas fa-location-dot"></i> Southwestern University</p>
        <p><i className="fas fa-envelope"></i> jeeplinkcebu@gmail.com</p>
        <p><i className="fas fa-phone"></i> 0932793490</p>
      </div>

      <div className="footer-4">
        <h3>Get Directions!</h3>
        <Link to="/map">
          <img src={map} alt="map" className="footer-map-link" />
        </Link>
      </div>
    </footer>
  )
}

export default Footer
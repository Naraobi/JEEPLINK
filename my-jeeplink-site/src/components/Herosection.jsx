import coverpage from '../assets/coverpage.png'
import "./Herosection.css"
function HeroSection() {
  return (
    <main>
      <div className="hero-container">
        <div className="hero-content">
          <div className="text-content">
            <h1>Navigating Cebu Just<br /> Got Smarter</h1>
            <p>
              The ultimate guide for Cebuano commutes. <br />
              Find your route, calculate, and travel with confidence.
            </p>
          </div>
          <div className="image-content">
            <img src={coverpage} alt="Colorful Jeepney" />
          </div>
        </div>
      </div>
    </main>
  )
}

export default HeroSection
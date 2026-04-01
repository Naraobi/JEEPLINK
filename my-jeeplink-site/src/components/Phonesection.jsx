import phones     from '../assets/phones.png'
import googlePlay from '../assets/google-play.png'
import frame      from '../assets/blueframe.png'
import "./Phonesection.css"

function PhoneSection() {
  return (
    <div className="phone-section">
      {/* blueframe.png — the blue background image anchored to the bottom */}
      <img src={frame} alt="" className="phone-bg-image" aria-hidden="true" />

      <div className="phone-section-inner">
        {/* Left: heading + Google Play button */}
        <div className="phone-text-col">
          <h2 className="phone-heading">
            Know Your<br />
            Route, <em>Own</em><br />
            Your Commute
          </h2>
          <a href="#" className="google-play-btn">
            <img src={googlePlay} alt="Get it on Google Play" />
          </a>
        </div>

        {/* Right: phones mockup */}
        <div className="phone-container">
          <img src={phones} alt="JeepLink App Preview" className="phones-image" />
        </div>
      </div>
    </div>
  )
}

export default PhoneSection
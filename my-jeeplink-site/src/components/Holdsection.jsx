import coverpage     from '../assets/features.png'
import girlSearching from '../assets/girl-searching.png'
import Phone         from '../assets/phone.png'
import Km            from '../assets/Km.png'

import './Holdsection.css'

const features = [
  {
    number: 1,
    title: "Seamless Route Search",
    desc: "Find the best jeepney route by simply entering your destination or a route code.",
    img: girlSearching,
    alt: "Girl searching for a route",
    reverse: false,
    white: false,
    className: "feature-route-search",   // ← added
  },
  {
    number: 2,
    title: "Fare and Discount Calculation",
    desc: "Get real-time fare estimates based on LTFRB-approved rates and apply discounts for students, seniors, and PWDs.",
    img: Phone,
    alt: "Phone with JeepLink app",
    reverse: true,
    white: true,
    className: "feature-fare-calc",      // ← added
  },
  {
    number: 3,
    title: "Comprehensive Stop Info",
    desc: "View key stops along the route and check the total distance of your journey.",
    img: Km,
    alt: "Distance and stop info",
    reverse: false,
    white: false,
    className: "feature-stop-info",      // ← added
  },
]

function Holdsection() {
  return (
    <>
      {/* ── Hero ── */}
      <main>
        <div className="hero-container">
          <div className="hero-content">
            <div className="text-content">
              <h1>Navigate the Streets of <br /> Cebu with Confidence</h1>
              <p>
                JeepLink offers a suite of powerful features designed to make your jeepney commute in Cebu hassle-free.
                From accurate routes to reliable fare estimates, we've got everything you need to travel smarter.
              </p>
            </div>
            <div className="image-content">
              <img src={coverpage} alt="Colorful Jeepney" />
            </div>
          </div>
        </div>
      </main>

      {/* ── Feature Cards ── */}
      <section className="features-section">
        {features.map((f) => (
          <div
            key={f.number}
            className={[
              "feature-row",
              f.reverse   ? "feature-row--reverse" : "",
              f.white     ? "feature-row--white"   : "",
              f.className ?? "",
            ].filter(Boolean).join(" ")}
          >
            <div className="feature-row__text">
              <div className="feature-row__heading">
                <span className="feature-row__number">{f.number}</span>
                <h2 className="feature-row__title">{f.title}</h2>
              </div>
              <p className="feature-row__desc">{f.desc}</p>
            </div>
            <div className="feature-row__image">
              <img src={f.img} alt={f.alt} />
            </div>
          </div>
        ))}
      </section>
    </>
  )
}

export default Holdsection
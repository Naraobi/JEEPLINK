import "./Features.css"
import feature1 from '../assets/routecard.png'
import feature2 from '../assets/travelcard.png'
import feature3 from '../assets/farecard.png'

const features = [
  {
    id: 1,
    image: feature1,
    title: 'Make sense of jeepney routes',
    desc: 'Find the right jeepney by searching your destination or route code. JeepLink shows routes, stops, distances, and fares—clearly and instantly.',
  },
  {
    id: 2,
    image: feature2,
    title: 'Travel Your Way',
    desc: 'Compare traditional and modern jeepneys, apply student or senior discounts, and save your favorite routes for faster trips.',
  },
  {
    id: 3,
    image: feature3,
    title: 'Reliable Fare Estimate',
    desc: 'Fares are computed using LTFRB-approved rates with real-world rounding, so you know exactly how much to prepare.',
  },
]

function FeaturesSection() {
  return (
    <section className="feat-section">
      <div className="features-grid">
        {features.map((f) => (
          <div className="feature-card" key={f.id}>
            <div className="feature-img-wrap">
              <img src={f.image} alt={f.title} className="feature-img" />
            </div>
            <div className="feature-body">
              <h3 className="feature-title">{f.title}</h3>
              <p className="feature-desc">{f.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

export default FeaturesSection
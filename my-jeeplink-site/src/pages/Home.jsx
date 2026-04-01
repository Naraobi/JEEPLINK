import Navbar from "../components/Navbar"
import SearchSection from "../components/Searchsection"
import HeroSection from "../components/Herosection"
import PhoneSection from "../components/Phonesection"
import ReviewsSection from "../components/ReviewsSection"
import FeaturesSection from "../components/FeaturesSection"
import Footer from "../components/Footer"
import "../style.css"

function Home() {
  return (
    <>
      <Navbar />
      <SearchSection />
      <HeroSection />
      <PhoneSection />
      <ReviewsSection />
      <FeaturesSection />
      <Footer />
    </>
  )
}

export default Home
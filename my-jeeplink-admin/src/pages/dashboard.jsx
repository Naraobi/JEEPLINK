import Navbar from "../components/Navbar"
import DashboardContent from "../components/d.content";

function dashboard() {
    return (
        <div style={{ display: "flex" }}>
        <Navbar />
     <DashboardContent />

    </div>
  )
}

export default dashboard
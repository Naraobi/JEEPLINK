import { useCarousel } from './index'
import { useEffect, useState } from 'react'
import { collection, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase/firebase'
import "./Reviewsection.css"

function StarIcon({ filled = true }) {
  return (
    <svg width="30" height="30" viewBox="0 0 51 48" fill={filled ? "#F5A623" : "#d1d5db"}>
      <path strokeLinejoin="round" strokeWidth="3" stroke={filled ? "#F5A623" : "#d1d5db"}
        d="M25.5 2l6.2 12.6 13.9 2-10 9.8 2.4 13.8-12.5-6.6L13 40.2l2.4-13.8-10-9.8 13.9-2z"
      />
    </svg>
  )
}

// ── First-letter avatar (same idea as Navbar) ─────────────────────────────────
function AvatarInitial({ name }) {
  const initial = name ? name.charAt(0).toUpperCase() : "?"
  return (
    <div className="reviewer-initial">
      {initial}
    </div>
  )
}

function ReviewCard({ review, cardRef }) {
  return (
    <div className="review-card review-card--has-quote" ref={cardRef}>

      {/* Stars — filled based on actual rating */}
      <div className="stars">
        {[1, 2, 3, 4, 5].map((n) => (
          <StarIcon key={n} filled={n <= review.rating} />
        ))}
      </div>

      <p className="review-text">{review.comment}</p>

      <div className="reviewer">
        {/* ── First-letter circle instead of photo ── */}
        <AvatarInitial name={review.username} />
        <div className="reviewer-info">
          <span className="reviewer-name">{review.username}</span>
          <span className="reviewer-role">{review.date}</span>
        </div>
      </div>

    </div>
  )
}

function ReviewsSection() {
  const [reviews, setReviews] = useState([])

  // ── Fetch reviews from Firestore in real time ─────────────────────────────
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "reviews"), (snapshot) => {
      const list = snapshot.docs.map((doc) => {
        const data = doc.data()
        const rawDate = data.date?.toDate?.()
        return {
          id:       doc.id,
          username: data.username || "Anonymous",
          rating:   data.rating   || 0,
          comment:  data.comment  || "",
          date: rawDate
            ? rawDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
            : "",
        }
      })
      // Sort newest first
      list.sort((a, b) => (b.rawDate || 0) - (a.rawDate || 0))
      setReviews(list)
    })
    return () => unsubscribe()
  }, [])

  const {
    trackRef,
    cardsRef,
    autoTimer,
    startAuto,
  } = useCarousel(reviews.length)

  // ── Show placeholder if no reviews yet ───────────────────────────────────
  if (reviews.length === 0) {
    return (
      <section className="reviews-section">
        <h2 className="reviews-title">
          Read Reviews, Ride With<br />Confidence
        </h2>
        <p style={{ textAlign: "center", color: "#888", fontSize: "16px" }}>
          No reviews yet. Be the first to share your experience!
        </p>
      </section>
    )
  }

  return (
    <section className="reviews-section">
      <h2 className="reviews-title">
        Read Reviews, Ride With<br />Confidence
      </h2>

      <div
        className="reviews-viewport"
        onMouseEnter={() => clearInterval(autoTimer.current)}
        onMouseLeave={startAuto}
      >
        <div className="reviews-track" ref={trackRef}>
          {reviews.map((review, i) => (
            <ReviewCard
              key={review.id}
              review={review}
              cardRef={(el) => (cardsRef.current[i] = el)}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

export default ReviewsSection
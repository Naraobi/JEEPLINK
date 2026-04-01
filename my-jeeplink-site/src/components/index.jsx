import { useState, useEffect, useRef, useCallback } from 'react'

// ── Constants (mirrors top-level vars in index.js) ────────────────────────────
const VISIBLE    = 3      // show 3 cards at a time
const AUTO_DELAY = 2500   // milliseconds between auto-slides

export function useScrollReveal(selectors) {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) e.target.classList.add('visible')
        })
      },
      { threshold: 0.12 }
    )

    const elements = selectors.flatMap((sel) =>
      Array.from(document.querySelectorAll(sel))
    )
    elements.forEach((el) => observer.observe(el))

    return () => observer.disconnect()
  }, []) // run once after mount, same as script tag running on page load
}

export function useCarousel(totalCards) {
  const totalSlides = totalCards - VISIBLE + 1  

  const [activeIndex, setActiveIndex] = useState(0)

  const trackRef  = useRef(null)


  const cardsRef  = useRef([])

  const autoTimer = useRef(null)

  const getCardWidth = useCallback(() => {
    if (cardsRef.current[0]) {
      return cardsRef.current[0].offsetWidth + 24  // card width + gap
    }
    return 0
  }, [])

  // Mirrors: function goTo(index) { ... }
  const goTo = useCallback((index) => {
    // Mirrors: currentIndex = ((index % TOTAL_SLIDES) + TOTAL_SLIDES) % TOTAL_SLIDES
    const next = ((index % totalSlides) + totalSlides) % totalSlides
    setActiveIndex(next)

    // Mirrors: track.style.transform = `translateX(-${currentIndex * getCardWidth()}px)`
    if (trackRef.current) {
      trackRef.current.style.transform = `translateX(-${next * getCardWidth()}px)`
    }
  }, [totalSlides, getCardWidth])

  // Mirrors: function startAuto() { clearInterval(autoTimer); autoTimer = setInterval(...) }
  const startAuto = useCallback(() => {
    clearInterval(autoTimer.current)
    autoTimer.current = setInterval(() => {
      // Mirrors: goTo(currentIndex + 1)
      // Uses functional updater so we always read the latest index (avoids stale closure)
      setActiveIndex((prev) => {
        const next = ((prev + 1) % totalSlides + totalSlides) % totalSlides
        if (trackRef.current) {
          trackRef.current.style.transform = `translateX(-${next * getCardWidth()}px)`
        }
        return next
      })
    }, AUTO_DELAY)
  }, [totalSlides, getCardWidth])

  // Mirrors: dot.addEventListener('click', () => { goTo(...); startAuto() })
  const handleDotClick = useCallback((index) => {
    goTo(index)
    startAuto()  // reset the auto-timer on manual dot click
  }, [goTo, startAuto])

  useEffect(() => {
    goTo(0)
    startAuto()

    // Mirrors: revealObserver.observe(reviewsSection)
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) e.target.classList.add('visible')
      }),
      { threshold: 0.12 }
    )
    const section = document.querySelector('.reviews-section')
    if (section) observer.observe(section)

    // Cleanup on unmount (clears interval + disconnects observer)
    return () => {
      clearInterval(autoTimer.current)
      observer.disconnect()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Return everything the ReviewsSection JSX needs
  return {
    activeIndex,   // which dot is active
    trackRef,      // ref for .reviews-track  (for transform)
    cardsRef,      // ref array for .review-card nodes (for width measurement)
    autoTimer,     // ref for the interval ID  (so onMouseEnter can clearInterval)
    totalSlides,   // how many dot buttons to render
    handleDotClick, // onClick handler for each dot
    startAuto,     // onMouseLeave handler for the viewport
  }
}
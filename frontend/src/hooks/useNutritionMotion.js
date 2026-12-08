import { useEffect, useRef } from 'react'

// Reuses the native HomePage reveal approach without changing that page or
// importing its dormant dashboard. Content stays visible without the observer.
export default function useNutritionMotion(surface, view, pending) {
  const revealed = useRef(new WeakSet())
  useEffect(() => {
    const root = surface.current
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!root?.classList.contains('nutrition-premium') || !window.IntersectionObserver || motion.matches) return
    const sections = [...root.querySelectorAll('.nutrition-day, .nutrition-goals, .nutrition-group, .nutrition-empty-journal, .recipe-library, .personal-recipes, .nutrition-history')]
      .filter(section => !section.closest('[hidden]') && !revealed.current.has(section))
    const seen = revealed.current
    function show(section) {
      section.dataset.nutritionReveal = 'visible'
      seen.add(section)
      observer.unobserve(section)
    }
    // Zero threshold also handles long libraries/groups on a small screen.
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) show(entry.target) })
    }, { root: root.closest('.member-profile'), threshold: 0, rootMargin: '0px 0px -12px 0px' })
    sections.forEach(section => { section.dataset.nutritionReveal = 'pending'; observer.observe(section) })
    function revealFocused(event) {
      const section = event.target.closest('[data-nutrition-reveal="pending"]')
      if (section) show(section)
    }
    function revealAll() {
      if (motion.matches) { sections.forEach(show); observer.disconnect() }
    }
    root.addEventListener('focusin', revealFocused)
    motion.addEventListener('change', revealAll)
    return () => {
      sections.forEach(section => { section.dataset.nutritionReveal = 'visible' })
      observer.disconnect()
      root.removeEventListener('focusin', revealFocused)
      motion.removeEventListener('change', revealAll)
    }
  }, [surface, view, pending])
}

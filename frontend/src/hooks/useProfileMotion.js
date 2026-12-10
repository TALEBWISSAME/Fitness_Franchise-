import { useEffect } from 'react'

// Same native observer/focus/reduced-motion pattern as HomePage and Nutrition.
// This layer is scoped to the profile; it does not change application state.
export default function useProfileMotion(surface) {
  useEffect(() => {
    const root = surface.current
    if (!root || !window.IntersectionObserver) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sections = new Set()
    const selector = '.profile-summary, .profile-layout > .profile-form, .health-summary-measures, .health-overview-dossier, .health-category, .health-sharing-card, .nutrition-day, .nutrition-goals, .nutrition-group, .nutrition-empty-journal, .recipe-library, .personal-recipes, .nutrition-history, .badge-statistics, .trophy-spotlight, .sport-badge-grid'
    function show(section) {
      section.dataset.profileReveal = 'visible'
      observer.unobserve(section)
    }
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) show(entry.target) })
    }, { root, threshold: 0, rootMargin: '0px 0px -12px 0px' })
    function register() {
      for (const section of sections) {
        if (!section.isConnected) { observer.unobserve(section); sections.delete(section) }
      }
      root.querySelectorAll(selector).forEach(section => {
        if (section.closest('[hidden]') || sections.has(section)) return
        sections.add(section)
        if (motion.matches || section.contains(document.activeElement)) show(section)
        else { section.dataset.profileReveal = 'pending'; observer.observe(section) }
      })
    }
    function revealFocused(event) {
      const section = event.target.closest('[data-profile-reveal="pending"]')
      if (section) show(section)
    }
    function revealAll() {
      if (motion.matches) { sections.forEach(show); observer.disconnect() }
    }
    const changes = new MutationObserver(register)
    changes.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] })
    register()
    root.addEventListener('focusin', revealFocused)
    motion.addEventListener('change', revealAll)
    return () => {
      sections.forEach(show)
      observer.disconnect()
      changes.disconnect()
      root.removeEventListener('focusin', revealFocused)
      motion.removeEventListener('change', revealAll)
    }
  }, [surface])
}

(() => {
  const slides = [...document.querySelectorAll('.slide')]
  let current = 0
  const show = index => {
    current = Math.max(0, Math.min(slides.length - 1, index))
    slides[current].scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  document.addEventListener('keydown', event => {
    if (['ArrowDown', 'ArrowRight', 'PageDown', ' '].includes(event.key)) { event.preventDefault(); show(current + 1) }
    else if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(event.key)) { event.preventDefault(); show(current - 1) }
    else if (event.key === 'Home') show(0)
    else if (event.key === 'End') show(slides.length - 1)
  })
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) current = slides.indexOf(entry.target)
  }, { threshold: 0.6 })
  slides.forEach(slide => observer.observe(slide))
})()

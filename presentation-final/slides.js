(() => {
  const slides = [...document.querySelectorAll('.slide')]
  if (!slides.length) return
  const requestedPreview = Number(new URLSearchParams(window.location.search).get('slide'))
  if (Number.isInteger(requestedPreview) && requestedPreview >= 1 && requestedPreview <= slides.length) {
    document.documentElement.classList.add('single-slide-preview')
    document.documentElement.style.width = '1280px'
    document.documentElement.style.height = '720px'
    document.body.style.width = '1280px'
    document.body.style.height = '720px'
    document.body.style.overflow = 'hidden'
    slides.forEach((slide, index) => {
      slide.style.display = index === requestedPreview - 1 ? 'block' : 'none'
      slide.style.margin = '0'
      slide.style.boxShadow = 'none'
    })
    return
  }
  let current = 0
  const show = index => {
    current = Math.max(0, Math.min(slides.length - 1, index))
    slides[current].scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  document.addEventListener('keydown', event => {
    if (['ArrowDown', 'ArrowRight', 'PageDown', ' '].includes(event.key)) {
      event.preventDefault()
      show(current + 1)
    } else if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(event.key)) {
      event.preventDefault()
      show(current - 1)
    } else if (event.key === 'Home') show(0)
    else if (event.key === 'End') show(slides.length - 1)
  })
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) current = slides.indexOf(entry.target)
  }, { threshold: 0.6 })
  slides.forEach(slide => observer.observe(slide))
})()

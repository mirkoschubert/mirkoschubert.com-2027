/** The light switch sets an attribute on <html>, see app/apply-light.ts */
const isDay = () => document.documentElement.dataset.light === 'on'

/** Reports the light now and after every change. Returns a function that stops it. */
export function watchLight(report: (day: number) => void) {
  const observer = new MutationObserver(() => report(isDay() ? 1 : 0))
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-light']
  })
  report(isDay() ? 1 : 0)
  return () => observer.disconnect()
}

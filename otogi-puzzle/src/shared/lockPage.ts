/** Stops everything the phone's browser does on its own with a touch: rubber-band
 * scrolling, pinch zoom, the long-press menu, and dragging a picture out of the page. The
 * rest is in theme.css; iOS needs both. */
export function lockPage(): void {
  const block = (e: Event) => {
    if (e.cancelable) e.preventDefault()
  }
  // `passive: false` is what makes preventDefault count for touchmove.
  document.addEventListener('touchmove', block, { passive: false })
  for (const type of ['gesturestart', 'contextmenu', 'dragstart', 'selectstart']) {
    document.addEventListener(type, block)
  }
  // iOS shows :active styles only when some touchstart listener exists.
  document.addEventListener('touchstart', () => {}, { passive: true })
}

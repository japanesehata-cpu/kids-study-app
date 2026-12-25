/* A new version takes over in the background and needs a reload to be seen. That waits until
 * the child is on the start screen, so a party is never cut off. */

let ready = false
let onStart = true

function reloadIfPossible(): void {
  if (!ready || !onStart) return
  ready = false
  window.location.reload()
}

export function setOnStart(next: boolean): void {
  onStart = next
  reloadIfPossible()
}

export function watchForUpdates(): void {
  if (!('serviceWorker' in navigator)) return
  // The very first install also changes the controller, but there is nothing newer to load.
  let hadController = navigator.serviceWorker.controller !== null
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) {
      ready = true
      reloadIfPossible()
    }
    hadController = true
  })
}

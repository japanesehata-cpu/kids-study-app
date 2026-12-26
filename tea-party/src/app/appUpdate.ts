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

/** An app on the home screen is seldom closed, only left and returned to, and the browser looks
 * for a new version just when a page is loaded. */
function lookForUpdate(): void {
  if (document.visibilityState !== 'visible') return
  // Offline there is nothing to find, and the next return asks again.
  navigator.serviceWorker.getRegistration().then((found) => found?.update()).catch(() => {})
}

export function watchForUpdates(): void {
  if (!('serviceWorker' in navigator)) return
  document.addEventListener('visibilitychange', lookForUpdate)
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

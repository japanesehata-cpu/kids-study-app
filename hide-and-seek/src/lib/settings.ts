import { useSyncExternalStore } from 'react'
import { readJson, writeJson } from './storage'

const KEY = 'hide-and-seek:settings:v1'
const listeners = new Set<() => void>()

function load(): boolean {
  const raw = readJson(KEY) as { sound?: unknown } | null
  return raw?.sound !== false
}

let sound: boolean | null = null

export function isSoundOn(): boolean {
  sound ??= load()
  return sound
}

export function setSoundOn(next: boolean): void {
  sound = next
  writeJson(KEY, { sound: next })
  for (const listener of listeners) listener()
}

export function onSettingsChange(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useSoundOn(): boolean {
  return useSyncExternalStore(onSettingsChange, isSoundOn)
}

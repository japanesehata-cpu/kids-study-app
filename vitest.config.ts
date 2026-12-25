import { defineConfig } from 'vitest/config'

// Each app is tested with its own settings; a new app folder is picked up by the pattern.
export default defineConfig({ test: { projects: ['*/vite.config.ts'] } })

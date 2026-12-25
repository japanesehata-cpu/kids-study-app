// Builds every app into dist/. An app is any top-level folder with a vite.config.ts, so a new
// one is picked up without a change here (README.md「アプリの足し方」).
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import path from 'node:path'

const ROOT = path.join(import.meta.dirname, '..')
// Published at the site root. It must be built first: its build empties dist/, and its offline
// file list would otherwise take in the files of the other apps.
const SITE_ROOT_APP = 'manabi-friends'

const run = (command, ...args) =>
  execFileSync(path.join(ROOT, 'node_modules', '.bin', command), args, { cwd: ROOT, stdio: 'inherit' })

const others = readdirSync(ROOT, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name !== SITE_ROOT_APP)
  .map((entry) => entry.name)
  .filter((name) => existsSync(path.join(ROOT, name, 'vite.config.ts')))
  .sort()
const apps = [SITE_ROOT_APP, ...others]

run('tsc', '-b', 'tsconfig.node.json', ...apps)
for (const app of apps) run('vite', 'build', app)

// A wrong outDir would publish the site without that app, or over another one.
const pages = ['index.html', ...others.map((name) => `${name}/index.html`)]
const missing = pages.filter((page) => !existsSync(path.join(ROOT, 'dist', page)))
if (missing.length > 0) throw new Error(`Missing from dist/: ${missing.join(', ')}`)

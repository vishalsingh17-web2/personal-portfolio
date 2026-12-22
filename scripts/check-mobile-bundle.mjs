import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const dist = new URL('../dist/', import.meta.url)
const manifest = JSON.parse(readFileSync(new URL('.vite/manifest.json', dist), 'utf8'))
// Never requested below 1024px, so each must stay a lazy entry.
const desktopEntries = ['visuals/DesktopPhone', 'sections/HeroWithPhone', 'site/PortfolioSite']
  .map(name => `src/components/${name}.tsx`)
for (const entry of desktopEntries) assert.ok(manifest[entry]?.isDynamicEntry, `Must remain a lazy entry: ${entry}`)
const seen = new Set()

function visit(key) {
  if (seen.has(key)) return
  seen.add(key)
  const chunk = manifest[key]
  assert.ok(chunk, `Missing manifest entry: ${key}`)
  assert.ok(!desktopEntries.includes(key) && chunk.name !== 'three', `Desktop code leaked into the mobile dependency graph: ${key}`)
  for (const dependency of chunk.imports ?? []) visit(dependency)
  // The phone app and splash load on mobile; the desktop-only lazy entries do not.
  for (const dependency of chunk.dynamicImports ?? []) {
    if (!desktopEntries.includes(dependency)) visit(dependency)
  }
}

visit('index.html')
const compressedBytes = [...seen].reduce((total, key) =>
  total + gzipSync(readFileSync(new URL(manifest[key].file, dist))).length, 0)
console.log(`Mobile bundle check passed: no 3D dependencies; ${(compressedBytes / 1000).toFixed(1)} kB of compressed JavaScript.`)

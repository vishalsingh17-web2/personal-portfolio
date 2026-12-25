import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { prerendered } from '../node_modules/.prerender/prerender.js'

// Writes dist/index.html, dist/experience.html and so on, each with its own words, title and address.
const dist = new URL('../dist/', import.meta.url)
const template = readFileSync(new URL('index.html', dist), 'utf8')
const escape = text => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')

for (const page of prerendered) {
  const put = (html, pattern, value) => {
    assert.equal(html.match(new RegExp(pattern, 'g'))?.length, 1, `Expected once in index.html: ${pattern}`)
    return html.replace(pattern, (_, before, after) => before + value + after)
  }
  let html = template
  html = put(html, /(<title>)[^<]*(<\/title>)/, escape(page.title))
  html = put(html, /(<link rel="canonical" href=")[^"]*(")/, page.canonical)
  html = put(html, /(<meta property="og:url" content=")[^"]*(")/, page.canonical)
  html = put(html, /(<meta name="description" content=")[^"]*(")/, escape(page.description))
  if (page.path !== '/') {
    for (const name of ['property="og', 'name="twitter']) {
      html = put(html, new RegExp(`(<meta ${name}:title" content=")[^"]*(")`), escape(page.title))
      html = put(html, new RegExp(`(<meta ${name}:description" content=")[^"]*(")`), escape(page.description))
    }
  }
  html = put(html, /(<div class="small">)(<\/div>)/, page.html)
  writeFileSync(new URL(page.path === '/' ? 'index.html' : `${page.path.slice(1)}.html`, dist), html)
}
console.log(`Wrote ${prerendered.length} pages.`)

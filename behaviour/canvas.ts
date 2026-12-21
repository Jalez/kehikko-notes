import { afterAll, expect } from 'bun:test'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import tailwind from '@tailwindcss/vite'
import { createServer, type ViteDevServer } from 'vite'
import { chromium, type Browser, type Page } from 'playwright-core'
import { doors } from 'kehikot-module-protocol/serve'
import { defineSteps } from 'kehikot-module-protocol/testing/gherkin'
import { answer, BUILD, MANIFEST, TICKET } from '../doors.ts'
import type { NotesWorld } from './world.ts'

let server: ViteDevServer | undefined
let browser: Browser | undefined
afterAll(async () => {
  await browser?.close()
  await server?.close()
}, 15000)

// Share the compiled app, never the browser context or the project.
async function open(w: NotesWorld, footer = true) {
  if (!server) {
    server = await createServer({
      configFile: false,
      plugins: [doors({ manifest: MANIFEST, answer, build: BUILD, page: { title: 'Notes', ticket: TICKET } }), tailwind()],
      resolve: { alias: { '@': resolve(import.meta.dir, '../src') } },
      server: { host: '127.0.0.1', port: 0, hmr: false },
    })
    await server.listen()
  }
  const executablePath = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/chromium'].find(path => path && existsSync(path))
  browser ??= await chromium.launch({ executablePath })
  const page = await browser.newPage()
  w.page = page
  page.setDefaultTimeout(5000)
  page.on('pageerror', err => console.error(err.message))
  await page.goto(new URL('/app', server.resolvedUrls!.local[0]!).href)
  await page.evaluate(({ context, footer }) => {
    window.addEventListener('message', ({ data }) => {
      if (data.method === 'passage.set') document.body.dataset.points = JSON.stringify([
        ...JSON.parse(document.body.dataset.points ?? '[]'), data.params.passage.quoted,
      ])
      if (data.type === 'kehikot.footer') document.body.dataset.footer = JSON.stringify(data.items)
    })
    window.postMessage({ type: 'kehikot.hello', session: 'notes', protocol: 2, context, footer, header: true, state: null }, '*')
  }, {context: contextFor(w), footer})
  await page.getByText('Cat note', { exact: true }).first().waitFor()
}

function contextFor(w: NotesWorld, page = 1) {
  return { theme: 'light', project: 'Thesis', projectPath: w.dir, epic: 'animals', selection: [],
    passage: { path: w.pathOf('main.tex'), page, section: null, from: null, to: null, quoted: '' } }
}

function context(w: NotesWorld, extra: object, page = 1) {
  return w.page!.evaluate(data => window.postMessage(data, '*'), { type: 'kehikot.context', protocol: 2, ...contextFor(w, page), ...extra })
}

const picked = (w: NotesWorld) => [{ module: 'kehikot.paper', selected: true, showing: { documents: [{ path: w.pathOf('.kehikot/paper/animals/other.tex'), page: null, from: null, to: null, quoted: '', section: null }] } }]
const long = 'Long note ' + 'A reader can follow this sentence. '.repeat(24) + 'End.'
const bodies = (page: Page) => page.getByTestId('body')

async function missFirstPageRead(w: NotesWorld) {
  const page = w.page!
  await page.evaluate(() => {
    new MutationObserver(() => {
      if (document.querySelector('[data-cover=down]')) document.body.dataset.outage = 'shown'
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-cover'] })
  })
  await page.route('**/api/notes?*', async route => {
    w.reads++
    if (w.reads === 1) await route.abort()
    else await route.continue()
  })
  await context(w, {}, 2)
}

export const canvasSteps = defineSteps<NotesWorld>(define => {
  define('a source comment was lifted before it became preamble', async w => {
    const comment = '% Legacy build comment\n'
    w.write('main.tex', comment + 'The cat sat. The dog ran.')
    w.passage = { path: w.pathOf('main.tex'), page: null, from: null, to: null, quoted: '' }
    await w.read()
    expect(w.list?.shown.some(row => row.note.body === 'Legacy build comment')).toBe(true)
    w.write('main.tex', comment + '\\begin{document}\nThe cat sat. The dog ran.')
  })
  define('one preamble comment is hidden', async w => {
    await w.page!.waitForFunction(() => document.body.dataset.footer?.includes('1 preamble hidden'))
    expect(await bodies(w.page!).allTextContents()).not.toContain('Legacy build comment')
  })
  define('I show preamble comments', w => context(w, { filters: { preamble: 'shown' } }))
  define('I open Notes on page one', w => open(w))
  define('the canvas lists {string}', async (w, names) => {
    const expected = String(names).split(', ').sort()
    await w.page!.waitForFunction(list => JSON.stringify([...document.querySelectorAll('[data-testid=body]')].map(el => el.textContent).sort()) === JSON.stringify(list), expected)
    expect((await bodies(w.page!).allTextContents()).sort()).toEqual(expected)
  })
  define('I open Notes with in-page controls', w => open(w, false))
  define('the footer offers the document action', async w => {
    await w.page!.waitForFunction(() => document.body.dataset.footer?.includes('all of main.tex'))
  })
  define('I press the in-page action {string}', async (w, item) => {
    const labels: Record<string, string> = { document: 'all of main.tex', everything: 'all in project', follow: 'follow the reader' }
    await w.page!.getByTestId('widen').filter({ hasText: labels[String(item)]! }).click()
  })
  define('I press the footer action {string}', async (w, item) => {
    await w.page!.waitForFunction(id => JSON.parse(document.body.dataset.footer ?? '[]').some((entry: { id: string }) => entry.id === id), item)
    await w.page!.evaluate(item => window.postMessage({
      type: 'kehikot.press', protocol: 2, id: 'press-' + item, place: 'footer', item,
    }, '*'), item)
  })
  define('I press the row {string}', async (w, text) => {
    await bodies(w.page!).filter({ hasText: String(text) }).click()
  })
  define('the canvas receives the passage {string}', async (w, text) => {
    await w.page!.waitForFunction(() => document.body.dataset.points)
    expect(await w.page!.getAttribute('body', 'data-points')).toBe(JSON.stringify([text]))
  })
  define('the adrift row opens without another passage', async w => {
    await w.page!.locator('[data-anchor=adrift][data-open="1"]').waitFor()
    expect(await w.page!.getAttribute('body', 'data-points')).toBe('["The cat sat"]')
  })
  define('I select the other document container', w => context(w, { containers: picked(w) }))
  define('I turn off following selected containers', w => context(w, { containers: picked(w), filters: { aim: 'all' } }))
  define('I tick the part containing only the other document', w => context(w, {
    parts: [{ id: 'fish', heading: 'Fish', refs: [], files: ['other.tex'], picked: true }],
  }))
  define('the server misses the next read as I change pages', missFirstPageRead)
  define('a fresh request succeeded without a server error cover', async w => {
    expect(w.reads).toBeGreaterThan(1)
    expect(await w.page!.getAttribute('body', 'data-outage')).toBeNull()
  })
  define('I add a long note', async w => {
    w.passage = { path: w.pathOf('main.tex'), from: 0, to: 11, quoted: 'The cat sat', page: 1 }
    await w.press({ op: 'add', ...w.passage, body: long })
    expect(w.pressed?.ok).toBe(true)
  })
  define('the long note opens in full without horizontal overflow', async w => {
    const page = w.page!
    const body = bodies(page).filter({ hasText: 'Long note' })
    await page.setViewportSize({ width: 220, height: 300 })
    await body.click()
    for (const size of [{ width: 220, height: 300 }, { width: 400, height: 180 }]) {
      await page.setViewportSize(size)
      await page.waitForFunction(() => [...document.querySelectorAll('[data-testid=body]')].some(el => el.textContent?.startsWith('Long note') && el.scrollHeight <= el.clientHeight + 1))
      expect(await body.textContent()).toBe(long)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width)
    }
  })
})

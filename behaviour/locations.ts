import { learnCheckouts } from '../notes/checkouts.ts'
import { expect } from 'bun:test'
import { defineSteps } from 'kehikot-module-protocol/testing/gherkin'
import { MANIFEST } from '../doors.ts'
import type { NotesWorld } from './world.ts'

export const locationSteps = defineSteps<NotesWorld>(define => {
  define('I read from the former project path', async w => {
    const original = globalThis.fetch
    globalThis.fetch = (async (input, init) => {
      const url = new URL(input instanceof Request ? input.url : String(input))
      if (url.pathname === '/host/is-project' && url.searchParams.get('path') === w.outside) {
        return Response.json({ ok: true, project: false, movedTo: w.dir, id: 'thesis-0001' })
      }
      return original(input, init)
    }) as typeof fetch
    try {
      await w.call('notes', { project: w.outside, path: w.pathOf('main.tex') })
    } finally {
      globalThis.fetch = original
    }
  })
  define('I see the note and both paths in the move notice', w => {
    expect(w.told?.text).toContain('Cat note')
    expect(w.told?.text).toContain(w.outside)
    expect(w.told?.text).toContain(w.dir)
  })
  define('the host lists a checkout containing a chapter', async w => {
    w.write('chapter.tex', 'A chapter.', 'outside')
    await learnCheckouts(w.dir, MANIFEST.id, async project => ({ ok: true, folders: project === w.dir ? [w.outside] : [] }))
  })
  define('I annotate its first sentence', async w => {
    w.passage = { path: w.pathOf('chapter.tex', 'outside'), page: null, from: 0, to: 10, quoted: 'A chapter.' }
    await w.press({ op: 'add', ...w.passage, body: 'Checkout note' })
  })
  define('the checkout note has an exact anchor', w => {
    expect(w.list?.shown).toMatchObject([{ note: { body: 'Checkout note' }, anchor: { state: 'exact' } }])
  })
})

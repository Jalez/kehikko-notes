import { afterAll, beforeEach, describe, expect, test } from 'bun:test'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { FRESH_MS, forgetCheckouts, keepCheckouts, learnCheckouts, spaceCheckouts } from '../notes/checkouts.ts'

/**
 * A note on a file in a space's own worktree, which sits beside the project rather than in it.
 *
 * Jalez/kehikko#733. The host makes a space's worktree at `<projects>/<repo>-worktrees/<space>`,
 * outside the project folder, and a note a space writes on the file it works on names a path
 * there. The reader opens the worktrees the HOST says it made for the project's spaces
 * (`checkouts.list`) and nothing else beside the project. And a note with a quote on a document
 * that could not be read says so, rather than claiming nothing was selected.
 */
const home = mkdtempSync(join(tmpdir(), 'kehikko-notes-spaces-'))
const project = join(home, 'innovium')
const worktree = join(home, 'innovium-worktrees', 'licensing')
const unlisted = join(home, 'innovium-worktrees', 'other')
mkdirSync(project, { recursive: true })
mkdirSync(join(worktree, 'docs'), { recursive: true })
mkdirSync(join(unlisted, 'docs'), { recursive: true })
const FILE = join(worktree, 'docs', 'LICENSING.md')
const STRANGER = join(unlisted, 'docs', 'LICENSING.md')
const LINE = 'Commercial packaging must refuse the development signing keys until they are replaced.'
const SOURCE = `# Licensing\n\n${LINE}\n`
const HOLDS = 'Still points at the words it was written about.'

const before = process.env.NOTES_ROOTS
process.env.NOTES_ROOTS = ''

const { answerAt: answer, answer: answerAsync } = await import('../doors.ts')
const { ID } = await import('../manifest.ts')
const { host } = await import('./host.ts')

function rpc(name: string, args: Record<string, unknown>) {
  const reply = answer('POST', '/mcp', new URLSearchParams(), {
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/call',
    params: { name, arguments: args },
  }, null)
  const body = reply?.body as { result?: { content?: { text?: string }[]; isError?: boolean } }
  return { text: body.result?.content?.[0]?.text ?? '', failed: body.result?.isError === true }
}

beforeEach(() => {
  forgetCheckouts()
  host.reset()
  rmSync(join(project, '.kehikot'), { recursive: true, force: true })
  writeFileSync(FILE, SOURCE)
  writeFileSync(STRANGER, SOURCE)
})

afterAll(() => {
  forgetCheckouts()
  host.reset()
  process.env.NOTES_ROOTS = before
  rmSync(home, { recursive: true, force: true })
})

describe('the worktrees the host made for the project\'s spaces are read like the project', () => {
  test('a quote-only note on a file in a listed worktree is anchored and reads back as holding', () => {
    keepCheckouts(project, [worktree])
    const added = rpc('add_note', { project, path: FILE, body: 'signing keys', quoted: LINE })
    expect(added.failed).toBe(false)
    const from = Buffer.byteLength(SOURCE.slice(0, SOURCE.indexOf(LINE)))
    expect(added.text).toContain(`bytes ${from}–${from + Buffer.byteLength(LINE)}`)

    const read = rpc('notes', { project, path: FILE })
    expect(read.text).toContain(HOLDS)
    expect(read.text).not.toContain('[UNCHECKED]')
    expect(read.text).not.toContain('could not open any')
  })

  test('a note with offsets there is checked, not UNCHECKED', () => {
    keepCheckouts(project, [worktree])
    const from = SOURCE.indexOf(LINE)
    rpc('add_note', { project, path: FILE, body: 'with offsets', quoted: LINE, from, to: from + LINE.length })
    expect(rpc('notes', { project, path: FILE }).text).toContain(HOLDS)
  })

  test('a worktree beside the project that the host did not list is not opened', () => {
    keepCheckouts(project, [worktree])
    const from = SOURCE.indexOf(LINE)
    rpc('add_note', { project, path: STRANGER, body: 'not listed', quoted: LINE, from, to: from + LINE.length })
    expect(rpc('notes', { project, path: STRANGER }).text).toContain('[UNCHECKED]')
  })

  test('another project\'s worktrees are not this project\'s', () => {
    keepCheckouts(join(home, 'someone-else'), [worktree])
    const from = SOURCE.indexOf(LINE)
    rpc('add_note', { project, path: FILE, body: 'other project', quoted: LINE, from, to: from + LINE.length })
    expect(rpc('notes', { project, path: FILE }).text).toContain('[UNCHECKED]')
  })
})

describe('a quote on a document that could not be read', () => {
  test('is kept as an unchecked quote, and the answer says the file could not be read', () => {
    const added = rpc('add_note', { project, path: FILE, body: 'unreadable', quoted: LINE })
    expect(added.failed).toBe(false)
    expect(added.text).toContain(`This app could not read ${FILE}`)
    expect(added.text).toContain('[UNCHECKED]')
    expect(added.text).toContain(LINE)
    expect(added.text).not.toContain('nothing selected')
    expect(added.text).not.toContain('[whole page]')
  })

  test('and once the worktree is known it is filed against the document, still not "nothing selected"', () => {
    rpc('add_note', { project, path: FILE, body: 'later', quoted: LINE })
    keepCheckouts(project, [worktree])
    const read = rpc('notes', { project, path: FILE })
    expect(read.text).toContain('in the document once')
    expect(read.text).not.toContain('nothing selected')
  })
})

describe('asking the host', () => {
  const answers = (folders: string[] | null) => {
    let asked = 0
    const ask = async () => {
      asked++
      return folders === null ? { ok: false as const } : { ok: true as const, folders }
    }
    return { ask, count: () => asked }
  }

  test('keeps the absolute folders the host lists, and asks again only once they are stale', async () => {
    const host = answers([worktree, 'relative/folder'])
    await learnCheckouts(project, ID, host.ask, 1_000)
    expect(spaceCheckouts(project)).toEqual([worktree])
    await learnCheckouts(project, ID, host.ask, 1_000 + FRESH_MS - 1)
    expect(host.count()).toBe(1)
    await learnCheckouts(project, ID, host.ask, 1_000 + FRESH_MS)
    expect(host.count()).toBe(2)
  })

  test('a host that refuses or throws leaves what was known', async () => {
    await learnCheckouts(project, ID, answers([worktree]).ask, 0)
    await learnCheckouts(project, ID, answers(null).ask, FRESH_MS)
    expect(spaceCheckouts(project)).toEqual([worktree])
    await learnCheckouts(project, ID, async () => { throw new Error('down') }, 2 * FRESH_MS)
    expect(spaceCheckouts(project)).toEqual([worktree])
  })

  test('with no host answering, nothing is opened beside the project and nothing throws', async () => {
    host.up = false
    await learnCheckouts(project, ID)
    expect(spaceCheckouts(project)).toEqual([])
  })
})

describe('end to end: an agent\'s add_note, through the door that asks the host', () => {
  async function call(name: string, args: Record<string, unknown>) {
    const reply = await answerAsync('POST', '/mcp', new URLSearchParams(), {
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name, arguments: args },
    }, null)
    const body = reply?.body as { result?: { content?: { text?: string }[] } }
    return body.result?.content?.[0]?.text ?? ''
  }

  test('the host lists the space\'s worktree, and the note on a file there holds', async () => {
    host.checkouts.set(project, [worktree])
    const added = await call('add_note', { project, path: FILE, body: 'end to end', quoted: LINE })
    expect(added).toContain('bytes ')
    expect(added).toContain(HOLDS)
    expect(spaceCheckouts(project)).toEqual([worktree])
  })

  test('a host that lists nothing leaves the worktree unread, and says so', async () => {
    const added = await call('add_note', { project, path: FILE, body: 'not listed', quoted: LINE })
    expect(added).toContain(`This app could not read ${FILE}`)
    expect(added).toContain('[UNCHECKED]')
  })
})

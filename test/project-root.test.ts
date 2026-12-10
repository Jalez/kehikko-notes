import { afterAll, beforeEach, describe, expect, test } from 'bun:test'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/**
 * A note on a file inside the project the call names, with no NOTES_ROOTS.
 *
 * Jalez/kehikko#724. Every other suite sets NOTES_ROOTS to its scratch home —
 * the setting a person never sees — and so never met what a running app does:
 * run.sh leaves it empty and the only root is the project. There, a note added
 * with a path and a body was answered "This app could not open any of these
 * documents" over a file it had just opened, because whether anything opened
 * was inferred from the anchors and a whole-document note has none to report.
 * And a note sent with its words but no offsets was never anchored at all.
 *
 * `tmpdir()` is under `/var`, a symlink to `/private/var` on macOS, so the root
 * the call names and the realpath the fence compares are spelled differently
 * here exactly as they are under a symlinked home.
 */
const home = mkdtempSync(join(tmpdir(), 'kehikko-notes-root-'))
const project = join(home, 'innovium')
const outside = join(home, 'elsewhere')
mkdirSync(join(project, 'apps', 'src'), { recursive: true })
mkdirSync(outside, { recursive: true })
const FILE = join(project, 'apps', 'src', 'header.tsx')
const STRANGER = join(outside, 'secret.tsx')
const LINE = 'export function ProjectHeader() { return null }'
const SOURCE = `import x from 'y'\n\n${LINE}\n`
const COULD_NOT_OPEN = 'could not open any of these documents'
const HOLDS = 'Still points at the words it was written about.'

const before = process.env.NOTES_ROOTS
process.env.NOTES_ROOTS = ''

const { answerAt: answer } = await import('../doors.ts')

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
  rmSync(join(project, '.kehikot'), { recursive: true, force: true })
  writeFileSync(FILE, SOURCE)
  writeFileSync(STRANGER, SOURCE)
})

afterAll(() => {
  process.env.NOTES_ROOTS = before
  rmSync(home, { recursive: true, force: true })
})

describe('a note on a file inside the project it is given, with no NOTES_ROOTS', () => {
  test('a note with a path and a body is not said to be on a document this app could not open', () => {
    const added = rpc('add_note', { project, path: FILE, body: 'one' })
    expect(added.failed).toBe(false)
    expect(added.text).not.toContain(COULD_NOT_OPEN)
    const read = rpc('notes', { project, path: FILE })
    expect(read.text).toContain('one')
    expect(read.text).not.toContain(COULD_NOT_OPEN)
  })

  test('a quoted passage is anchored, read back as holding, and then as moved after an edit above it', () => {
    const from = SOURCE.indexOf(LINE)
    const added = rpc('add_note', { project, path: FILE, body: 'two', quoted: LINE, from, to: from + LINE.length })
    expect(added.failed).toBe(false)

    const read = rpc('notes', { project, path: FILE })
    expect(read.text).toContain(HOLDS)
    expect(read.text).not.toContain('[UNCHECKED]')
    expect(read.text).not.toContain(COULD_NOT_OPEN)

    writeFileSync(FILE, `// a line above\n${SOURCE}`)
    expect(rpc('notes', { project, path: FILE }).text).toContain('[MOVED')
  })

  test('the words without offsets are found in the document and anchored there', () => {
    const added = rpc('add_note', { project, path: FILE, body: 'three', quoted: LINE })
    expect(added.failed).toBe(false)
    const from = Buffer.byteLength(SOURCE.slice(0, SOURCE.indexOf(LINE)))
    expect(added.text).toContain(`bytes ${from}–${from + Buffer.byteLength(LINE)}`)

    const read = rpc('notes', { project, path: FILE })
    expect(read.text).toContain(HOLDS)
    expect(read.text).not.toContain(COULD_NOT_OPEN)
  })

  test('words that appear twice are not guessed between, and the reply says so', () => {
    writeFileSync(FILE, `${SOURCE}${LINE}\n`)
    const added = rpc('add_note', { project, path: FILE, body: 'four', quoted: LINE })
    expect(added.failed).toBe(false)
    expect(added.text).toContain('in the document 2 times')
    expect(added.text).toContain('[whole page]')
  })

  test('a file outside the project is still not opened', () => {
    const from = SOURCE.indexOf(LINE)
    rpc('add_note', { project, path: STRANGER, body: 'five', quoted: LINE, from, to: from + LINE.length })
    const read = rpc('notes', { project, path: STRANGER })
    expect(read.text).toContain('[UNCHECKED]')
    expect(read.text).toContain(COULD_NOT_OPEN)
  })
})

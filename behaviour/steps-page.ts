import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join, relative } from 'node:path'

import { defineSteps } from 'kehikot-module-protocol/testing/gherkin'

import type { NotesWorld } from './world.ts'

/** What the person does on the Notes page and in the documents it reads, and what the page shows them. */

/** An anchor's verdict in the words a person reads on the row (README, "Anchors rot, and this says so"). */
const STATES: Record<string, string> = { exact: 'anchored', moved: 'moved', adrift: 'adrift', unverified: 'unchecked', unranged: 'whole page' }

const pointAt = async (w: NotesWorld, words: string, page: number | null, doc: string) => {
  const { from, to } = w.rangeOf(doc, words)
  w.passage = { path: w.pathOf(doc), page, from, to, quoted: words }
  await w.read()
}

const wrote = async (w: NotesWorld, body: string, words: string, page: number | null, doc: string) => {
  await pointAt(w, words, page, doc)
  await addHere(w, body)
  if (!w.pressed?.ok) throw new Error(`the note was not written: ${w.pressed?.said}`)
}

/** New note on the passage in front, as the page's compose form sends it. */
const addHere = async (w: NotesWorld, body: string) => {
  const p = w.passage
  await w.press({ op: 'add', path: p?.path ?? '', page: p?.page ?? null, from: p?.from ?? null, to: p?.to ?? null, quoted: p?.quoted ?? '', body })
}

/** The notes as the project's store file holds them, read by hand, so the file is the assertion. */
const kept = (w: NotesWorld): { body: string; path: string }[] => {
  const file = w.storeFile()
  return file ? (JSON.parse(readFileSync(file, 'utf8')) as { notes: { body: string; path: string }[] }).notes : []
}

/** The store file, put on disk by hand: what a person editing it, or an older Notes, left there. */
const keep = (w: NotesWorld, notes: Record<string, unknown>[]) => {
  const file = join(w.dir, '.kehikot', 'notes', 'notes.json')
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, `${JSON.stringify({ version: 1, notes }, null, 2)}\n`)
}

const told = (w: NotesWorld) => {
  if (!w.pressed) throw new Error('the person has pressed nothing yet')
  return w.pressed.said
}

export const pageSteps = defineSteps<NotesWorld>((define) => {
  /* ------------------------------------------------------------ documents */

  define('the document {string} reads {string}', (w, name, text) => w.write(String(name), String(text)))
  define('a document outside the project, {string}, reads {string}', (w, name, text) => w.write(String(name), String(text), 'outside'))
  define('someone edits {string} to read {string}', (w, name, text) => w.write(String(name), String(text)))

  /* ------------------------------------------------------------ where the reader points */

  define('the person has {string} open', async (w, doc) => {
    w.passage = { path: w.pathOf(String(doc)), page: null, from: null, to: null, quoted: '' }
    await w.read()
  })
  define('the person has nothing open', async (w) => {
    w.passage = null
    await w.read()
  })
  define('the person has no project open', (w) => {
    w.projectOpen = false
  })
  define('the person is on page {int} of {string}', async (w, page, doc) => {
    w.passage = { path: w.pathOf(String(doc)), page: Number(page), from: null, to: null, quoted: '' }
    await w.read()
  })
  define('the person selects {string} on page {int} of {string}', (w, words, page, doc) => pointAt(w, String(words), Number(page), String(doc)))
  define('the person selects {string} in {string}', (w, words, doc) => pointAt(w, String(words), null, String(doc)))

  /* ------------------------------------------------------------ presses */

  define('the person wrote {string} on {string} on page {int} of {string}', (w, body, words, page, doc) => wrote(w, String(body), String(words), Number(page), String(doc)))
  define('the person wrote {string} on {string} in {string}', (w, body, words, doc) => wrote(w, String(body), String(words), null, String(doc)))
  define('the person writes {string}', (w, body) => addHere(w, String(body)))
  define('the person replies {string} to {string}', (w, body, note) => w.press({ op: 'reply', id: w.note(String(note)).id, body }))
  define('the person resolves {string}', (w, note) => w.press({ op: 'resolve', id: w.note(String(note)).id, done: true }))
  define('the person reopens {string}', (w, note) => w.press({ op: 'resolve', id: w.note(String(note)).id, done: false }))
  define('the person rewrites {string} as {string}', (w, note, body) => w.press({ op: 'edit', id: w.note(String(note)).id, body }))
  define('the person removes {string}', (w, note) => w.press({ op: 'remove', id: w.note(String(note)).id }))
  define('the person re-anchors {string} onto {string}', (w, note, words) => {
    const one = w.note(String(note))
    const doc = w.docOf(one.path)
    return w.press({ op: 'reanchor', id: one.id, ...w.rangeOf(doc, String(words)), quoted: words })
  })
  define('something other than the Notes page writes {string} on {string}', (w, body, doc) =>
    w.press({ op: 'add', path: w.pathOf(String(doc)), page: null, from: null, to: null, quoted: '', body }, null),
  )
  define('the person shows resolved notes', async (w) => {
    w.choose('resolved notes', 'Shown')
    await w.read()
  })

  /* ------------------------------------------------------------ what the page shows */

  define('the list shows {string}', (w, words) => void w.row(String(words)))
  define('the list shows {string} once', (w, words) => {
    const rows = w.shown().filter((one) => one.note.body.startsWith(String(words)))
    if (rows.length !== 1) throw new Error(`the list shows ${JSON.stringify(words)} ${rows.length} times`)
  })
  define('the list does not show {string}', (w, words) => {
    if (w.shown().some((one) => one.note.body.startsWith(String(words)))) throw new Error(`the list shows ${JSON.stringify(words)}`)
  })
  define('the list shows no note', (w) => {
    if (w.shown().length) throw new Error(`the list shows ${JSON.stringify(w.shown().map((one) => one.note.body))}`)
  })
  define('the note {string} is shown as {string}', (w, words, state) => {
    const said = STATES[w.row(String(words)).anchor.state]
    if (said !== state) throw new Error(`the note is shown as ${said}`)
  })
  define('the note {string} quotes {string}', (w, words, quoted) => {
    const one = w.note(String(words))
    if (one.quoted !== quoted) throw new Error(`the note quotes ${JSON.stringify(one.quoted)}`)
  })
  define('the note {string} is by {string}', (w, words, by) => {
    const one = w.row(String(words)).note
    if (one.by !== by) throw new Error(`the note is by ${JSON.stringify(one.by)}`)
  })
  define('the note {string} has the reply {string}', (w, words, reply) => {
    const one = w.row(String(words)).note
    if (!one.replies.some((r) => r.body === reply)) throw new Error(`the replies are ${JSON.stringify(one.replies.map((r) => r.body))}`)
  })
  define('the note {string} still records bytes {int}–{int}', (w, words, from, to) => {
    const one = w.note(String(words))
    if (one.from !== from || one.to !== to) throw new Error(`the note records bytes ${one.from}–${one.to}`)
  })
  define('the note {string} holds where {string} is', (w, words, quoted) => {
    const one = w.note(String(words))
    const doc = w.docOf(one.path)
    const { from, to } = w.rangeOf(doc, String(quoted))
    if (one.from !== from || one.to !== to) throw new Error(`the note records bytes ${one.from}–${one.to}, the words are at ${from}–${to}`)
  })
  define('no note says {string}', (w, words) => {
    if (w.hasNote(String(words))) throw new Error(`a note says ${JSON.stringify(words)}`)
  })
  define('the footer says {string}', (w, text) => {
    const items = w.footer()
    if (!items.some((one) => one.text === text)) throw new Error(`the footer says ${JSON.stringify(items.map((one) => one.text))}`)
  })
  define('the person is told {string}', (w, words) => {
    if (!told(w).includes(String(words))) throw new Error(`the person was told: ${told(w)}`)
  })
  define('New note is refused with {string}', (w, why) => {
    const write = w.header().find((one) => one.id === 'write')
    if (!write || !('disabled' in write) || write.disabled !== why) throw new Error(`New note: ${JSON.stringify(write)}`)
  })
  define('New note can be pressed', (w) => {
    const write = w.header().find((one) => one.id === 'write')
    if (!write || ('disabled' in write && write.disabled)) throw new Error(`New note: ${JSON.stringify(write)}`)
  })

  /* ------------------------------------------------------------ the fence */

  define('{string} in the project links to {string} outside it', (w, link, target) => w.link(String(link), String(target)))
  define('the folder outside holds another project\'s note {string}', (w, body) => {
    w.write('notes/notes.json', `${JSON.stringify({ version: 1, notes: [{ id: 'theirs', path: 'main.tex', page: null, from: 0, to: 4, quoted: 'Ours', fingerprint: '00000000', body, by: 'somebody else', viaMcp: false, at: '2026-01-01T00:00:00.000Z', resolved: false, resolvedAt: null, resolvedBy: null, replies: [] }] })}\n`, 'outside')
  })
  define('the person writes {string} on the path {string}', (w, body, path) =>
    w.press({ op: 'add', path: w.spelled(String(path)), page: null, from: null, to: null, quoted: '', body }),
  )
  define('the project\'s store, written by hand, keeps {string} on {string}, quoting {string}', (w, body, path, quoted) =>
    keep(w, [{ id: 'n1', path: w.spelled(String(path)), page: null, from: 0, to: String(quoted).length, quoted, fingerprint: '00000000', body, by: 'a person', viaMcp: false, at: '2026-01-01T00:00:00.000Z', resolved: false, resolvedAt: null, resolvedBy: null, replies: [] }]),
  )
  define('the project keeps no notes', (w) => {
    if (kept(w).length) throw new Error(`the project keeps ${JSON.stringify(kept(w))}`)
  })
  define('nothing is written in the folder outside', (w) => {
    const now = w.outsideUntouched()
    if (now !== null) throw new Error(`the folder outside now holds:\n${now}`)
  })

  /* ------------------------------------------------------------ many notes, there and back */

  define('the person wrote {int} notes across {string}, {string} and {string}', async (w, n, a, b, c) => {
    const docs = [String(a), String(b), String(c)]
    const count = Number(n)
    for (const [at, doc] of docs.entries()) {
      const mine = Array.from({ length: count }, (_, i) => i + 1).filter((i) => i % docs.length === at)
      w.write(doc, mine.map((i) => `Sentence ${i}.`).join(' '))
    }
    for (let i = 1; i <= count; i += 1) {
      const doc = docs[i % docs.length]!
      await wrote(w, `Note ${i}.`, `Sentence ${i}.`, null, doc)
      w.wroteOn.set(`Note ${i}.`, doc)
    }
  })
  define('an older Notes kept every note\'s document as an absolute path', (w) => {
    const file = w.storeFile()
    if (!file) throw new Error('the project keeps no store')
    const store = JSON.parse(readFileSync(file, 'utf8')) as { notes: { path: string }[] }
    for (const one of store.notes) one.path = isAbsolute(one.path) ? one.path : join(w.dir, one.path)
    writeFileSync(file, `${JSON.stringify(store, null, 2)}\n`)
  })
  define('every one of the {int} notes is shown anchored', async (w, n) => {
    await w.read(true)
    const rows = w.shown()
    const off = rows.filter((one) => one.anchor.state !== 'exact').map((one) => `${one.note.body} ${one.anchor.state}`)
    if (rows.length !== n || off.length) throw new Error(`the list shows ${rows.length} notes; not anchored: ${JSON.stringify(off)}`)
  })
  define('every one of the {int} notes is shown anchored, on the document it was written on', async (w, n) => {
    await w.read(true)
    const rows = w.shown()
    const off = rows
      .filter((one) => one.anchor.state !== 'exact' || one.note.path !== w.pathOf(w.wroteOn.get(one.note.body) ?? '?'))
      .map((one) => `${one.note.body} ${one.anchor.state} on ${one.note.path}`)
    if (rows.length !== n || off.length) throw new Error(`the list shows ${rows.length} notes; wrong: ${JSON.stringify(off)}`)
  })
  define('the project keeps {int} notes, each naming its document relative to the project', (w, n) => {
    const notes = kept(w)
    const off = notes.filter((one) => one.path !== w.wroteOn.get(one.body))
    if (notes.length !== n || off.length) throw new Error(`the file keeps ${notes.length} notes; named otherwise: ${JSON.stringify(off.map((one) => [one.body, one.path]))}`)
  })

  /* ------------------------------------------------------------ the project */

  define('the project keeps its notes in {string}', (w, where) => {
    const file = w.storeFile()
    if (!file || relative(w.dir, file) !== where) throw new Error(`the notes are kept in ${file}`)
  })
  define('the kept note {string} names its document {string}', (w, words, path) => {
    const one = kept(w).find((note) => note.body === words)
    if (one?.path !== path) throw new Error(`the file keeps ${JSON.stringify(kept(w))}`)
  })
  define('the health check is asked about no project', (w) => w.healthz(null))
  define('the health check is asked about the project', (w) => w.healthz(w.dir))
  define('the health check says notes live at {string}', (w, where) => {
    if (w.health?.where !== where) throw new Error(`the health check says ${JSON.stringify(w.health)}`)
  })
  define('the health check counts {int} note', (w, n) => {
    if (w.health?.ok !== true || w.health?.notes !== n) throw new Error(`the health check says ${JSON.stringify(w.health)}`)
  })
})

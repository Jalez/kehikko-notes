import { readFileSync } from 'node:fs'
import { relative } from 'node:path'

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

  /* ------------------------------------------------------------ the project */

  define('the project keeps its notes in {string}', (w, where) => {
    const file = w.storeFile()
    if (!file || relative(w.dir, file) !== where) throw new Error(`the notes are kept in ${file}`)
  })
  define('the kept note {string} names its document {string}', (w, words, path) => {
    const file = w.storeFile()
    const kept = file ? (JSON.parse(readFileSync(file, 'utf8')) as { notes: { body: string; path: string }[] }).notes : []
    const one = kept.find((note) => note.body === words)
    if (one?.path !== path) throw new Error(`the file keeps ${JSON.stringify(kept)}`)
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

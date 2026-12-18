import { readdirSync } from 'node:fs'

import { defineSteps } from 'kehikot-module-protocol/testing/gherkin'

import type { NotesWorld } from './world.ts'

/** What an agent does at Notes' MCP door, and what it is told. The agent says its name, as the tools ask. */

const AGENT = 'Claude'

const told = (w: NotesWorld) => {
  if (!w.told) throw new Error('the agent has called nothing yet')
  return w.told
}

export const agentSteps = defineSteps<NotesWorld>((define) => {
  /* ------------------------------------------------------------ reading */

  define('the agent reads the notes on {string}', (w, doc) => w.call('notes', { project: w.dir, path: w.pathOf(String(doc)) }))
  define('the agent reads the notes on {string}, resolved ones too', (w, doc) =>
    w.call('notes', { project: w.dir, path: w.pathOf(String(doc)), include_resolved: true }),
  )
  define('the agent reads the notes on page {int} of {string}', (w, page, doc) => w.call('notes', { project: w.dir, path: w.pathOf(String(doc)), page }))
  define('the agent reads the notes on {string} in {string}', (w, words, doc) =>
    w.call('notes', { project: w.dir, path: w.pathOf(String(doc)), ...w.rangeOf(String(doc), String(words)) }),
  )
  define('the agent reads every note in the project', (w) => w.call('notes', { project: w.dir, everything: true }))
  define('the agent reads the notes on {string} without naming the project', (w, doc) => w.call('notes', { path: w.pathOf(String(doc)) }))
  define('the agent reads the notes in the project without naming a document', (w) => w.call('notes', { project: w.dir }))
  define('the agent lists the tools', async (w) => {
    w.told = { text: (await w.tools()).join(', '), failed: false }
  })

  /* ------------------------------------------------------------ writing */

  define('the agent notes {string} on {string}, quoting {string}', (w, body, doc, quoted) =>
    w.call('add_note', { project: w.dir, path: w.pathOf(String(doc)), quoted, body, agent: AGENT }),
  )
  define('the agent notes {string} on {string} outside the project, quoting {string}', (w, body, doc, quoted) =>
    w.call('add_note', { project: w.dir, path: w.pathOf(String(doc), 'outside'), quoted, body, agent: AGENT }),
  )
  define('the agent notes {string} on {string} in a folder Kehikot does not hold', (w, body, doc) =>
    w.call('add_note', { project: w.outside, path: w.pathOf(String(doc), 'outside'), body, agent: AGENT }),
  )
  define('the agent notes {string} on the path {string}, quoting {string}', (w, body, path, quoted) =>
    w.call('add_note', { project: w.dir, path: w.spelled(String(path)), quoted, body, agent: AGENT }),
  )
  define('the agent replies {string} to {string}', (w, body, note) => w.call('reply_to_note', { project: w.dir, note: w.note(String(note)).id, body, agent: AGENT }))
  define('the agent resolves {string}', (w, note) => w.call('resolve_note', { project: w.dir, note: w.note(String(note)).id, agent: AGENT }))
  define('the agent reopens {string}', (w, note) => w.call('resolve_note', { project: w.dir, note: w.note(String(note)).id, done: false, agent: AGENT }))
  define('the agent re-anchors {string} onto {string}', (w, note, words) => {
    const one = w.note(String(note))
    return w.call('reanchor_note', { project: w.dir, note: one.id, ...w.rangeOf(w.docOf(one.path), String(words)), quoted: words, agent: AGENT })
  })
  define('the agent asks Notes to read {string} again', (w, doc) => w.call('read_source_notes', { project: w.dir, path: w.pathOf(String(doc)) }))

  /* ------------------------------------------------------------ what it is told */

  define('the agent reads {string}', (w, line) => {
    const said = told(w)
    if (said.failed || !said.text.includes(w.spelled(String(line)))) throw new Error(`the agent read${said.failed ? ', as a failure' : ''}:\n${said.text}`)
  })
  define('the agent does not read {string}', (w, line) => {
    if (told(w).text.includes(w.spelled(String(line)))) throw new Error(`the agent read:\n${told(w).text}`)
  })
  define('the agent is refused with {string}', (w, line) => {
    const said = told(w)
    if (!said.failed || !said.text.includes(String(line))) throw new Error(`the agent was told${said.failed ? ', as a failure' : ''}:\n${said.text}`)
  })
  define('the agent does not read the folder outside', (w) => {
    if (told(w).text.includes(w.outside)) throw new Error(`the agent read a path in the folder outside:\n${told(w).text}`)
  })
  define('the tools are {string}', (w, names) => {
    if (told(w).text !== names) throw new Error(`the tools are ${told(w).text}`)
  })
  define('nothing is written in that folder', (w) => {
    const there = readdirSync(w.outside)
    if (there.some((name) => name !== 'main.tex')) throw new Error(`the folder holds ${JSON.stringify(there)}`)
  })
})

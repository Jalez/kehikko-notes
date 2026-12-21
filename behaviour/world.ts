import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative } from 'node:path'

import { fakeKehikot, type FakeKehikot } from 'kehikot-module-protocol/testing'
import type { GherkinWorld } from 'kehikot-module-protocol/testing/gherkin'

import { MANIFEST, TICKET, answer } from '../doors.ts'
import type { Anchored } from '../notes/anchor.ts'
import { notesOf } from '../notes/keep.ts'
import { scopeOf, type Scope } from '../notes/scope.ts'
import { offer, resolvedShown } from '../notes/sift.ts'
import { footerItems, headerItems } from '../src/wire/footer.ts'
import { dataFile } from '../store.ts'

/**
 * The world of one scenario: the real Notes in-process, in a temporary project, against the protocol's stand-in
 * Kehikot (`fakeKehikot`, held to Notes' manifest as Kehikot holds it).
 *
 * The page is what `App` in `src/app.tsx` does, without React: it asks the module's own routes (`/api/notes`,
 * `/api/note`, carrying the page's ticket) with the query `src/store/ask.ts` builds, and says what it shows with the
 * page's own rules (`scopeOf`, `footerItems`, `headerItems`, the filter offer in `notes/sift.ts`). The door is the
 * module's `answer` (`doors.ts`) called as the host relays an agent's call. Both ask the stand-in over HTTP which
 * folder is a project, as they ask Kehikot.
 */

/** The page's read, as `look` in `src/store/ask.ts` hands it on. */
export interface PageList {
  said: string
  shown: Anchored[]
  adrift: Anchored[]
  elsewhere: number
  withdrawn: Anchored[]
  verified: boolean
}

/** Where the reader is pointing, as the host's `passage` says it. */
interface Passage {
  path: string
  page: number | null
  from: number | null
  to: number | null
  quoted: string
}

export class NotesWorld implements GherkinWorld {
  page?: import("playwright-core").Page
  reads = 0
  /** The project's folder, as Kehikot holds it. */
  readonly dir: string
  /** A folder beside it that is no project. */
  readonly outside: string
  readonly host: FakeKehikot
  /** Whether a project is open on the canvas. */
  projectOpen = true
  passage: Passage | null = null
  /** The person's choice of the resolved-notes filter, as the host sends it back in `context.filters`. */
  chosen: Record<string, string> = {}
  /** What the page shows now, or the sentence it was refused with. */
  list: PageList | null = null
  refused: string | null = null
  /** What the person was told by the last press. */
  pressed: { ok: boolean; said: string } | null = null
  /** What the agent was told by the door last. */
  told: { text: string; failed: boolean } | null = null
  health: Record<string, unknown> | null = null
  /** The document each note was written on, by its words, where a scenario wrote many. */
  readonly wroteOn = new Map<string, string>()
  /** What the folder outside held when the scenario last put something there: every file, with its contents. */
  private outsideHeld = ''
  private restore: () => void = () => {}

  constructor() {
    this.dir = realpathSync(mkdtempSync(join(tmpdir(), 'kehikko-notes-behaviour-')))
    this.outside = realpathSync(mkdtempSync(join(tmpdir(), 'kehikko-notes-elsewhere-')))
    this.host = fakeKehikot({ project: this.dir, projectName: 'Thesis', projectId: 'thesis-0001', modules: [MANIFEST] })
  }

  /** The stand-in listens, and this process's server asks it alone. */
  async start(): Promise<this> {
    this.restore = await this.host.install()
    return this
  }

  /* ---------------------------------------------------------------- documents */

  /** A document's absolute path: in the project, or in the folder outside it. */
  pathOf(name: string, where: 'project' | 'outside' = 'project'): string {
    return join(where === 'project' ? this.dir : this.outside, name)
  }

  write(name: string, text: string, where: 'project' | 'outside' = 'project'): void {
    const path = this.pathOf(name, where)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, text)
    if (where === 'outside') this.outsideHeld = this.outsideNow()
  }

  /**
   * A path as a scenario spells an attack on the fence: `ELSEWHERE` is the name of the folder beside the project
   * that no project holds, so `../ELSEWHERE/secret.tex` climbs out of the project into it.
   */
  spelled(path: string): string {
    return path.replaceAll('ELSEWHERE', basename(this.outside))
  }

  /**
   * `link` in the project made a symlink to `target` in the folder outside (`.` is that folder itself). A target
   * file that is not there is made first, holding an empty store, so that the link leads somewhere rather than
   * dangling.
   */
  link(link: string, target: string): void {
    const to = target === '.' ? this.outside : join(this.outside, target)
    if (!existsSync(to)) writeFileSync(to, `${JSON.stringify({ version: 1, notes: [] })}\n`)
    const at = join(this.dir, link)
    mkdirSync(dirname(at), { recursive: true })
    symlinkSync(to, at)
    this.outsideHeld = this.outsideNow()
  }

  /** Every file in the folder outside, with its contents, so that a write there is seen whatever it is. */
  outsideNow(): string {
    const walk = (dir: string): string[] =>
      readdirSync(dir).sort().flatMap((name) => {
        const at = join(dir, name)
        if (lstatSync(at).isDirectory()) return [`${relative(this.outside, at)}/`, ...walk(at)]
        return [`${relative(this.outside, at)}: ${readFileSync(at, 'utf8')}`]
      })
    return walk(this.outside).join('\n')
  }

  /** Whether the folder outside holds exactly what the scenario put there. */
  outsideUntouched(): string | null {
    const now = this.outsideNow()
    return now === this.outsideHeld ? null : now
  }

  text(name: string): string {
    return readFileSync(this.pathOf(name), 'utf8')
  }

  /** A note's document, named relative to the project as the scenarios name it. */
  docOf(path: string): string {
    return relative(this.dir, isAbsolute(path) ? path : join(this.dir, path))
  }

  /** Where `words` are in a document, as bytes (the documents here are ASCII). */
  rangeOf(name: string, words: string): { from: number; to: number } {
    const text = this.text(name)
    const from = text.indexOf(words)
    if (from < 0 || text.indexOf(words, from + 1) >= 0) throw new Error(`${name} does not hold ${JSON.stringify(words)} exactly once: ${text}`)
    return { from, to: from + words.length }
  }

  /* ---------------------------------------------------------------- the store */

  /** The note whose words are these (or begin with them), as the store keeps it. */
  note(words: string) {
    const found = notesOf(this.dir).notes.find((one) => one.body === words || one.body.startsWith(words))
    if (!found) throw new Error(`no note says ${JSON.stringify(words)}; the notes say ${JSON.stringify(notesOf(this.dir).notes.map((one) => one.body))}`)
    return found
  }

  hasNote(words: string): boolean {
    return notesOf(this.dir).notes.some((one) => one.body === words)
  }

  storeFile(): string | null {
    const path = dataFile(this.dir).path
    return path && existsSync(path) ? path : null
  }

  /* ---------------------------------------------------------------- the page */

  scope(): Scope {
    return this.projectOpen ? scopeOf(this.passage) : { kind: 'nowhere' }
  }

  /** The page's read, as on every change of where the reader points and after every press. */
  async read(everything = false): Promise<void> {
    this.list = null
    this.refused = null
    if (!this.projectOpen) return
    const p = this.passage
    const put = (value: string | number | null | undefined) => (value === null || value === undefined || value === '' ? null : String(value))
    const fields: Record<string, string | null> = {
      projectPath: this.dir,
      ...(everything ? { everything: '1' } : { path: put(p?.path), page: put(p?.page), from: put(p?.from), to: put(p?.to) }),
      resolved: resolvedShown(this.chosen) ? '1' : null,
    }
    const query = new URLSearchParams(Object.entries(fields).filter((one): one is [string, string] => one[1] !== null))
    const said = await answer('GET', '/api/notes', query, null, null)
    const body = (said?.body ?? {}) as Record<string, unknown>
    if (said?.status !== 200 || body.ok !== true) {
      this.refused = String(body.error ?? `HTTP ${said?.status}`)
      return
    }
    this.list = body as unknown as PageList
  }

  /** One press of the page, through its own door; the page reads again after it, as `App` does. */
  async press(change: Record<string, unknown>, ticket: string | null = TICKET): Promise<void> {
    const body = { ...change, ...(this.projectOpen ? { projectPath: this.dir } : {}) }
    const said = await answer('POST', '/api/note', new URLSearchParams(), body, ticket)
    const got = (said?.body ?? {}) as { ok?: boolean; said?: string; error?: string }
    this.pressed = got.ok === true ? { ok: true, said: String(got.said ?? '') } : { ok: false, said: String(got.error ?? `HTTP ${said?.status}`) }
    await this.read()
  }

  /** The person chooses, in the container header, whether resolved notes are shown (the offer `notes/sift.ts` makes). */
  choose(label: string, option: string): void {
    const group = offer(0).find((one) => one.label === label)
    const picked = group?.options.find((one) => one.label === option)
    if (!group || !picked) throw new Error(`Notes offers no ${JSON.stringify(option)} for ${JSON.stringify(label)}`)
    this.chosen = { ...this.chosen, [group.id]: picked.id }
  }

  shown(): Anchored[] {
    if (!this.list) throw new Error(`the page shows no list${this.refused ? `: ${this.refused}` : ''}`)
    return [...this.list.shown, ...this.list.adrift]
  }

  row(words: string): Anchored {
    const found = this.shown().find((one) => one.note.body.startsWith(words))
    if (!found) throw new Error(`the list does not show ${JSON.stringify(words)}; it shows ${JSON.stringify(this.shown().map((one) => one.note.body))}`)
    return found
  }

  /** The footer the host draws, from the page's own `footerItems` over what the page holds now. */
  footer(): { id: string; text?: string; tooltip?: string }[] {
    const list = this.list
    return footerItems({
      scope: list ? { said: list.said, title: null } : null,
      climbs: [],
      shown: list ? list.shown.length : null,
      adrift: list?.adrift.length ?? 0,
      elsewhere: list?.elsewhere ?? 0,
      withdrawn: list?.withdrawn.length ?? 0,
      withdrawnShown: false,
      verified: list?.verified ?? true,
      pointed: null,
      refused: this.pressed && !this.pressed.ok ? this.pressed.said : null,
      busy: false,
    }) as { id: string; text?: string; tooltip?: string }[]
  }

  /** The header's one run, as `App` declares it: a note is written on the passage in front of the reader. */
  header() {
    const scope = this.scope()
    const canWrite = scope.kind !== 'nowhere' && scope.kind !== 'everything'
    return headerItems({ canWrite, composing: false, busy: false })
  }

  /* ---------------------------------------------------------------- the door */

  async call(tool: string, args: Record<string, unknown>): Promise<void> {
    const said = await answer('POST', '/mcp', new URLSearchParams(), { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: tool, arguments: args } }, null)
    const result = (said?.body as { result?: { content?: { text: string }[]; isError?: boolean } } | null)?.result
    this.told = { text: result?.content?.map((one) => one.text).join('\n') ?? '', failed: result?.isError === true }
  }

  async tools(): Promise<string[]> {
    const said = await answer('POST', '/mcp', new URLSearchParams(), { jsonrpc: '2.0', id: 1, method: 'tools/list' }, null)
    return ((said?.body as { result?: { tools?: { name: string }[] } })?.result?.tools ?? []).map((one) => one.name)
  }

  async healthz(projectPath: string | null): Promise<void> {
    const said = await answer('GET', '/healthz', new URLSearchParams(projectPath ? { projectPath } : {}), null, null)
    this.health = (said?.body ?? null) as Record<string, unknown> | null
  }

  async end(): Promise<void> {
    await this.page?.close()
    this.restore()
    await this.host.close()
    rmSync(this.dir, { recursive: true, force: true })
    rmSync(this.outside, { recursive: true, force: true })
  }
}

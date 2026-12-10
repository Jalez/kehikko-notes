import { isAbsolute } from 'node:path'

import { askHost } from 'kehikot-module-protocol/serve'

/**
 * The folders of a project's spaces' own checkouts, as the host says it made them.
 *
 * A space works in its own git worktree, and the host puts that worktree beside the repository,
 * not inside the project's folder — so a note a space writes on the file it is working on names a
 * path outside the project, and the reader in `notes/source.ts` would not open it
 * (Jalez/kehikko#733). The project's folder is the root this app can be reasonably sure it was
 * invited into; a worktree the host itself made for one of that project's spaces is the same
 * invitation, said by the same host.
 *
 * So the folders come from the host (`checkouts.list`, protocol 2.127.0, `checkouts:read`), never
 * from a guess at where worktrees usually sit: a folder the host does not list is not opened. The
 * fence itself is unchanged — each folder is just one more root, realpathed on both sides.
 *
 * Asked by the server before it answers a call about the project (`answer` in `doors.ts`), and kept
 * for `FRESH_MS`, because the reader is synchronous and a read must not wait on the host each time.
 * A host that does not answer leaves what was known: a worktree does not stop being one because the
 * host was busy for a second.
 */

export const FRESH_MS = 15_000

interface Known {
  folders: string[]
  at: number
}

const known = new Map<string, Known>()

/** The checkout folders known for a project, which may be none. Synchronous: what the reader uses. */
export function spaceCheckouts(projectPath: string | null | undefined): string[] {
  if (!projectPath) return []
  return known.get(projectPath)?.folders ?? []
}

/** Keep a project's checkout folders. Only absolute folders are kept. Exported for the tests. */
export function keepCheckouts(projectPath: string, folders: readonly string[], at = Date.now()): void {
  known.set(projectPath, { folders: folders.filter((one) => typeof one === 'string' && isAbsolute(one)), at })
}

/** Forget every project's checkouts. For tests. */
export function forgetCheckouts(): void {
  known.clear()
}

type Ask = (project: string) => Promise<{ ok: true; folders: string[] } | { ok: false }>

/** The host's answer, as folders. */
const fromHost =
  (module: string): Ask =>
  async (project) => {
    const read = await askHost('checkouts.list', {}, { module, project })
    if (!read.ok) return { ok: false }
    return { ok: true, folders: read.data.checkouts.map((one) => one.folder) }
  }

/**
 * Ask the host which checkouts it made for this project's spaces, unless that was asked lately.
 * Never throws; a refusal or no host keeps what was known.
 */
export async function learnCheckouts(
  projectPath: string,
  module: string,
  ask: Ask = fromHost(module),
  now = Date.now(),
): Promise<void> {
  const had = known.get(projectPath)
  if (had && now - had.at < FRESH_MS) return
  try {
    const got = await ask(projectPath)
    keepCheckouts(projectPath, got.ok ? got.folders : had?.folders ?? [], now)
  } catch {
    keepCheckouts(projectPath, had?.folders ?? [], now)
  }
}

import { locationSteps } from './locations.ts'
import { canvasSteps } from './canvas.ts'
import { describe, test } from 'bun:test'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

import { runFeatures } from 'kehikot-module-protocol/testing/gherkin'

import { agentSteps } from './steps-agent.ts'
import { pageSteps } from './steps-page.ts'
import { NotesWorld } from './world.ts'

/**
 * The hand-written features in this folder, run end to end against the real Notes (`world.ts`). Every scenario names
 * the use cases it covers (`docs/use-cases.md`); a use case with none is on `uncovered.json`, with the reason, and that
 * list only shrinks. Fails on a sentence with no definition or more than one, and on a definition no feature uses.
 */
const features = readdirSync(import.meta.dir)
  .filter((name) => name.endsWith('.feature'))
  .sort()
  .map((name) => ({ file: `behaviour/${name}`, text: readFileSync(join(import.meta.dir, name), 'utf8') }))

const known = [...readFileSync(join(import.meta.dir, '..', 'docs', 'use-cases.md'), 'utf8').matchAll(/\*\*(UC-NOTES-\d+)\*\*/g)].map((one) => one[1]!)
const uncovered = Object.keys(JSON.parse(readFileSync(join(import.meta.dir, 'uncovered.json'), 'utf8')) as Record<string, string>)

runFeatures({
  features,
  steps: [...locationSteps, ...canvasSteps, ...pageSteps, ...agentSteps],
  world: async () => new NotesWorld().start(),
  runner: { describe, test },
  useCases: { known, uncovered },
  main: process.env.GITHUB_REF_NAME === 'main',
})

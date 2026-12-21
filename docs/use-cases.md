# What Notes is for

> **Draft for the person to review.** An agent wrote this list from the README, CLAUDE.md, the door (`doors.ts`) and
> the page (`src/app.tsx`); nothing in it has been decided yet. Reword, merge, split or strike a line. Every use case
> gets an end-to-end Gherkin scenario in `behaviour/`, tagged `@UC-NOTES-…`; until a use case has one it is in
> `behaviour/uncovered.json`, with the reason, and that list only shrinks.

The use cases, in the person's words, and the ones an agent has. An id is for good: reword a line freely, never reuse or
rename its id. "Covered" means a scenario walks the use case, not that every word of the line is tested.

## Seeing the notes where I am pointing

- **UC-NOTES-1** With a document open and nothing selected, I see every note on that document.
- **UC-NOTES-2** On one page of a document, I see the notes on that page, and how many more are elsewhere in the document.
- **UC-NOTES-3** With a passage selected, I see the notes on that passage, and how many more are on the rest of the document.
- **UC-NOTES-4** From a narrowed list I can climb back out in the footer: all of the document, every note in the project, or back to following where I am reading.
- **UC-NOTES-5** The footer says, in a few words, how many notes are here, how many are adrift, how many are outside my selection and how many preamble comments are hidden.
- **UC-NOTES-6** Resolved notes are out of the list until I choose to show them.
- **UC-NOTES-7** Comments from a document's preamble, lifted by an older rule, are counted and hidden until I choose to show them.
- **UC-NOTES-8** With no project open, nothing can be written, and I am told to open a project on the canvas.

## Writing notes

- **UC-NOTES-9** I write a note on the passage I selected; it is kept with the words I selected and says I wrote it.
- **UC-NOTES-10** New note is refused, with the reason, when I am not pointing at a document.
- **UC-NOTES-11** I reply to a note, resolve it when it is dealt with, and reopen it.
- **UC-NOTES-12** I can rewrite or remove a note I typed; a note lifted out of the document cannot be, and I am told where to change it instead.
- **UC-NOTES-13** A write that did not come from the Notes page itself is refused, and nothing is stored.

## Anchors that rot are reported, never fixed behind my back

- **UC-NOTES-14** When the document is edited above a note, the note says it MOVED and how far, and its record is not changed.
- **UC-NOTES-15** When a note's passage is gone, the note is ADRIFT: still shown, with the words it was written about, at every scope.
- **UC-NOTES-16** Re-anchoring a note onto where its passage is now is a press or a call somebody makes; after it, the note holds again.
- **UC-NOTES-17** A note on a document Notes may not open is UNCHECKED, and says it shows the words it was written about, not what is there now.

## The author's own annotations

- **UC-NOTES-18** The `\todo{}`-style macros and `%` comments an author leaves in a `.tex` file show up as notes on that file, once each, marked as coming from the source.
- **UC-NOTES-19** An annotation taken out of the file is kept and marked gone from the source, with what was said about it.
- **UC-NOTES-20** An agent can ask Notes to read a document again now, after editing it.

## What an agent does at the door

- **UC-NOTES-21** An agent reads the notes on a document, a page of it or a passage — the same list the container shows — each with whether its anchor still holds.
- **UC-NOTES-22** An agent writes a note by quoting the words; Notes finds them and anchors the note there, and says so when the words are not there or are there more than once.
- **UC-NOTES-23** An agent replies to, resolves and reopens notes, and each is marked as written over MCP under the agent's name.
- **UC-NOTES-24** An agent cannot delete or rewrite a note: the door has no tool for it.
- **UC-NOTES-25** A call that does not say which project or which document is refused, with the argument to send.

## Notes belong to the project

- **UC-NOTES-26** A project's notes are kept inside it, under `.kehikot/`, naming each document relative to the project.
- **UC-NOTES-27** A folder Kehikot does not hold as a project is refused, and nothing is read or written there.
- **UC-NOTES-28** When a project's folder moved, a call with the old folder is followed to the new one and says so.
- **UC-NOTES-29** Notes on files in the worktrees Kehikot made for the project's spaces are checked like notes on the project's own files.
- **UC-NOTES-30** The health check says where notes live and, given a project, how many it has.
- **UC-NOTES-36** Notes reads and writes nothing outside the project, for the page or an agent: a document named with `..` out of the project is refused, one reached through a symlink out of it is never opened, and a `.kehikot` that leads out of it is refused.

## On the canvas

- **UC-NOTES-31** Pressing a note points the canvas at its passage; an adrift note is opened in the list instead, never pointed at.
- **UC-NOTES-32** I choose whether the list follows the documents shown in front of me on the canvas or shows all of them.
- **UC-NOTES-33** With parts of the epic ticked, the list narrows to the notes in their documents.
- **UC-NOTES-34** When the Notes server restarts, the page waits and comes back on its own instead of showing an error.
- **UC-NOTES-35** The page fits a narrow or short container: no sideways scrolling, and a long note can still be read whole.

## Running the scenarios

Run `bun run test` after installing the locked dependencies. The canvas scenarios run the Notes page in headless Chrome through Playwright Core. Set `CHROME_PATH` when Chrome or Chromium lives outside its usual macOS or Linux location. Missing browser support fails the run.

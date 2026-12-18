Feature: What an agent does at the door
  Six tools: read the notes on the same ladder the container uses, write one, reply, resolve, re-anchor, and read a
  document's own annotations again. There is no tool that deletes or rewrites a note, and a call that does not say
  where is refused with the argument to send.

  Background:
    Given the document "main.tex" reads "The cat sat on the mat. The dog ran to the park. The dog ran again."
    And the person wrote "Which cat?" on "The cat sat" on page 1 of "main.tex"
    And the person wrote "Which park?" on "the park" on page 2 of "main.tex"

  @UC-NOTES-21
  Scenario: An agent reads the notes on a document, a page and a passage
    When the agent reads the notes on "main.tex"
    Then the agent reads "Every note on"
    And the agent reads "Which cat?"
    And the agent reads "Which park?"
    When the agent reads the notes on page 2 of "main.tex"
    Then the agent reads "Which park?"
    But the agent does not read "Which cat?"
    And the agent reads "1 more note is on this document outside what you asked about."
    When the agent reads the notes on "The cat sat on the mat" in "main.tex"
    Then the agent reads "Which cat?"
    But the agent does not read "Which park?"

  @UC-NOTES-22
  Scenario: A quote found once anchors the note there
    When the agent notes "Too short." on "main.tex", quoting "on the mat"
    Then the agent reads "Noted against"
    And the agent reads "bytes"
    And the note "Too short." quotes "on the mat"
    And the note "Too short." holds where "on the mat" is

  @UC-NOTES-22
  Scenario: A quote that is there twice, or not at all, files the note against the document and says why
    When the agent notes "Repeated." on "main.tex", quoting "The dog ran"
    Then the agent reads "The quoted words are in the document 2 times"
    When the agent notes "Missing." on "main.tex", quoting "a horse"
    Then the agent reads "The quoted words are not in the document as it is now"

  @UC-NOTES-23
  Scenario: An agent replies, resolves and reopens, under its own name and over MCP
    When the agent replies "Siamese." to "Which cat?"
    Then the agent reads "Replied to"
    When the agent resolves "Which cat?"
    Then the agent reads "Resolved"
    When the agent reads the notes on "main.tex"
    Then the agent does not read "Which cat?"
    When the agent reads the notes on "main.tex", resolved ones too
    Then the agent reads "resolved by Claude"
    And the agent reads "↳ Claude, over MCP: Siamese."
    When the agent reopens "Which cat?"
    Then the agent reads "Reopened"

  @UC-NOTES-24
  Scenario: The door has no tool to delete or rewrite a note
    When the agent lists the tools
    Then the tools are "notes, add_note, reply_to_note, resolve_note, reanchor_note, read_source_notes"

  @UC-NOTES-25
  Scenario: A call that does not say which project or which document is refused with what to send
    When the agent reads the notes on "main.tex" without naming the project
    Then the agent is refused with "That did not say which project"
    And the agent is refused with "Send the absolute directory of the project"
    When the agent reads the notes in the project without naming a document
    Then the agent is refused with "give path, or everything: true"

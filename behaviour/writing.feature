Feature: Writing notes on the page
  The page writes through its own door with the ticket printed into it. A note on a passage keeps the words that were
  selected, and every change says what it did or why it did nothing.

  Background:
    Given the document "main.tex" reads "The cat sat on the mat. The dog ran to the park."

  @UC-NOTES-9
  Scenario: A note on the selected passage keeps the words and says who wrote it
    When the person selects "the mat" in "main.tex"
    And the person writes "Which mat?"
    Then the person is told "Noted against"
    And the list shows "Which mat?"
    And the note "Which mat?" quotes "the mat"
    And the note "Which mat?" is by "the owner, on this app’s own page"
    And the note "Which mat?" is shown as "anchored"

  @UC-NOTES-10
  Scenario: New note is refused, with the reason, until a document is pointed at
    When the person has nothing open
    Then New note is refused with "A note is written on the passage the reader is on: point at one in a document first."
    When the person has "main.tex" open
    Then New note can be pressed

  @UC-NOTES-8
  Scenario: With no project open nothing is written, and the person is told why
    When the person has no project open
    And the person selects "the mat" in "main.tex"
    And the person writes "Which mat?"
    Then the person is told "Nothing has said which project this is"
    And the person is told "Open a project on this canvas"
    And no note says "Which mat?"

  @UC-NOTES-11
  Scenario: A reply, a resolution and a reopening are each recorded
    Given the person wrote "Which mat?" on "the mat" in "main.tex"
    When the person replies "The red one." to "Which mat?"
    Then the note "Which mat?" has the reply "The red one."
    When the person resolves "Which mat?"
    Then the person is told "Resolved"
    And the list does not show "Which mat?"
    When the person resolves "Which mat?"
    Then the person is told "was already resolved"
    When the person reopens "Which mat?"
    Then the person is told "Reopened"
    And the list shows "Which mat?"

  @UC-NOTES-12
  Scenario: A note the person typed can be rewritten and removed
    Given the person wrote "Which mat?" on "the mat" in "main.tex"
    And the person wrote "Which dog?" on "The dog" in "main.tex"
    And the person has "main.tex" open
    When the person rewrites "Which mat?" as "Which rug?"
    Then the list shows "Which rug?"
    And the list does not show "Which mat?"
    When the person removes "Which dog?"
    Then the person is told "for good"
    And no note says "Which dog?"

  @UC-NOTES-12 @UC-NOTES-18
  Scenario: A note lifted out of the document is neither rewritten nor removed here
    Given the document "chapter.tex" reads "Cats sit. \todo{Cite the cat survey} Dogs run."
    And the person has "chapter.tex" open
    When the person rewrites "Cite the cat survey" as "Cite nothing"
    Then the person is told "was lifted out of the document itself, so it cannot be rewritten here"
    And the person is told "Edit the annotation in the document"
    When the person removes "Cite the cat survey"
    Then the person is told "cannot be removed here"
    And the list shows "Cite the cat survey"

  @UC-NOTES-13
  Scenario: A write that did not come from the Notes page is refused, and nothing is stored
    When something other than the Notes page writes "Delete the chapter" on "main.tex"
    Then the person is told "did not come from this app’s own page"
    And no note says "Delete the chapter"

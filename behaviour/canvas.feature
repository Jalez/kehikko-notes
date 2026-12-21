Feature: Reading Notes on the canvas
  Background:
    Given the document "main.tex" reads "The cat sat. The dog ran."
    And the person wrote "Cat note" on "The cat sat" on page 1 of "main.tex"
    And the person wrote "Dog note" on "The dog ran" on page 2 of "main.tex"
    And the document ".kehikot/paper/animals/other.tex" reads "A fish swims."
    And the person wrote "Fish note" on "A fish" on page 1 of ".kehikot/paper/animals/other.tex"

  @UC-NOTES-4
  Scenario: Climb back out from the page and return
    When I open Notes with in-page controls
    Then the canvas lists "Cat note"
    When I press the in-page action "document"
    Then the canvas lists "Cat note, Dog note"
    When I press the in-page action "everything"
    Then the canvas lists "Cat note, Dog note, Fish note"
    When I press the in-page action "follow"
    Then the canvas lists "Cat note"

  @UC-NOTES-4
  Scenario: The host lets me widen the list and return
    When I open Notes on page one
    Then the footer offers the document action

    When I press the footer action "document"
    Then the canvas lists "Cat note, Dog note"
    When I press the footer action "everything"
    Then the canvas lists "Cat note, Dog note, Fish note"
    When I press the footer action "follow"
    Then the canvas lists "Cat note"

  @UC-NOTES-31
  Scenario: A lost passage cannot take the reader away
    Given someone edits "main.tex" to read "The cat sat."
    When I open Notes on page one
    And I press the row "Cat note"
    Then the canvas receives the passage "The cat sat"
    When I press the row "Dog note"
    Then the adrift row opens without another passage

  @UC-NOTES-32
  Scenario: Choose whether to follow the selected container
    When I open Notes on page one
    And I select the other document container
    Then the canvas lists "Fish note"
    When I turn off following selected containers
    Then the canvas lists "Cat note"

  @UC-NOTES-33
  Scenario: A picked part leads the reader
    When I open Notes on page one
    And I tick the part containing only the other document
    Then the canvas lists "Fish note"

  @UC-NOTES-34
  Scenario: A brief server outage recovers without a manual retry
    When I open Notes on page one
    And the server misses the next read as I change pages
    Then the canvas lists "Dog note"
    And a fresh request succeeded without a server error cover

  @UC-NOTES-35
  Scenario: Read a long note in small containers
    Given I add a long note
    When I open Notes on page one
    Then the long note opens in full without horizontal overflow

  @UC-NOTES-7
  Scenario: An older preamble annotation can still be read
    Given a source comment was lifted before it became preamble
    When I open Notes on page one
    Then one preamble comment is hidden
    When I show preamble comments
    Then the canvas lists "Cat note, Legacy build comment"

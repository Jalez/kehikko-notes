Feature: Seeing the notes where I am pointing
  The list narrows as the reader narrows — a whole document, one page of it, one passage — and always says what it
  narrowed away, in the footer the host draws.

  Background:
    Given the document "main.tex" reads "The cat sat on the mat. The dog ran to the park. The end is near."
    And the person wrote "Which cat?" on "The cat sat" on page 1 of "main.tex"
    And the person wrote "Which park?" on "the park" on page 2 of "main.tex"

  @UC-NOTES-1 @UC-NOTES-5
  Scenario: A document open with nothing selected shows every note on it
    When the person has "main.tex" open
    Then the list shows "Which cat?"
    And the list shows "Which park?"
    And the footer says "2 notes"

  @UC-NOTES-2 @UC-NOTES-5
  Scenario: One page shows that page's notes, and counts the rest
    When the person is on page 2 of "main.tex"
    Then the list shows "Which park?"
    But the list does not show "Which cat?"
    And the footer says "1 note · 1 outside"

  @UC-NOTES-3 @UC-NOTES-5
  Scenario: A selected passage shows the notes on it, and counts the rest
    When the person selects "The cat sat on the mat" on page 1 of "main.tex"
    Then the list shows "Which cat?"
    But the list does not show "Which park?"
    And the footer says "1 note · 1 outside"

  @UC-NOTES-3
  Scenario: A passage with no note on it says how many are elsewhere
    When the person selects "The end is near" on page 2 of "main.tex"
    Then the list shows no note
    And the footer says "0 notes · 2 outside"

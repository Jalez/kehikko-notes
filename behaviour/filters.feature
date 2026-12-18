Feature: Resolved notes are put away until I ask for them
  The page offers the host a "resolved notes" filter, Hidden or Shown, and reads the person's choice back. A resolved
  note is kept; it is one choice from being read again.

  @UC-NOTES-6
  Scenario: A resolved note leaves the list, and comes back when resolved notes are shown
    Given the document "main.tex" reads "The cat sat on the mat."
    And the person wrote "Which cat?" on "The cat sat" in "main.tex"
    And the person wrote "Which mat?" on "the mat" in "main.tex"
    And the person has "main.tex" open
    When the person resolves "Which cat?"
    Then the list shows "Which mat?"
    But the list does not show "Which cat?"
    When the person shows resolved notes
    Then the list shows "Which cat?"
    And the list shows "Which mat?"

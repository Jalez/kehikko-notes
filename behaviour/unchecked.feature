Feature: A document Notes may not open
  Notes opens a document only to check an anchor, and only inside the project (or NOTES_ROOTS). A note on any other
  document is kept with its words and marked unchecked: Notes has no opinion about it, and says so.

  @UC-NOTES-17
  Scenario: A note on a document Notes may not open is unchecked, and says so
    Given a document outside the project, "elsewhere.tex", reads "Words nobody invited Notes to read."
    When the agent notes "Is this right?" on "elsewhere.tex" outside the project, quoting "nobody invited"
    Then the agent reads "could not read"
    And the agent reads "The note is kept with its quote, unchecked"
    When the agent reads every note in the project
    Then the agent reads "[UNCHECKED]"
    And the agent reads "This app could not open any of these documents"

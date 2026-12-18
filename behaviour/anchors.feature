Feature: Anchors that rot are reported, never fixed behind anybody's back
  A note keeps the words as well as the offsets, and every read compares them with the file. Nothing is re-anchored
  until somebody asks for it.

  Background:
    Given the document "main.tex" reads "The cat sat on the mat. The dog ran to the park."
    And the person wrote "Which park?" on "the park" in "main.tex"

  @UC-NOTES-14
  Scenario: An edit above a note makes it moved, and its record is not changed
    When someone edits "main.tex" to read "A new first line. The cat sat on the mat. The dog ran to the park."
    And the person has "main.tex" open
    Then the note "Which park?" is shown as "moved"
    And the note "Which park?" still records bytes 39–47
    When the agent reads the notes on "main.tex"
    Then the agent reads "[MOVED]"

  @UC-NOTES-15
  Scenario: A passage that is gone makes the note adrift, shown with its words at every scope
    When someone edits "main.tex" to read "The cat sat on the mat. The dog stayed at home."
    And the person selects "The cat sat" in "main.tex"
    Then the list shows "Which park?"
    And the note "Which park?" is shown as "adrift"
    And the note "Which park?" quotes "the park"
    And the footer says "0 notes · 1 adrift"
    When the agent reads the notes on "main.tex"
    Then the agent reads "[ADRIFT]"
    And the agent reads "quoting: “the park”"

  @UC-NOTES-16
  Scenario: The person re-anchors a moved note, and it holds again
    Given someone edits "main.tex" to read "A new first line. The cat sat on the mat. The dog ran to the park."
    When the person re-anchors "Which park?" onto "the park"
    Then the person is told "Re-anchored"
    When the person has "main.tex" open
    Then the note "Which park?" is shown as "anchored"

  @UC-NOTES-16 @UC-NOTES-23
  Scenario: An agent re-anchors a moved note
    Given someone edits "main.tex" to read "A new first line. The cat sat on the mat. The dog ran to the park."
    When the agent re-anchors "Which park?" onto "the park"
    Then the agent reads "Re-anchored"
    When the agent reads the notes on "main.tex"
    Then the agent does not read "[MOVED]"

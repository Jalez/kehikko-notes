Feature: The author's own annotations
  The `\todo{}`-style macros and `%` comments an author leaves in a .tex file are lifted into notes on it, once each,
  whenever somebody looks at that file. Nothing is ever deleted: an annotation that leaves the file is marked gone.

  Background:
    Given the document "chapter.tex" reads "Cats sit. \todo{Cite the cat survey} Dogs run."

  @UC-NOTES-18
  Scenario: An annotation in the file shows up as a note from the source, once
    When the person has "chapter.tex" open
    Then the list shows "Cite the cat survey"
    And the note "Cite the cat survey" is by "the author, in the source"
    When the person has "chapter.tex" open
    Then the list shows "Cite the cat survey" once
    When the agent reads the notes on "chapter.tex"
    Then the agent reads "[from the source macro]"

  @UC-NOTES-19
  Scenario: An annotation taken out of the file is kept, marked gone, with its reply
    Given the person has "chapter.tex" open
    And the person replies "Smith 2020." to "Cite the cat survey"
    When someone edits "chapter.tex" to read "Cats sit, as Smith showed. Dogs run."
    And the person has "chapter.tex" open
    Then the list shows "Cite the cat survey"
    And the note "Cite the cat survey" has the reply "Smith 2020."
    When the agent reads the notes on "chapter.tex"
    Then the agent reads "[GONE FROM SOURCE]"

  @UC-NOTES-20
  Scenario: An agent has a document read again now
    Given the agent reads the notes on "chapter.tex"
    When someone edits "chapter.tex" to read "Cats sit. \todo{Cite the cat survey} Dogs run. \todo{Add a figure}"
    And the agent asks Notes to read "chapter.tex" again
    Then the agent reads "Add a figure"
    And the agent reads "Cite the cat survey"

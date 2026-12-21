Feature: Documents after moving or checking out a project
  @UC-NOTES-28
  Scenario: An old path follows the project
    Given the document "main.tex" reads "The cat sat."
    And the person wrote "Cat note" on "The cat sat" on page 1 of "main.tex"
    When I read from the former project path
    Then I see the note and both paths in the move notice

  @UC-NOTES-29
  Scenario: Check an anchor inside a registered worktree
    Given the host lists a checkout containing a chapter
    When I annotate its first sentence
    Then the checkout note has an exact anchor

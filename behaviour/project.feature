Feature: Notes belong to the project
  A project's notes are kept inside it and name each document relative to it. Which folder is a project is Kehikot's
  to say; a folder it does not hold is refused.

  @UC-NOTES-26
  Scenario: A note is kept inside the project, naming its document relative to it
    Given the document "chapters/intro.tex" reads "In the beginning."
    When the person selects "In the beginning" in "chapters/intro.tex"
    And the person writes "Too grand."
    Then the project keeps its notes in ".kehikot/notes/notes.json"
    And the kept note "Too grand." names its document "chapters/intro.tex"

  @UC-NOTES-27
  Scenario: A folder Kehikot does not hold as a project is refused, and nothing is written there
    Given a document outside the project, "main.tex", reads "Somebody else's words."
    When the agent notes "Hello." on "main.tex" in a folder Kehikot does not hold
    Then the agent is refused with "is not a project open in Kehikot"
    And nothing is written in that folder

  @UC-NOTES-30
  Scenario: The health check says where notes live, and counts a project's notes
    Given the document "main.tex" reads "The cat sat on the mat."
    And the person wrote "Which cat?" on "The cat sat" in "main.tex"
    When the health check is asked about no project
    Then the health check says notes live at "<project>/.kehikot/notes/notes.json"
    When the health check is asked about the project
    Then the health check counts 1 note

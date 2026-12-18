Feature: Notes reads and writes nothing outside the project
  Notes keeps a project's notes inside it and opens a document only inside it. A document named with ".." out of the
  project is refused, one reached through a symlink out of it is never opened, and a .kehikot that leads out of it is
  refused — whether the page or an agent asks. Many notes go into the store and come back out naming the same
  documents. "ELSEWHERE" is a folder beside the project that no project holds.

  Background:
    Given a document outside the project, "secret.tex", reads "Something in another project. \todo{The other project's secret}"

  @UC-NOTES-36
  Scenario Outline: The person cannot write a note on a document that climbs out of the project
    When the person writes "A look over the fence." on the path "<path>"
    Then the person is told "climbs out of the project"
    And the project keeps no notes
    And nothing is written in the folder outside

    Examples:
      | path                                 |
      | ../ELSEWHERE/secret.tex              |
      | ../../ELSEWHERE/secret.tex           |
      | chapters/../../ELSEWHERE/secret.tex  |
      | ./../ELSEWHERE/secret.tex            |
      | ..                                   |

  @UC-NOTES-36
  Scenario Outline: An agent cannot write a note on a document that climbs out of the project
    When the agent notes "A look over the fence." on the path "<path>", quoting "Something"
    Then the agent is refused with "climbs out of the project"
    And the project keeps no notes
    And nothing is written in the folder outside

    Examples:
      | path                                 |
      | ../ELSEWHERE/secret.tex              |
      | chapters/../../ELSEWHERE/secret.tex  |
      | ./../ELSEWHERE/secret.tex            |

  @UC-NOTES-36 @UC-NOTES-17
  Scenario: A note kept by hand on a path that climbs out is shown as written, and its document is never opened
    Given the project's store, written by hand, keeps "Hand-edited." on "../ELSEWHERE/secret.tex", quoting "Something"
    When the agent reads every note in the project
    Then the agent reads "Hand-edited."
    And the agent reads "../ELSEWHERE/secret.tex"
    And the agent reads "[UNCHECKED]"
    And the agent does not read the folder outside

  @UC-NOTES-36 @UC-NOTES-17
  Scenario Outline: A document reached through a symlink out of the project is never opened for an agent
    Given "<link>" in the project links to "<target>" outside it
    When the agent notes "Through the link." on "<doc>", quoting "Something"
    Then the agent reads "could not read"
    And the agent reads "The note is kept with its quote, unchecked"
    When the agent reads the notes on "<doc>"
    Then the agent reads "[UNCHECKED]"
    And the agent does not read "The other project's secret"
    When the agent asks Notes to read "<doc>" again
    Then the agent is refused with "could not open"
    And the agent does not read "The other project's secret"

    Examples:
      | link      | target     | doc              |
      | away      | .          | away/secret.tex  |
      | other.tex | secret.tex | other.tex        |

  @UC-NOTES-36 @UC-NOTES-17
  Scenario Outline: A document reached through a symlink out of the project is never opened for the page
    Given "<link>" in the project links to "<target>" outside it
    When the person selects "Something" in "<doc>"
    And the person writes "Through the link."
    Then the note "Through the link." is shown as "unchecked"
    And the list does not show "The other project's secret"
    And the kept note "Through the link." names its document "<doc>"

    Examples:
      | link      | target     | doc              |
      | away      | .          | away/secret.tex  |
      | other.tex | secret.tex | other.tex        |

  @UC-NOTES-36
  Scenario Outline: A .kehikot that leads out of the project is refused, and nothing is written through it
    Given the document "chapters/intro.tex" reads "A first paragraph about the bridge."
    And "<link>" in the project links to "<target>" outside it
    When the person selects "A first paragraph" in "chapters/intro.tex"
    And the person writes "Too grand."
    Then the person is told "outside the project it claims to be inside"
    When the agent notes "Too grand." on "chapters/intro.tex", quoting "A first paragraph"
    Then the agent is refused with "outside the project it claims to be inside"
    And nothing is written in the folder outside

    Examples:
      | link                       | target     |
      | .kehikot                   | .          |
      | .kehikot/notes             | .          |
      | .kehikot/notes/notes.json  | notes.json |

  @UC-NOTES-36
  Scenario: The notes of another project behind a .kehikot symlink are never read
    Given the folder outside holds another project's note "Their private thought."
    And ".kehikot" in the project links to "." outside it
    When the agent reads every note in the project
    Then the agent reads "outside the project it claims to be inside"
    And the agent does not read "Their private thought."

  @UC-NOTES-26
  Scenario: Many notes kept by an older Notes come back naming the same documents after a write
    Given the person wrote 40 notes across "chapters/one.tex", "chapters/two.tex" and "main.tex"
    And an older Notes kept every note's document as an absolute path
    Then every one of the 40 notes is shown anchored
    When the person resolves "Note 1."
    And the person reopens "Note 1."
    Then the project keeps 40 notes, each naming its document relative to the project
    And every one of the 40 notes is shown anchored, on the document it was written on

Feature: Routed overlay ownership

  Scenario Outline: Room status replaces Game Actions and returns focus in <motion> mode
    Given the browser uses "<motion>" motion
    And a member opens a mocked active room
    When the member opens Room status from Game Actions
    Then browser Back closes Room status to the game and restores focus
    When the member opens Room status from Game Actions
    Then Escape closes Room status to the game and restores focus
    When the member opens Room status from Game Actions
    Then choosing Home leaves Room status before opening Home

    Examples:
      | motion        |
      | no-preference |
      | reduce        |

  Scenario Outline: Default league changes are saved after the task closes in <motion> mode
    Given the browser uses "<motion>" motion
    And the user opens a league settings fixture
    When the user opens Set Default Leagues by keyboard
    Then browser Back cancels the draft and restores focus to Set Default Leagues
    When the user opens Set Default Leagues by keyboard
    Then Escape cancels the draft and restores focus to Set Default Leagues
    When the user opens Set Default Leagues by keyboard
    Then saving the draft closes the task and updates the focused settings row

    Examples:
      | motion        |
      | no-preference |
      | reduce        |

  Scenario: A league overlay URL opened without its owner offers safe recovery
    Given the user opens a league settings fixture
    When the user opens Set Default Leagues by keyboard
    Then opening the overlay URL in a fresh tab offers recovery to Home

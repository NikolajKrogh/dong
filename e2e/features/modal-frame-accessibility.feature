Feature: Self-contained modal accessibility

  Scenario Outline: Start Game and History support keyboard dismissal in <theme> mode
    Given a long local game history in "<theme>" mode
    Then Start Game opens in "<theme>" mode and restores focus by keyboard
    And Game Details has a named keyboard-scrollable region and restores focus

    Examples:
      | theme |
      | light |
      | dark  |

  Scenario: Friend confirmation focuses the safe action and returns to More actions
    Given Alice is in the signed-in user's friends list
    When the user opens the Unfriend confirmation by keyboard
    Then the confirmation contains keyboard focus until Escape returns it to More actions

  Scenario: Match schedule pickers open and restore focus through the keyboard
    Given a long local game history in "dark" mode
    When the user opens the match schedule controls
    Then the date and time pickers focus their Close buttons and return to their openers

  Scenario Outline: Start Game keeps its opening and dismissal callbacks in <motion> mode
    Given a long local game history in "light" mode
    And the browser uses "<motion>" motion and records modal transitions
    Then Start Game uses the preference and opens local setup after dismissal

    Examples:
      | motion        |
      | no-preference |
      | reduce        |

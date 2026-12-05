Feature: Game Actions sheet anchors

  Scenario Outline: Switching panels keeps the sheet controls in place
    Given the browser prefers "<motion>" motion for the game actions sheet
    And a solo game has a controlled notification service
    Then the Game Actions sheet keeps its anchors while navigating with the keyboard

    Examples:
      | motion        |
      | no-preference |
      | reduce        |

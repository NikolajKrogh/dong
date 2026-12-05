Feature: Game Actions trigger

  Scenario Outline: Game Actions opens and closes by keyboard in <theme> mode
    Given a "<theme>" game with "<motion>" motion preference
    Then the Game Actions trigger opens and closes the sheet by keyboard
    And the End Game action still opens its confirmation

    Examples:
      | theme | motion        |
      | light | no-preference |
      | dark  | reduce        |

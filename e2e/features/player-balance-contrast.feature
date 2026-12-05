Feature: Live player debt badge contrast

  Scenario Outline: Debt remains readable in the <theme> theme
    Given a player owes three drinks in a "<theme>" game
    Then the live debt badge meets contrast in the "<theme>" theme and keeps the drink controls usable

    Examples:
      | theme |
      | light |
      | dark  |

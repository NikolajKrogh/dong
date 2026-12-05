Feature: Match quick actions tabs

  Scenario: Keyboard navigation selects the associated match panel
    Given a solo game with saved match statistics
    When the user opens quick actions for "m2"
    Then the named quick actions tabs switch panels with the keyboard

  Scenario: Overview is directly available when there are no statistics
    Given a solo game with manual and provider scores
    When the user opens quick actions for "m1"
    Then quick actions displays an Overview section without tabs
    And the manual score can be edited in the Overview section
    When the user closes quick actions and opens them for "m2"
    Then quick actions displays an Overview section without tabs
    And provider scores show without manual score controls

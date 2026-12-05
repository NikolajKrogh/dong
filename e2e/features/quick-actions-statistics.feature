Feature: Readable Quick Actions statistics

  Scenario: Full match statistics have a text equivalent in reading order
    Given a solo game with saved match statistics
    When the user opens quick actions for "m2"
    Then Quick Actions exposes full team statistics as readable text

  Scenario: Partial match statistics remain readable at larger text sizes
    Given a compact solo game with partial match statistics
    When the user opens quick actions for "m2"
    Then Quick Actions exposes partial statistics at increased text size

  Scenario: Provider scores remain available when statistics are missing
    Given a solo game with manual and provider scores
    When the user opens quick actions for "m2"
    Then quick actions displays an Overview section without tabs
    And provider scores show without manual score controls
    And Quick Actions says match statistics are unavailable

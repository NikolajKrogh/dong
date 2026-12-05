Feature: Manual score controls

  Scenario: Keyboard editing announces manual scores and provider scores stay read-only
    Given a solo game with manual and provider scores
    When the user opens quick actions for "m1"
    Then keyboard score controls update and announce the manual score
    When the user closes quick actions and opens them for "m2"
    Then provider scores show without manual score controls

  Scenario: Reduced motion preserves manual score controls and feedback
    Given the browser uses "reduce" motion
    And a solo game with manual and provider scores
    When the user opens quick actions for "m1"
    Then keyboard score controls update and announce the manual score

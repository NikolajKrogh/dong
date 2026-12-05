Feature: Editable automatic assignments use the shared setup controls

  Scenario: A host starts directly with their own latest picks
    Given a host is editing an automatic room with editable assignments
    When the host selects their own picks
    Then the host starts directly with the latest picks

  Scenario Outline: A host changes randomized matches and starts with the exact selection in <theme> mode
    Given a host is editing an automatic room with editable assignments in <theme> mode
    Then generation and review are shown as one automatic workflow
    When the host adjusts a collapsed player's count and restores the default
    And the host randomizes and edits the full match pool in both views
    Then starting preserves the edited automatic selections

    Examples:
      | theme |
      | light |
      | dark  |

  Scenario: A host changes running assignments without randomizing again
    Given a host is editing an automatic room with editable assignments
    When the host randomizes and edits the full match pool in both views
    And the host starts and edits the running automatic game
    Then saving preserves the edited running selections

  Scenario Outline: Assignment requests give feedback and stay retryable in <theme> mode
    Given a host is editing an automatic room with editable assignments in <theme> mode
    When the host retries a delayed assignment preview
    And the host starts and edits the running automatic game
    Then a delayed assignment save can be retried without losing the draft

    Examples:
      | theme |
      | light |
      | dark  |

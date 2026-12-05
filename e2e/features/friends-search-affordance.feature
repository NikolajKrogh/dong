Feature: Friends search affordance

  Scenario Outline: Find friends uses a navigation link and labeled search controls in <theme> mode
    Given the Friends Requests tab is open for a signed-in account in <theme> mode
    When the user follows Find friends with the keyboard
    Then the Friends search controls should fit the viewport in <theme> mode
    When the user submits a username with the keyboard
    Then the matching friend should be shown
    When the user clears and submits another username with the Search button
    Then the other matching friend should be shown
    When the user presses the "Back" button
    Then Friends should return to the Requests tab

    Examples:
      | theme |
      | light |
      | dark  |

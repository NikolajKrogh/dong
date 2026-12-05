Feature: Guest Room tab navigation

    Scenario: Keyboard selection preserves the guest view and browser history
        Given the guest room service is mocked in player-picked mode
        And the guest room app is running on web
        When the user opens the guest join flow
        And the guest joins the mocked room as "Casey"
        Then the guest tabs follow the shared keyboard contract

@isolated-auth
Feature: Account Authentication

  Background:
    Given the account auth flow is available

  Scenario: New user confirms sign-up and chooses a username
    When a new user signs up
    Then the confirmation form should be visible
    When the user confirms their account with the verification code
    Then the user should be routed to display-name onboarding
    When the user saves their username
    Then the new account should be visible in settings

  Scenario: Returning user signs in and can sign out
    When a returning user signs in from settings
    Then the account should be restored in settings
    When the returning user signs out
    Then settings should remain signed out after reload

  Scenario: User can request a password reset
    When the user requests a password reset
    Then the reset confirmation should be visible

  Scenario: User completes password recovery and returns to sign in
    When the user requests a password reset
    And the user opens a recovery link
    And the user submits a new password
    Then the user should return to sign in and use their new password

  Scenario: Signed-out hosting redirects through auth and returns Home
    When a signed-out user opens the owner gate
    And the user submits their sign-in credentials
    Then the app should return to the signed-in Home screen

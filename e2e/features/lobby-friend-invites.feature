Feature: Lobby friend invites
  Scenario: A friend switches to the host's lobby from a Home invite
    Given the host room service is mocked
    And a signed-in host is on the home screen
    When the host taps the Create Room button
    Then the host is navigated to the lobby screen
    When the host invites a friend who is already in another room
    Then the friend can stay, then leave and join from the Home invite
    And the host sees the friend in the room

Feature: Recovery actions

  Background:
    Given the app is running on web

  Scenario Outline: Signed-out social links carry their intended destination into sign-in
    When the user opens recovery route "<path>"
    Then the "Retry" button should be hidden
    When the user follows the Sign in link
    Then sign-in should preserve the recovery destination "<path>"

    Examples:
      | path                                                                              |
      | /friends?tab=requests                                                             |
      | /history-comparison/00000000-0000-4000-8000-000000000001?returnTo=%2Ffriends          |

  Scenario Outline: Unavailable links offer a route back Home
    When the user opens recovery route "<path>"
    Then the "Retry" button should be hidden
    When the user presses the "<action>" button
    Then recovery should return the user Home

    Examples:
      | path                                                  | action       |
      | /goalNotification?deliveryId=invalid                  | Back to DONG |
      | /taskOverlay?overlayId=unavailable&parent=%2Fhistory    | Home         |

  Scenario: A goal alert can retry a temporary outage before showing it has expired
    Given the goal alert service is temporarily unavailable
    When the user opens recovery route "/goalNotification?deliveryId=00000000-0000-4000-8000-000000000001"
    And the user presses the "Retry" button
    Then the goal alert should report that its game is unavailable
    And the "Retry" button should be hidden
    When the user presses the "Back to DONG" button
    Then recovery should return the user Home

Feature: Responsive guest room layout

    Scenario Outline: Guest tabs remain usable with a full pool and long names
        Given a guest layout fixture at <width> pixels in "<theme>" theme
        And the guest room app is running on web
        When the user opens the guest join flow
        And the guest joins the mocked room as "Casey"
        Then the guest lobby summary should be visible
        And both guest tabs fit the viewport and support keyboard navigation

        Examples:
            | width | theme |
            | 320   | light |
            | 320   | dark  |
            | 390   | light |
            | 390   | dark  |
            | 768   | light |
            | 768   | dark  |
            | 1280  | light |
            | 1280  | dark  |

    Scenario Outline: Pending guest picks stay readable and reconcile after the response
        Given a guest layout fixture at 320 pixels in "<theme>" theme
        And the guest room app is running on web
        When the user opens the guest join flow
        And the guest joins the mocked room as "Casey"
        Then a delayed guest pick stays readable until it succeeds
        And a delayed guest pick stays readable until it fails

        Examples:
            | theme |
            | light |
            | dark  |

    Scenario Outline: A common-only guest has a zero additional target in both tabs
        Given a guest layout fixture at 320 pixels in "<theme>" theme with 0 additional matches per player
        And the guest room app is running on web
        When the user opens the guest join flow
        And the guest joins the mocked room as "Casey"
        Then the guest sees the common match separately from the zero additional picks

        Examples:
            | theme |
            | light |
            | dark  |

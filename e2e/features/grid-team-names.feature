Feature: Team names in the live match grid

  Scenario Outline: Scored and scheduled cards show team names in <theme> mode
    Given a "<theme>" match grid with long club names and missing crests
    Then the match grid keeps names, scores and status readable at its viewport widths
    When the user opens the scored grid card with the keyboard
    Then quick actions shows the full clubs and the provider score
    And history keeps the same clubs identifiable across crest states

    Examples:
      | theme |
      | light |
      | dark  |

Feature: Match counts and score timestamps

  Scenario Outline: Game summaries and <freshness> refresh time in <theme> mode
    Given a "<theme>" game with <count> matches and a "<freshness>" refresh time
    Then Home should show the match count "<label>"
    When the user opens the active game
    Then the scores footer should show the "<freshness>" refresh time in "<theme>" mode
    When the user navigates to history
    Then game history should show quantity-aware match counts

    Examples:
      | theme | count | label     | freshness |
      | light | 1     | 1 Match   | unknown   |
      | light | 3     | 3 Matches | fresh     |
      | light | 1     | 1 Match   | stale     |
      | dark  | 1     | 1 Match   | unknown   |
      | dark  | 3     | 3 Matches | fresh     |
      | dark  | 1     | 1 Match   | stale     |

Feature: Application Shell Launch

  Background:
    Given the app is running on web

  Scenario: Shell launches after hydration and onboarding
    When the home screen loads
    Then the shell background should be visible
    And the "Start New Game" action should be visible

  Scenario Outline: Home prioritizes continuing an active game in <theme> mode
    Given a game is in progress in <theme> mode
    When the home screen loads
    Then the active game card should emphasize Continue Game in <theme> mode
    When the user presses the "Cancel Game" button
    And the user presses the "No, Keep Game" button
    Then the "Yes, Cancel Game" button should be hidden
    When the user opens the active game
    Then the "Players" action should be visible
    When the user navigates back to home
    And the user presses the "Cancel Game" button
    And the user presses the "Yes, Cancel Game" button
    Then the "Yes, Cancel Game" button should be hidden
    And the "home-current-game-card" element should be hidden
    And the "Start New Game" action should be visible

    Examples:
      | theme |
      | light |
      | dark  |

  Scenario: Home screen shows history stats when history exists
    Given the user has game history
    When the home screen loads
    Then the "Game Stats" section should be visible

  Scenario: Home primary action stays centered on a desktop-wide viewport
    Given the browser viewport is desktop-wide
    When the home screen loads
    Then the "home-start-game-button" element should be horizontally centered

  Scenario: Home current game card stays centered on a desktop-wide viewport
    Given a game is in progress
    And the browser viewport is desktop-wide
    When the home screen loads
    Then the "home-current-game-card" element should be horizontally centered

  Scenario: Home history stats card stays centered on a desktop-wide viewport
    Given the user has game history
    And the browser viewport is desktop-wide
    When the home screen loads
    Then the "home-history-stats-card" element should be horizontally centered

  Scenario: Shell preserves theme after switching to dark mode
    Given the user navigates to preferences
    When the user switches to dark theme
    Then the shell should reflect the dark theme
    When the user navigates back to home
    Then the shell background should be visible

  Scenario: Preferences screen shows the Settings menu
    Given the user navigates to preferences
    Then the "Preferences" section should be visible
    And the "Appearance" action should be visible
    And the "Sound & notifications" action should be visible
    And the "Leagues" action should be visible

  Scenario: Setup flow stays usable on a phone-sized viewport
    Given the browser viewport is phone-sized
    When the user navigates to setup
    Then the setup player name input should be visible
    And the "Next" action should be visible

  Scenario: Setup flow exposes wide navigation on a desktop-wide viewport
    Given the browser viewport is desktop-wide
    When the user navigates to setup
    Then the "Matches" action should be visible
    And the "Common" action should be visible
    And the "Assign" action should be visible
    And the setup player name input should be visible
    And the setup player input should match desktop search height
    And the "Next" action should be visible

  Scenario: Setup flow keeps the wizard frame centered on a desktop-wide viewport
    Given the browser viewport is desktop-wide
    When the user navigates to setup
    Then the "SetupWizardRoot" element should be horizontally centered

  Scenario: Recent players suggestions stay visible above the empty players state on a desktop-wide viewport
    Given the user has game history
    And the browser viewport is desktop-wide
    When the user navigates to setup
    And the user types "A" into the setup player input
    Then the recent players dropdown should be visible
    And the recent players dropdown should sit above the empty players state
    When the user selects the "Alice" recent player suggestion
    Then the setup player "Alice" should be visible

  Scenario: Setup match empty state stays below the desktop controls
    Given the browser viewport is desktop-wide
    And match discovery finds no fixtures
    When the user navigates to setup
    And the user adds the setup player "Alex"
    And the user advances to the matches step
    Then the matches empty state should be below the setup match controls

  Scenario: Added setup matches stay below the desktop controls
    Given the browser viewport is desktop-wide
    When the user navigates to setup
    And the user adds the setup player "Alex"
    And the user advances to the matches step
    And the user adds the setup match between "Brighton & Hove Albion" and "Wolverhampton Wanderers"
    Then the setup matches list should stay below the desktop controls

  Scenario Outline: Setup journey reaches gameplay with representative datasets
    When the user navigates to setup
    And the user completes the "<dataset>" setup journey
    Then the "Matches" action should be visible
    And the "Players" action should be visible

    Examples:
      | dataset   |
      | default   |
      | alternate |

  Scenario: Gameplay flow stays usable on a phone-sized viewport
    Given a game is in progress
    And the browser viewport is phone-sized
    When the user opens the active game
    Then the "Matches" action should be visible
    And the "Players" action should be visible
    When the user opens the game menu
    Then the "End Game" action should be visible

  Scenario: Gameplay quick actions stay usable on a desktop-wide viewport
    Given a game is in progress
    And the browser viewport is desktop-wide
    When the user opens the active game
    Then the "Matches" action should be visible
    And the "Players" action should be visible
    When the user opens quick actions for the first match
    Then the quick actions modal should be visible

  Scenario: Gameplay tab bar stays centered on a desktop-wide viewport
    Given a game is in progress
    And the browser viewport is desktop-wide
    When the user opens the active game
    Then the "GameProgressTabBarContainer" element should be horizontally centered
    And the desktop gameplay tab bar should not feel cramped

  Scenario: Gameplay content fits within a desktop-wide viewport
    Given a game is in progress
    And the browser viewport is desktop-wide
    When the user opens the active game
    Then the desktop gameplay layout should fit within the viewport

  Scenario: History sorting stays usable on a phone-sized viewport
    Given the user has game history
    And the browser viewport is phone-sized
    When the user navigates to history
    Then the "Games" action should be visible
    When the user opens the history sort modal
    Then the history sort modal should be visible
    When the user sorts history by the "players" field
    When the user selects the "Players" history tab
    Then the "Compare" action should be visible

  Scenario: History details stay usable on a desktop-wide viewport
    Given the user has game history
    And the browser viewport is desktop-wide
    When the user navigates to history
    Then the "Games" action should be visible
    When the user selects the "Stats" history tab
    Then the "Your stats" section should be visible
    When the user selects the "Games" history tab
    And the user opens the first history entry
    Then the history details modal should be visible

  Scenario: History header stays centered on a desktop-wide viewport
    Given the user has game history
    And the browser viewport is desktop-wide
    When the user navigates to history
    Then the "HistoryHeaderContainer" element should be horizontally centered

  Scenario: User can toggle dark mode in preferences
    Given the user navigates to preferences
    When the user switches to dark theme
    Then the shell should reflect the dark theme
    When the user switches to light theme
    Then the shell should reflect the light theme

  Scenario: Preferences content stays centered on a desktop-wide viewport
    Given the browser viewport is desktop-wide
    And the user navigates to preferences
    Then the "UserPreferencesContent" element should be horizontally centered

Feature: Keyboard navigation between game views

  Scenario: History tabs retain keyboard navigation and browser history
    Given the empty History page is open for keyboard navigation
    Then History tabs support keyboard selection and keep their URL and Back behavior

  Scenario: Game Progress tabs retain their counts and URL state
    Given a solo game is running in the browser
    Then Game Progress tabs support keyboard selection and keep their counts and URL state

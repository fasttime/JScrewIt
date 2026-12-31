Feature: User interface

  Background:
    Given UI ready

  @appearance
  Scenario: Resizable output area
    Given the output area has a resize grabber
    Then the resize grabber should not be overlaid by another element

  @appearance
  Scenario: Output area content wrapping
    Given the output area contains overlong encoded output
    Then the output area content should be broken into multiple lines
    And all lines in the output area but the last one should be equally long

  @interaction
  Scenario: Double-click in output area
    Given a mouse
    And the output area contains any non-empty text
    When the user double-clicks on the output area
    Then the output area should retain its content and scrolling offsets
    And all output area content should be selected

  @interaction
  Scenario: Tab navigation
    Given a standard keyboard
    And the output area is out of sync
    And the compatibility menu has the focus
    When the user presses and releases shift + tab
    Then the input area should have the focus
    And the output area should not be synced

  @interaction
  Scenario Outline: Focus restoration in text areas
    Given a standard keyboard
    And the <area> has the focus
    And the caret is visible in the <area>
    When the user presses and releases the tab key
    And the user presses and releases shift + tab
    Then the <area> should have the focus
    And the <area> should retain its selection and scrolling offsets

    Examples:
      | area        |
      | input area  |
      | output area |

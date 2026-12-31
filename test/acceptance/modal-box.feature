Feature: Modal box

  @appearance
  Scenario: General appearance
    Given a modal box
    Then the modal box should have a rounded blue border
    And the modal box should have a whitesmoke background
    And the modal box should contain an "OK" button in the bottom center
    And the "OK" button should be 5em wide

  @appearance
  Scenario: Focus outline
    Given a focused modal box
    Then the modal box should have an azure outline

  @appearance
  Scenario: Horizontal alignment
    Given a modal box
    And the viewport is at least 500px wide
    Then the modal box should be centered horizontally
    And the modal box should be 496px wide

  @appearance
  Scenario: Adaptive width
    Given a modal box
    And the viewport is narrower than 500px
    Then the modal box should have 2px margin from the left and right bounds of the viewport

  @appearance
  Scenario: Vertical alignment
    Given a modal box
    And the viewport is at least 4px taller than the modal box
    Then the modal box should be centered vertically

  @appearance
  Scenario: Overwide content clipping
    Given a modal box
    And the content of the modal box is too wide to show at once
    Then the content should have 1.5em margin from the left and right border of the modal box

  @appearance
  Scenario: Scrolling overlay
    Given a modal box
    And the modal box is too tall to show at once
    Then the user should be able to scroll the overlay vertically

  @interaction
  Scenario: Opening
    When a modal box pops up
    Then the modal box should get the focus

  @interaction
  Scenario: Replacement
    Given a modal box
    When another modal box pops up
    Then the first modal box should close
    And the second modal box should get the focus

  @interaction
  Scenario: Tab navigation
    Given a modal box
    And a standard keyboard
    When the user presses the tab key until the modal box gets the focus back
    Then the focus should not move to an overlaid element

  @interaction
  Scenario: Focus lock
    Given a modal box
    When the user clicks/taps any overlaid element
    Then the focus should not move to an overlaid element

  @interaction
  Scenario Outline: Closing by enter or esc key
    Given a focused modal box
    And a standard keyboard
    When the user presses <key>
    Then the modal box should close

    Examples:
      | key   |
      | enter |
      | esc   |

@interaction
Scenario: No closing by a held enter key
  Given a standard keyboard
  And a button that opens a modal box has the focus
  When the user presses enter without releasing it
  Then a modal box should pop up
  And the modal box should stay open while the key is held

  @interaction
  Scenario: Closing with the "OK" button
    Given a modal box
    When the user clicks/taps the "OK" button
    Then the modal box should close

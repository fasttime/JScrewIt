Feature: Custom compatibility selection

  @interaction
  Scenario: Initial area state
    Given the UI has been reloaded
    And UI ready
    When compatibility "Custom…" is selected
    Then the custom compatibility selection area should be visible and expanded

  @interaction
  Scenario Outline: Area state toggling
    Given a browser other than Internet Explorer
    And UI ready
    And compatibility "Custom…" is selected
    And the custom compatibility selection area is <start-state>
    When the user clicks/taps on the custom compatibility selection area header
    Then the custom compatibility selection area should be <end-state>

    Examples:
      | start-state | end-state |
      | expanded    | collapsed |
      | collapsed   | expanded  |

  @interaction
  Scenario Outline: Area state persistence
    Given a browser other than Internet Explorer
    And UI ready
    And compatibility "Custom…" is selected
    And the custom compatibility selection area is <state>
    When a compatibility other than "Custom…" is selected
    And compatibility "Custom…" is selected
    Then the custom compatibility selection area should be visible and <state>

    Examples:
      | state     |
      | expanded  |
      | collapsed |

  @interaction
  Scenario Outline: Opening help by keyboard
    Given a standard keyboard
    And UI ready
    And compatibility "Custom…" is selected
    And the custom compatibility selection area is expanded
    And a question mark control has the focus
    When the user presses and releases <key>
    Then a modal box should pop up

    Examples:
      | key          |
      | enter        |
      | the spacebar |

  @appearance
  Scenario: Engine selection fields
    Given UI ready
    And compatibility "Custom…" is selected
    And the custom compatibility selection area is expanded
    Then the engine checkboxes should appear to the left of their version captions
    And the engine checkboxes should be vertically centered with respect to their version captions

  @appearance
  Scenario: Restriction toggling fields
    Given UI ready
    And compatibility "Custom…" is selected
    And the custom compatibility selection area is expanded
    Then the question mark controls should be vertically centered with respect to the preceding text

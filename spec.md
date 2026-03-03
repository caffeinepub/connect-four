# Connect Four

## Current State
New project. No existing code.

## Requested Changes (Diff)

### Add
- Mobile-first Connect Four game (7 columns x 6 rows grid)
- Two-player local turn-based gameplay (Player 1 and Player 2)
- Tap/click a column to drop a piece into the lowest available row
- Win detection: horizontal (4 in a row), vertical (4 in a column), diagonal (both directions)
- Visual highlight of the 4 winning cells
- Restart button to reset the game
- Current player indicator showing whose turn it is
- Game over state (win or draw)

### Modify
- Nothing (new project)

### Remove
- Nothing (new project)

## Implementation Plan
- Pure frontend implementation, no backend required
- Game state managed in React (board array, current player, winner, winning cells)
- Board rendered as a CSS grid (7 cols x 6 rows)
- Each cell shows empty / player 1 / player 2 color
- Column tap handler drops piece to lowest empty row in that column
- Win detection runs after every move, checks all four directions
- Draw detection when board is full with no winner
- Winning cells highlighted with a distinct style
- Flat color palette: clean board background, two distinct player piece colors
- Restart button always visible or shown on game over

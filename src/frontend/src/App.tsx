import { RefreshCw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useState } from "react";

// ─── Constants ────────────────────────────────────────────────────────────────

const ROWS = 6;
const COLS = 7;
const COL_INDICES = [0, 1, 2, 3, 4, 5, 6] as const;

type Player = 1 | 2;
type Cell = 0 | Player;
type Board = Cell[][];
type Coord = [number, number];

// ─── Game Logic ───────────────────────────────────────────────────────────────

function createEmptyBoard(): Board {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0) as Cell[]);
}

function dropPiece(
  board: Board,
  col: number,
  player: Player,
): { newBoard: Board; row: number } | null {
  for (let row = ROWS - 1; row >= 0; row--) {
    if (board[row][col] === 0) {
      const newBoard = board.map((r) => [...r] as Cell[]);
      newBoard[row][col] = player;
      return { newBoard, row };
    }
  }
  return null; // column full
}

function isColumnFull(board: Board, col: number): boolean {
  return board[0][col] !== 0;
}

function checkWinner(board: Board): { player: Player; cells: Coord[] } | null {
  const directions: Coord[] = [
    [0, 1], // horizontal
    [1, 0], // vertical
    [1, 1], // diagonal down-right
    [1, -1], // diagonal down-left
  ];

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const player = board[row][col];
      if (player === 0) continue;

      for (const [dr, dc] of directions) {
        const cells: Coord[] = [[row, col]];
        for (let i = 1; i < 4; i++) {
          const r = row + dr * i;
          const c = col + dc * i;
          if (r < 0 || r >= ROWS || c < 0 || c >= COLS) break;
          if (board[r][c] !== player) break;
          cells.push([r, c]);
        }
        if (cells.length === 4) {
          return { player: player as Player, cells };
        }
      }
    }
  }
  return null;
}

function isBoardFull(board: Board): boolean {
  return board[0].every((cell) => cell !== 0);
}

// ─── Types ────────────────────────────────────────────────────────────────────

type GameState = "playing" | "won" | "draw";

interface GameResult {
  state: GameState;
  winner: Player | null;
  winCells: Set<string>;
}

// ─── Components ───────────────────────────────────────────────────────────────

interface PieceProps {
  player: Player;
  isWin: boolean;
  isNew: boolean;
}

function Piece({ player, isWin, isNew }: PieceProps) {
  const baseClass =
    player === 1
      ? isWin
        ? "piece-p1-win win-pulse"
        : "piece-p1"
      : isWin
        ? "piece-p2-win win-pulse"
        : "piece-p2";

  return (
    <div
      className={`w-full h-full rounded-full shadow-piece ${baseClass} ${isNew ? "piece-drop" : ""}`}
    />
  );
}

interface ColumnProps {
  colIndex: number;
  board: Board;
  gameResult: GameResult;
  lastMove: Coord | null;
  onColumnClick: (col: number) => void;
  disabled: boolean;
  hoveredCol: number | null;
  onHover: (col: number | null) => void;
}

function Column({
  colIndex,
  board,
  gameResult,
  lastMove,
  onColumnClick,
  disabled,
  hoveredCol,
  onHover,
}: ColumnProps) {
  const isHovered = hoveredCol === colIndex;
  const colFull = isColumnFull(board, colIndex);
  const isDisabled = disabled || colFull;
  const ocidIndex = colIndex + 1;

  return (
    <button
      type="button"
      data-ocid={`game.column.${ocidIndex}`}
      className={`
        flex flex-col gap-1.5 sm:gap-2 px-1.5 sm:px-2 py-2 sm:py-3 rounded-xl
        transition-colors duration-150 select-none outline-none
        ${isHovered && !isDisabled ? "column-hover" : ""}
        ${isDisabled ? "cursor-not-allowed opacity-80" : "cursor-pointer"}
      `}
      onClick={() => !isDisabled && onColumnClick(colIndex)}
      onMouseEnter={() => !isDisabled && onHover(colIndex)}
      onMouseLeave={() => onHover(null)}
      onTouchStart={() => !isDisabled && onHover(colIndex)}
      onTouchEnd={() => onHover(null)}
      disabled={isDisabled}
      aria-label={`Drop piece in column ${ocidIndex}`}
    >
      {/* Drop indicator arrow */}
      <div
        className={`
          h-4 flex items-center justify-center transition-opacity duration-150
          ${isHovered && !isDisabled ? "opacity-100" : "opacity-0"}
        `}
      >
        <div className="w-0 h-0 border-l-[6px] border-r-[6px] border-t-[8px] border-l-transparent border-r-transparent border-t-white/80" />
      </div>

      {/* Cells */}
      {Array.from({ length: ROWS }, (_, rowIndex) => {
        const cell = board[rowIndex][colIndex];
        const cellKey = `${rowIndex}-${colIndex}`;
        const isWin = gameResult.winCells.has(cellKey);
        const isNew =
          lastMove !== null &&
          lastMove[0] === rowIndex &&
          lastMove[1] === colIndex;

        return (
          <div
            key={cellKey}
            className="aspect-square w-full cell-empty rounded-full overflow-hidden"
            style={{ minWidth: 0 }}
          >
            {cell !== 0 && (
              <Piece player={cell as Player} isWin={isWin} isNew={isNew} />
            )}
          </div>
        );
      })}
    </button>
  );
}

// ─── Player Indicator ─────────────────────────────────────────────────────────

interface PlayerIndicatorProps {
  currentPlayer: Player;
  gameResult: GameResult;
}

function PlayerIndicator({ currentPlayer, gameResult }: PlayerIndicatorProps) {
  const isGameOver = gameResult.state !== "playing";

  if (isGameOver) return null;

  return (
    <div
      data-ocid="game.status"
      className="flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/60 backdrop-blur-sm border border-white/80 shadow-xs"
    >
      <div
        className={`w-5 h-5 rounded-full flex-shrink-0 shadow-piece ${currentPlayer === 1 ? "piece-p1" : "piece-p2"}`}
      />
      <span className="text-sm font-semibold tracking-wide text-foreground">
        Player {currentPlayer}&rsquo;s Turn
      </span>
    </div>
  );
}

// ─── Result Banner ────────────────────────────────────────────────────────────

interface ResultBannerProps {
  gameResult: GameResult;
  onRestart: () => void;
}

function ResultBanner({ gameResult, onRestart }: ResultBannerProps) {
  if (gameResult.state === "playing") return null;

  const isDraw = gameResult.state === "draw";
  const winner = gameResult.winner;

  return (
    <AnimatePresence>
      <motion.div
        data-ocid="game.result"
        initial={{ opacity: 0, y: -20, scale: 0.92 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ type: "spring", stiffness: 280, damping: 22 }}
        className={`
          flex flex-col items-center gap-3 px-6 py-4 rounded-2xl shadow-board
          ${
            isDraw
              ? "bg-muted text-foreground border border-border"
              : winner === 1
                ? "bg-p1 text-foreground"
                : "bg-p2 text-white"
          }
        `}
      >
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-widest opacity-70 mb-0.5">
            Game Over
          </p>
          <p className="text-2xl font-bold tracking-tight">
            {isDraw ? "It's a Draw!" : `Player ${winner} Wins!`}
          </p>
        </div>
        <button
          type="button"
          data-ocid="game.restart_button"
          onClick={onRestart}
          className="flex items-center gap-2 px-5 py-2 rounded-full bg-white/25 hover:bg-white/40 active:bg-white/20 text-sm font-bold tracking-wide transition-colors duration-150 select-none"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Play Again
        </button>
      </motion.div>
    </AnimatePresence>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────

export default function App() {
  const [board, setBoard] = useState<Board>(createEmptyBoard);
  const [currentPlayer, setCurrentPlayer] = useState<Player>(1);
  const [gameResult, setGameResult] = useState<GameResult>({
    state: "playing",
    winner: null,
    winCells: new Set(),
  });
  const [lastMove, setLastMove] = useState<Coord | null>(null);
  const [hoveredCol, setHoveredCol] = useState<number | null>(null);

  const handleColumnClick = useCallback(
    (col: number) => {
      if (gameResult.state !== "playing") return;

      const result = dropPiece(board, col, currentPlayer);
      if (!result) return;

      const { newBoard, row } = result;
      setBoard(newBoard);
      setLastMove([row, col]);

      const winResult = checkWinner(newBoard);
      if (winResult) {
        const winCellSet = new Set(
          winResult.cells.map(([r, c]) => `${r}-${c}`),
        );
        setGameResult({
          state: "won",
          winner: winResult.player,
          winCells: winCellSet,
        });
        return;
      }

      if (isBoardFull(newBoard)) {
        setGameResult({ state: "draw", winner: null, winCells: new Set() });
        return;
      }

      setCurrentPlayer((p) => (p === 1 ? 2 : 1));
    },
    [board, currentPlayer, gameResult.state],
  );

  const handleRestart = useCallback(() => {
    setBoard(createEmptyBoard());
    setCurrentPlayer(1);
    setGameResult({ state: "playing", winner: null, winCells: new Set() });
    setLastMove(null);
    setHoveredCol(null);
  }, []);

  const isGameOver = gameResult.state !== "playing";

  return (
    <div className="min-h-screen flex flex-col items-center bg-background selection:bg-p1/30">
      {/* ─── Header ─── */}
      <header className="w-full flex items-center justify-between px-5 py-4 max-w-lg mx-auto">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-none">
            Connect Four
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5 font-medium tracking-wide uppercase">
            2 Players
          </p>
        </div>

        {/* Restart in header (always visible) */}
        {!isGameOver && (
          <button
            type="button"
            data-ocid="game.restart_button"
            onClick={handleRestart}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary hover:bg-muted text-foreground text-sm font-semibold transition-colors duration-150 border border-border select-none"
            aria-label="Restart game"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Restart</span>
          </button>
        )}
      </header>

      {/* ─── Status / Result ─── */}
      <div className="flex justify-center px-4 mb-4 min-h-[60px] items-center">
        {isGameOver ? (
          <ResultBanner gameResult={gameResult} onRestart={handleRestart} />
        ) : (
          <PlayerIndicator
            currentPlayer={currentPlayer}
            gameResult={gameResult}
          />
        )}
      </div>

      {/* ─── Board ─── */}
      <main className="flex-1 flex flex-col items-center justify-start px-3 pb-8 w-full max-w-lg">
        <div
          data-ocid="game.board"
          className="board-bg rounded-2xl shadow-board p-2 sm:p-3 w-full"
        >
          <div
            className="grid gap-0"
            style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}
          >
            {COL_INDICES.map((colIndex) => (
              <Column
                key={colIndex}
                colIndex={colIndex}
                board={board}
                gameResult={gameResult}
                lastMove={lastMove}
                onColumnClick={handleColumnClick}
                disabled={isGameOver}
                hoveredCol={hoveredCol}
                onHover={setHoveredCol}
              />
            ))}
          </div>
        </div>

        {/* Player legend */}
        <div className="flex items-center gap-5 mt-5">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full piece-p1 shadow-piece" />
            <span className="text-xs font-semibold text-muted-foreground">
              Player 1
            </span>
          </div>
          <div className="w-px h-4 bg-border" />
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full piece-p2 shadow-piece" />
            <span className="text-xs font-semibold text-muted-foreground">
              Player 2
            </span>
          </div>
        </div>
      </main>

      {/* ─── Footer ─── */}
      <footer className="w-full text-center py-4 text-xs text-muted-foreground">
        &copy; {new Date().getFullYear()}. Built with love using{" "}
        <a
          href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 hover:text-foreground transition-colors"
        >
          caffeine.ai
        </a>
      </footer>
    </div>
  );
}

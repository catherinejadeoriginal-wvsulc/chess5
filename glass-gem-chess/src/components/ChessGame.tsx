import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chess, type Move, type Square } from "chess.js";
import { ChessPieceSvg } from "@/lib/chess-pieces";
import { DEFAULT_LMSTUDIO, getAiMove, type LmStudioConfig } from "@/lib/chess-ai";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Settings, RotateCcw, Crown } from "lucide-react";

type GameMode = "human-human" | "human-gemma" | "human-bot";
type Theme = "default" | "emerald" | "sunset" | "mono";

interface SquareInfo {
  square: Square;
  piece: { type: "k" | "q" | "r" | "b" | "n" | "p"; color: "w" | "b" } | null;
}

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
const RANKS = ["8", "7", "6", "5", "4", "3", "2", "1"];

const THEME_LABELS: Record<Theme, string> = {
  default: "Pink & Blue",
  emerald: "Emerald & Gold",
  sunset: "Sunset",
  mono: "Mono Slate",
};

function buildSquares(chess: Chess): SquareInfo[][] {
  const board = chess.board();
  return board.map((row, r) =>
    row.map((cell, f) => ({
      square: `${FILES[f]}${RANKS[r]}` as Square,
      piece: cell ? { type: cell.type, color: cell.color } : null,
    })),
  );
}

function randomBotMove(chess: Chess): string {
  const moves = chess.moves();
  return moves[Math.floor(Math.random() * moves.length)];
}

export default function ChessGame() {
  const [chess] = useState(() => new Chess());
  const [, forceUpdate] = useState(0);
  const refresh = useCallback(() => forceUpdate((n) => n + 1), []);

  const [selected, setSelected] = useState<Square | null>(null);
  const [legalMoves, setLegalMoves] = useState<Move[]>([]);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [captured, setCaptured] = useState<{ w: string[]; b: string[] }>({ w: [], b: [] });

  const [mode, setMode] = useState<GameMode>("human-gemma");
  const [theme, setTheme] = useState<Theme>("default");
  const [playerColor] = useState<"w" | "b">("w"); // human plays white in AI modes
  const [aiThinking, setAiThinking] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string>("");

  const [lmCfg, setLmCfg] = useState<LmStudioConfig>(() => {
    try {
      const stored = localStorage.getItem("lmstudio-cfg");
      if (stored) return { ...DEFAULT_LMSTUDIO, ...JSON.parse(stored) };
    } catch {}
    return DEFAULT_LMSTUDIO;
  });
  useEffect(() => {
    localStorage.setItem("lmstudio-cfg", JSON.stringify(lmCfg));
  }, [lmCfg]);

  const abortRef = useRef<AbortController | null>(null);

  const squares = useMemo(() => buildSquares(chess), [chess, history.length, lastMove]);
  const turn = chess.turn();
  const inCheck = chess.inCheck();
  const isGameOver = chess.isGameOver();

  const kingSquare = useMemo<Square | null>(() => {
    if (!inCheck) return null;
    for (const row of squares) {
      for (const s of row) {
        if (s.piece && s.piece.type === "k" && s.piece.color === turn) return s.square;
      }
    }
    return null;
  }, [squares, inCheck, turn]);

  const applyMove = useCallback(
    (move: { from: Square; to: Square; promotion?: "q" | "r" | "b" | "n" } | string) => {
      let result: Move | null = null;
      try {
        result = chess.move(move as never);
      } catch {
        result = null;
      }
      if (!result) return false;
      if (result.captured) {
        // captured piece belongs to opponent of mover
        const capturedColor = result.color === "w" ? "b" : "w";
        setCaptured((c) => ({ ...c, [capturedColor]: [...c[capturedColor], result!.captured!] }));
      }
      setHistory((h) => [...h, result!.san]);
      setLastMove({ from: result.from as Square, to: result.to as Square });
      setSelected(null);
      setLegalMoves([]);
      refresh();
      return true;
    },
    [chess, refresh],
  );

  // Determine whose turn it is, and whether AI should move.
  const aiSide: "w" | "b" | null = useMemo(() => {
    if (mode === "human-human") return null;
    return playerColor === "w" ? "b" : "w";
  }, [mode, playerColor]);

  useEffect(() => {
    if (!aiSide) return;
    if (isGameOver) return;
    if (chess.turn() !== aiSide) return;
    if (aiThinking) return;

    let cancelled = false;
    const run = async () => {
      setAiThinking(true);
      setStatusMsg(mode === "human-gemma" ? "Gemma is thinking…" : "Bot is thinking…");
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      try {
        let san: string;
        if (mode === "human-gemma") {
          san = await getAiMove(chess.fen(), history, lmCfg, ctrl.signal);
        } else {
          await new Promise((r) => setTimeout(r, 350));
          san = randomBotMove(chess);
        }
        if (cancelled) return;
        applyMove(san);
        setStatusMsg("");
      } catch (e) {
        if (!cancelled) setStatusMsg("AI failed — try again.");
        console.error(e);
      } finally {
        if (!cancelled) setAiThinking(false);
      }
    };
    const t = setTimeout(run, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
      abortRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [history.length, mode, aiSide, isGameOver]);

  const handleSquareClick = (sq: Square) => {
    if (isGameOver || aiThinking) return;
    if (aiSide && chess.turn() === aiSide) return; // not human's turn

    const piece = chess.get(sq);
    if (selected) {
      // Try to make a move
      const isLegal = legalMoves.find((m) => m.to === sq);
      if (isLegal) {
        const promo = isLegal.promotion ? "q" : undefined;
        applyMove({ from: selected, to: sq, promotion: promo });
        return;
      }
      // Switch selection to another own piece
      if (piece && piece.color === chess.turn()) {
        setSelected(sq);
        setLegalMoves(chess.moves({ square: sq, verbose: true }) as Move[]);
        return;
      }
      setSelected(null);
      setLegalMoves([]);
      return;
    }
    if (piece && piece.color === chess.turn()) {
      setSelected(sq);
      setLegalMoves(chess.moves({ square: sq, verbose: true }) as Move[]);
    }
  };

  const reset = () => {
    abortRef.current?.abort();
    chess.reset();
    setSelected(null);
    setLegalMoves([]);
    setLastMove(null);
    setHistory([]);
    setCaptured({ w: [], b: [] });
    setStatusMsg("");
    setAiThinking(false);
    refresh();
  };

  const undo = () => {
    if (aiThinking) return;
    // undo opponent + own move in AI mode
    const popCount = aiSide ? 2 : 1;
    for (let i = 0; i < popCount; i++) {
      const m = chess.undo();
      if (!m) break;
      setHistory((h) => h.slice(0, -1));
      if (m.captured) {
        const capturedColor = m.color === "w" ? "b" : "w";
        setCaptured((c) => ({
          ...c,
          [capturedColor]: c[capturedColor].slice(0, -1),
        }));
      }
    }
    setLastMove(null);
    setSelected(null);
    setLegalMoves([]);
    refresh();
  };

  const status = isGameOver
    ? chess.isCheckmate()
      ? `Checkmate — ${turn === "w" ? "Black" : "White"} wins`
      : chess.isDraw()
        ? "Draw"
        : chess.isStalemate()
          ? "Stalemate"
          : "Game over"
    : inCheck
      ? `${turn === "w" ? "White" : "Black"} is in check`
      : `${turn === "w" ? "White" : "Black"} to move`;

  const movePairs = useMemo(() => {
    const pairs: { n: number; w?: string; b?: string }[] = [];
    for (let i = 0; i < history.length; i += 2) {
      pairs.push({ n: i / 2 + 1, w: history[i], b: history[i + 1] });
    }
    return pairs;
  }, [history]);

  return (
    <div className={`min-h-screen w-full ${theme === "default" ? "" : `theme-${theme}`} px-4 py-6 md:py-10`}>
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="pixel-panel flex h-12 w-12 items-center justify-center rounded-md">
              <Crown className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="pixel-font text-lg md:text-2xl text-primary">PIXEL CHESS</h1>
              <p className="text-xs text-muted-foreground">16-bit glass · powered by Gemma</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Select value={mode} onValueChange={(v) => { setMode(v as GameMode); reset(); }}>
              <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="human-gemma">Human vs Gemma</SelectItem>
                <SelectItem value="human-human">Human vs Human</SelectItem>
                <SelectItem value="human-bot">Human vs Bot</SelectItem>
              </SelectContent>
            </Select>

            <Select value={theme} onValueChange={(v) => setTheme(v as Theme)}>
              <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {(Object.keys(THEME_LABELS) as Theme[]).map((t) => (
                  <SelectItem key={t} value={t}>{THEME_LABELS[t]}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" aria-label="Settings"><Settings className="h-4 w-4" /></Button>
              </SheetTrigger>
              <SheetContent>
                <SheetHeader>
                  <SheetTitle className="pixel-font text-primary">LM Studio</SheetTitle>
                </SheetHeader>
                <div className="mt-6 space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="baseurl">Base URL</Label>
                    <Input
                      id="baseurl"
                      value={lmCfg.baseUrl}
                      onChange={(e) => setLmCfg({ ...lmCfg, baseUrl: e.target.value })}
                      placeholder="http://localhost:1234/v1"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="model">Model</Label>
                    <Input
                      id="model"
                      value={lmCfg.model}
                      onChange={(e) => setLmCfg({ ...lmCfg, model: e.target.value })}
                      placeholder="gemma-3-4b-it"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Start LM Studio's local server (default port 1234) and load a Gemma 3 model. If unreachable, the AI falls back to a random legal move so the game keeps going.
                  </p>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </header>

        {/* Main grid */}
        <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
          {/* Board column (fixed layout, won't shift) */}
          <div className="flex flex-col items-center gap-4">
            {/* Captured by White (i.e. black pieces taken) */}
            <CapturedTray
              label="Captured by White"
              pieces={captured.b}
              color="b"
            />

            <div className="chess-board" role="grid" aria-label="Chess board">
              {squares.map((row, rIdx) =>
                row.map((s, fIdx) => {
                  const isLight = (rIdx + fIdx) % 2 === 0;
                  const isSelected = selected === s.square;
                  const moveHint = legalMoves.find((m) => m.to === s.square);
                  const isLast =
                    lastMove && (lastMove.from === s.square || lastMove.to === s.square);
                  const isCheckSq = kingSquare === s.square;
                  const classes = [
                    "chess-square",
                    isLight ? "light" : "dark",
                    isSelected ? "selected" : "",
                    moveHint ? `move-hint ${moveHint.captured ? "capture" : ""}` : "",
                    isLast ? "last-move" : "",
                    isCheckSq ? "check" : "",
                  ]
                    .filter(Boolean)
                    .join(" ");
                  return (
                    <div
                      key={s.square}
                      className={classes}
                      role="gridcell"
                      aria-label={s.square}
                      onClick={() => handleSquareClick(s.square)}
                    >
                      {fIdx === 0 && <span className="square-coord rank">{RANKS[rIdx]}</span>}
                      {rIdx === 7 && <span className="square-coord file">{FILES[fIdx]}</span>}
                      {s.piece && <ChessPieceSvg type={s.piece.type} color={s.piece.color} />}
                    </div>
                  );
                }),
              )}
            </div>

            {/* Captured by Black (white pieces taken) */}
            <CapturedTray
              label="Captured by Black"
              pieces={captured.w}
              color="w"
            />
          </div>

          {/* Side panel */}
          <div className="flex flex-col gap-4">
            <div className="pixel-panel rounded-md p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="pixel-font text-sm text-primary">STATUS</div>
                  <div className="mt-1 text-base">{status}</div>
                  {(aiThinking || statusMsg) && (
                    <div className="mt-1 text-xs text-secondary">{statusMsg}</div>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={undo} disabled={!history.length || aiThinking}>
                    Undo
                  </Button>
                  <Button variant="default" size="sm" onClick={reset}>
                    <RotateCcw className="mr-1 h-3 w-3" /> New
                  </Button>
                </div>
              </div>
            </div>

            <div className="pixel-panel flex min-h-[280px] flex-col rounded-md p-4">
              <div className="pixel-font mb-3 text-sm text-primary">MOVE HISTORY</div>
              <div className="scroll-y max-h-[520px] overflow-y-auto pr-2">
                {movePairs.length === 0 && (
                  <div className="text-sm text-muted-foreground">No moves yet.</div>
                )}
                <table className="w-full text-sm tabular-nums">
                  <tbody>
                    {movePairs.map((p) => (
                      <tr key={p.n} className="border-b border-border/40 last:border-0">
                        <td className="w-10 py-1.5 text-muted-foreground">{p.n}.</td>
                        <td className="py-1.5 font-mono text-foreground">{p.w}</td>
                        <td className="py-1.5 font-mono text-foreground/90">{p.b ?? ""}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CapturedTray({
  label,
  pieces,
  color,
}: {
  label: string;
  pieces: string[];
  color: "w" | "b";
}) {
  return (
    <div className="w-full max-w-[640px]">
      <div className="pixel-font mb-1 text-[10px] text-muted-foreground">{label}</div>
      <div className="captured-tray">
        {pieces.length === 0 && (
          <span className="text-xs text-muted-foreground/70">—</span>
        )}
        {pieces.map((p, i) => (
          <div key={i} className="captured-piece">
            <ChessPieceSvg type={p as "p" | "r" | "n" | "b" | "q" | "k"} color={color} />
          </div>
        ))}
      </div>
    </div>
  );
}

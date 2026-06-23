import { Chess } from "chess.js";

/**
 * Ask a local LM Studio Gemma 3 model for a chess move via its OpenAI-compatible API.
 * LM Studio default: http://localhost:1234/v1
 */
export interface LmStudioConfig {
  baseUrl: string;
  model: string;
}

export const DEFAULT_LMSTUDIO: LmStudioConfig = {
  baseUrl: "http://localhost:1234/v1",
  model: "gemma-3-4b-it",
};

export async function getAiMove(
  fen: string,
  history: string[],
  cfg: LmStudioConfig,
  signal?: AbortSignal,
): Promise<string> {
  const chess = new Chess(fen);
  const legal = chess.moves();
  if (legal.length === 0) throw new Error("No legal moves available");

  const sys = `You are a chess engine. You play the current side to move.
Respond with ONLY a single move in Standard Algebraic Notation (SAN), no commentary.
The move MUST be from the legal moves list provided.`;

  const user = `FEN: ${fen}
Move history (SAN): ${history.join(" ") || "(start)"}
Legal moves: ${legal.join(", ")}

Reply with one move from the legal moves list.`;

  let raw = "";
  try {
    const res = await fetch(`${cfg.baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal,
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0.4,
        max_tokens: 16,
        messages: [
          { role: "system", content: sys },
          { role: "user", content: user },
        ],
      }),
    });
    if (!res.ok) throw new Error(`LM Studio error ${res.status}`);
    const data = await res.json();
    raw = data?.choices?.[0]?.message?.content ?? "";
  } catch (err) {
    // Fallback: random legal move so the game keeps going if LM Studio isn't reachable.
    console.warn("[chess-ai] LM Studio call failed, falling back to random move:", err);
    return legal[Math.floor(Math.random() * legal.length)];
  }

  const cleaned = raw.trim().split(/\s+/)[0]?.replace(/[^a-zA-Z0-9+#=\-]/g, "") ?? "";
  if (legal.includes(cleaned)) return cleaned;

  // Loose match: try the move parser tolerantly
  for (const m of legal) {
    if (m.toLowerCase() === cleaned.toLowerCase()) return m;
  }
  // Last resort: random legal move
  console.warn("[chess-ai] AI returned invalid move:", raw, "— picking random.");
  return legal[Math.floor(Math.random() * legal.length)];
}

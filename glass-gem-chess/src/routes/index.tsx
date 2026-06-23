import { createFileRoute } from "@tanstack/react-router";
import ChessGame from "@/components/ChessGame";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Pixel Chess · Gemma-powered 16-bit Chess" },
      { name: "description", content: "Play 16-bit glass chess against a local Gemma 3 model via LM Studio, another human, or a random bot." },
      { property: "og:title", content: "Pixel Chess" },
      { property: "og:description", content: "16-bit glass chess powered by Gemma 3 (LM Studio)." },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap" },
    ],
  }),
  component: ChessGame,
});

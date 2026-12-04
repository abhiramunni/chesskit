# ChessKit — Learn Chess the Fun Way

A single-file web app for learning chess one good move at a time: three engine-checked puzzles on a board you can touch, four classic openings to play through, six tactics explained in plain words, a game log with a points chart, and a 10-question level quiz.

**Live:** https://abhiramunni.github.io/chesskit/
**Repo:** https://github.com/abhiramunni/chesskit

## What it does

- **Puzzle board** — three hand-built puzzles, every line verified with a chess engine before publishing: Back-rank mate (mate in 1), The royal fork (win the queen), The queen sacrifice (mate in 2 — three first moves all work). Tap a white piece, tap a glowing square. Hints are free, and the solution plays itself.
- **Opening explorer** — Italian Game, Sicilian Defence, Queen's Gambit and London System. Step through each line on the board with the one idea behind it and a practical tip.
- **Tactics deck** — fork, pin, skewer, discovered attack, back-rank mate and smothered mate, each with a mini board diagram and a plain-words explanation. Two link straight into their puzzle.
- **Game log** — log wins, losses and draws (opponent, colour, opening, date, one-line note). Live stats (games, wins, score %, win % as White) and a cumulative-points canvas chart.
- **Know your level quiz** — 10 questions with a short concept first, then the question, then an explanation whether you were right or wrong. Saves your best score.
- **Guides** — how the pieces move, castling, en passant, checkmate vs stalemate, stop hanging pieces, time controls.
- **Streak** — solve all three puzzles in a day and your streak grows. A 4-second cinematic intro with tap-to-skip (quick on return visits) and a 3-step tour.

## Seeded sample data (remove with one tap)

- **Games:** vs Arjun (White, Italian Game, Win, 29 Nov 2026), vs Meera (Black, Sicilian Defence, Loss, 1 Dec 2026), Club night (White, London System, Draw, 3 Dec 2026). Score: 3 games, 1 win, 50%.

## How to use

1. Open the live link (or `index.html` locally — it works offline, photos embedded).
2. Solve the puzzles on the board — tap a piece, then a glowing square.
3. Step through an opening, read the idea, then try it in your next game.
4. Log every game you play; the chart climbs when you learn from losses.
5. Take the quiz, then retake it after a week of tactics.

## Notes on accuracy

- All three puzzle lines and all four opening lines were checked with python-chess before publishing (mate-in-1 is unique; the fork wins the queen against both king replies; the mate-in-2 has three working first moves).
- The tactics diagrams were checked the same way (the pin leaves the knight with zero legal moves; the smothered mate is a true checkmate).
- Quiz counting answers were verified: knight on d4 attacks 8 squares, bishop on c4 attacks 11, bishop on a1 attacks 7, White has 20 legal first moves, the queen on d1 attacks 5 squares at the start.
- Championship strip: World Chess Championship 2026, Game 7 drawn on 3 Dec 2026 — defending champion D Gukesh held challenger Javokhir Sindarov, ending a two-game losing run.

## Tech

Single self-contained `index.html` (no backend, no signup). Data lives in `localStorage` under `chesskit-v1` only. Warm editorial palette (ivory paper, espresso ink, bronze/amber), Fraunces + Inter, inline SVG chess pieces, Ken Burns photo drift. No trackers, no external images at runtime.

## Files

- `index.html` — the full app (photos embedded as base64)
- `index-publish.html` — publish version, references `chesskit-hero.webp` / `chesskit-flatlay.webp`
- `chesskit-hero.webp`, `chesskit-flatlay.webp` — photos
- `qa-test.js` — 135 headless jsdom assertions, all passing

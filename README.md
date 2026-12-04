# Ultimate Chess Analysis Platform

A bilingual (Persian/English) chess analysis website built on
XAMPP (Apache + PHP), featuring:

- **Stockfish UCI integration** – real engine analysis per position.
- **Move annotation** – Brilliant `!!`, Great `!`, Inaccuracy `?!`,
  Mistake `?`, Blunder `??`, Missed Win (no symbol), Equal `=`, Book 📖.
- **Glass-morphism, dark UI** – responsive, RTL/LTR aware.
- **Chessground + chess.js** – drag & drop board with legal-move dots,
  last-move highlight, best-move arrows and a live evaluation bar.
- **PGN import / export, game save / load (via localStorage), engine
  depth slider, undo/redo, flip, auto-play, sounds, i18next translations.**

---

## 1. Requirements

| Component  | Notes                                            |
|------------|--------------------------------------------------|
| XAMPP      | Apache + PHP 7.4+ (any recent XAMPP)             |
| Stockfish  | Bundled at frontend/backend/api/stockfish.exe   |
| Browser    | Chrome / Edge / Firefox (modern, `backdrop-filter` support) |

---

## 2. Installation

1. **Copy the project** so that the folder appears at
   `C:\xampp\htdocs\Chess-Analizer`.

2. **Start XAMPP** and turn on **Apache**. (MySQL is not required.)

3. **Stockfish binary**: the engine executable is already present at
   `frontend/backend/api/stockfish.exe`. If you replace it, keep the same
   filename; `analyze.php` resolves the path relative to itself.

4. **Open the app**:

   ```
   http://localhost/Chess-Analizer/frontend/
   ```

   That's it. Frontend libraries (chess.js, chessground, i18next) are vendored
   under `frontend/libs/` and also have CDN fallbacks.

> The API base path is set to `backend/api/` (relative) in
> `frontend/js/config.js`. If you rename the folder, update that constant.

---

## 3. Project structure

```
Chess-Analizer/
├── frontend/
│   ├── index.html
│   ├── css/                  style.css, board.css, responsive.css
│   ├── js/                   i18n.js, board.js, analysis.js,
│   │                         move-annotator.js, menu.js, app.js
│   ├── assets/               locales (fa/en), pieces (cburnett SVGs)
│   └── backend/              **Backend API (PHP)*
│       └── api/              analyze.php (Stockfish UCI), stockfish.exe
├── database/                 chess_db.sql
└── .htaccess
```

> No MySQL database or PHP config file is required — `analyze.php` runs
> Stockfish as a subprocess; only Apache + PHP are needed. Games are saved
> in the browser's `localStorage`.

---

## 4. API reference

### `POST /frontend/backend/api/analyze.php`
Body: `{ "fen": "<FEN>", "movetime": 1200 }`

```json
{
  "success": true,
  "bestMove": "e2e4",
  "score": "+0.49",
  "cp": 49,
  "mate": null,
  "san": "e4"
}
```

### `GET /frontend/backend/api/analyze.php?...`
The API accepts `fen` (required) and `movetime` (optional, default 1200 ms).
Returns JSON with `success`, `bestMove`, `cp`, `mate`, `san`, `score`,
`depth`, `nodes`, and `pv`.

There is no `game.php` save/load endpoint — games are saved in the
browser's `localStorage` under the `chessGames` key.

---

## 5. Test cases (manual)

1. **Engine responds**
   Open the app → wait 1–2 s → the evaluation bar shows `0.00` and status
   shows *Ready*. On the first move the panel switches to *Analyzing…* briefly.

2. **Drag a move** (e.g. White pawn `e2` → `e4`). Expect:
   - The piece snaps into place; the last-move squares highlight.
   - A green arrow shows the engine's best reply.
   - A chip `1. e4` appears in Move History with an annotation symbol.
   - The evaluation bar updates (e.g. `+0.38`).

3. **Annotations**: play a silly move (e.g. `f3` first) and confirm a red
   `??`-style symbol appears; play `1. e4 e5 2. Nf3 Nc6` and confirm a 📖
   book icon on `Nc6`.

4. **Undo / Redo / New / Flip** all work from the toolbar.

5. **Depth slider** changes engine thinking time (visible as longer/short
   analyzing time).

6. **PGN**: Import `1. e4 e5 2. Nf3 Nc6 3. Bc4` → board and history load.
   Export → downloads `game.pgn`.

7. **Save / Load**: Save a game → toast shows the id; open **My Games** and
   click it → the game reloads.

8. **Auto-play**: press ▶ (disabled dragging) → the engine plays both sides;
   press ⏸ to return control.

9. **Language**: toggle فا / EN → labels switch and the page direction
   flips between RTL and LTR.

10. **Mobile**: resize under 768px → hamburger menu + full-width board.

### Automated / API checks

```bash
# Analyze
curl -X POST http://localhost/Chess-Analizer/frontend/backend/api/analyze.php \
  -H "Content-Type: application/json" \
  -d "{\"fen\":\"rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1\",\"movetime\":1000}"
```

---

## 6. Troubleshooting

- **"Engine analysis failed"** → check that `frontend/backend/api/stockfish.exe`
  exists and is executable; check `analyze.php`.

- **502 Bad Gateway** → this occurs if you serve the app through a tunnel
  (e.g. loca.lt) that cannot proxy PHP responses. Use Apache directly
  (`http://localhost/Chess-Analizer/frontend/`) instead.
- **Empty JSON / BOM garbage** → ensure no UTF-8 BOM was introduced in PHP
  files (saved as UTF-8 *without* BOM).
- **Board shows no pieces** → confirm `frontend/assets/pieces/cburnett/*.svg`
  exist; pieces are pure CSS backgrounds.
- **Chessground not loading** → the vendored copy is an ES module loaded via
  `libs/cg-bootstrap.js`; check the browser console for import errors and that
  you're using a modern browser.

---

## 7. Security notes

- FEN strings are validated server-side; the analysis time is clamped.
- API errors return sanitised JSON (no stack traces or credentials).
- The engine runs once per request and is always terminated (`stop()`),
  so no orphaned processes linger.
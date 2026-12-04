# Integration: ChessReviewEngine Analysis (replaces legacy PHP analysis)

This document summarizes how the website was migrated from the old PHP/Stockfish
analysis (`frontend/backend/api/analyze.php`) to the standalone **ChessReviewEngine**
backend, how to run/maintain it, and the API contract the frontend relies on.

---

## 1. Architecture overview

```
Browser (index.html)
   │  fetch → http://localhost:5050            (NO more calls to analyze.php)
   ▼
ChessReviewEngine (FastAPI + python-chess + Stockfish)
   │  backend\app\api\routes.py
   │  backend\app\engine\  (analyzer, classification, stockfish)
   ▼
Stockfish 18 binary  →  C:\xampp\htdocs\Chess-Analizer\frontend\backend\api\stockfish.exe
```

- Engine root: `frontend\assets\ChessReviewEngine\backend\`
- The old endpoint was disabled by renaming the file to `analyze.php.disabled`
  (requesting it returns 404; the frontend never references it anymore).
- Stockfish 18 binary lives in the OLD backend folder (`frontend\backend\api\`)
  and is referenced via `backend\.env` → `STOCKFISH_PATH`.
  If you ever remove the old backend folder, copy the exe elsewhere and update `.env`.

---

## 2. Running the engine

| Action | Command |
|---|---|
| Start (console, minimized) | `frontend\assets\ChessReviewEngine\backend\start_server.bat` |
| Start hidden / autostart | `start_hidden.vbs` (via `wscript`) — registered in `HKCU\...\CurrentVersion\Run` as `ChessReviewEngine` |
| Stop | `taskkill /IM python.exe /F` (or kill the process running `run_prod.py`) |
| Health check | `GET http://localhost:5050/api/health` → `{"status":"healthy", ...}` |

- Production runner: `backend\run_prod.py` (loads settings from `backend\.env`,
  no auto-reload).
- Logs: console + `backend\logs\engine.log` (loguru, file rotation).
- Virtualenv: `backend\venv` (Python 3.12). Dependencies are pinned in
  `backend\requirements.txt` — after pulling changes run:
  `backend\venv\Scripts\pip install -r backend\requirements.txt` then restart.
- **Port 5050** is used instead of the engine's default 5000 because port 5000 is
  occupied by an unrelated authentication server on this machine.

---

## 3. Configuration (`backend\.env`)

```ini
STOCKFISH_PATH=C:\xampp\htdocs\Chess-Analizer\frontend\backend\api\stockfish.exe
STOCKFISH_DEPTH=18
STOCKFISH_THREADS=4
STOCKFISH_HASH=256
API_HOST=0.0.0.0
API_PORT=5050
CORS_ORIGINS=*
```

`backend\app\config.py` `Settings` was extended with `API_HOST` / `API_PORT` fields;
`app\engine\stockfish.py` no longer hardcodes a machine-specific exe path (defaults
to the `.env` value).

---

## 4. API contract (what the frontend uses)

### `POST /api/analyze` — start analysis
Request:
```json
{ "pgn": "1. e4 e5 2. Nf3 Nc6 ... 1-0", "engine_depth": 18, "time_per_move_ms": 300 }
```
Response: `{ "task_id": "...", "status": "started", "total_moves": N }`

### `GET /api/game/{task_id}` — poll for result
Poll until `"status": "completed"`. Payload per move:
```json
{
  "status": "completed",
  "headers": { "White": "...", "Black": "...", "Result": "1-0" },
  "opening": { "name": "...", "eco": "..." },
  "summary": { "white": {"accuracy": 93.9}, "black": {"accuracy": 61.4} },
  "moves": [{
    "side": "w", "san": "e4", "uci": "e2e4", "fen_before": "...", "fen_after": "...",
    "classification": "book",          // theory|best|excellent|great|good|brilliant|inaccuracy|mistake|blunder
    "accuracy": 100.0, "cpl": 0,
    "engine": { "best_move": "e2e4", "played_eval_cp": 40, "best_eval_cp": 40, "eval_diff_cp": 0 }
  }]
}
```
`classification: "theory"` = book/opening move. Invalid PGN → HTTP 400.

### `GET /api/health`
`{"status":"healthy","engine_available":true}` — checked by the frontend on boot.

### `POST /api/position` (interactive board support)
Request: `{ "fen": "...", "movetime_ms": 300, "multipv": 1 }`
Response: top engine move + eval for the given position.

---

## 5. Frontend changes

| File | Change |
|---|---|
| `frontend/js/config.js` | `ENGINE_URL` (default `http://localhost:5050`), review defaults (`REVIEW_DEFAULT_DEPTH=18`, `REVIEW_DEFAULT_TIME_PER_MOVE_MS=300`, polling `1500ms`, max wait) + `window.getReviewEngineUrl()` helpers |
| `frontend/js/analysis.js` | all engine communication: `analyzePGN()` (async task + polling), `checkEngineHealth()`, `engineEval()`; removed the old `analyze.php` fallback and fake classifications — on engine failure the review reports `[]` suggestions and auto-play stops with a toast |
| `frontend/js/app.js` | `importPGN` triggers full review with a progress overlay; `renderEngineReport()` builds the rich report (accuracy bars, classification chips, table with eval/CPL/best move); `showReport()` renders from review data |
| `frontend/js/i18n.js` | added `review.*` and `toast.engineDown` keys (fa/en) |
| `frontend/index.html` | analysis progress bar (`#analyzing-progress-bar`), report modal now uses a `#report-content` div, `#engine-version` |
| `frontend/css/style.css` | report styles (`.rv-*`, `.acc-bar*`, `.chip*`, `.sym.best`) + `.analyzing-progress` |

Error UX: if the engine is unreachable the UI shows
`⚠️ Analysis engine is temporarily unavailable. Please try again later.`
and never falls back to the old analysis.

---

## 6. How the review is computed (move classification)

For every ply the engine evaluates the played move vs. the best move at fixed
depth/time; `eval_diff_cp` drives classification (blunder/mistake/inaccuracy/...).
`accuracy` and `cpl` are computed per move and summarized per side.
Note: because search time is capped (`time_per_move_ms`), scores may vary slightly
between runs (e.g. 94.3% vs 93.9%) — classifications are robust to that.

---

## 7. Test evidence (all green)

- **API-level (5 PGNs)**: `italian_blunder.pgn`, `sicilian_najdorf.pgn`,
  `legal_trap.pgn` (Légal), `scholars_mate.pgn`, `invalid_test.pgn`
  → field-level contract validated, classification counts correct, invalid PGN → 400.
- **Node contract mirror** of the frontend `normalizeReview()` for all 5 games → OK.
- **Headless-Chrome E2E (Légal)**: 13 plies rendered with symbols
  `📖 = = = 📖 ?! !! ?? ! 📖 ★`, report modal rows/book rows correct,
  **0 calls** to `analyze.php`, **0 JS exceptions**.
- **Headless-Chrome E2E (Italian, fixed legal line)**: 27 plies, book + `!!`/`??`
  classifications rendered, report table complete, 0 old-engine calls, 0 exceptions.
- **Engine-down E2E**: engine stopped → friendly toast, overlay hides, no crash.

Sample games live in `frontend\assets\ChessReviewEngine\sample_games\`.
Invalid-PGN handling is intentionally covered by `invalid_test.pgn`.

---

## 8. Notes / gotchas

- **Illegal SAN truncation**: python-chess stops at the first illegal move — a PGN
  with an illegal line will only analyze the legal prefix. `italian_blunder.pgn` was
  corrected for this (previously contained an illegal `10. Re1`).
- **`pythonw` quirk**: launching the server via bare `pythonw run_prod.py` can die
  silently in some hosted/sandboxed shells; the shipped launchers route through
  `start_server.bat` (detached console) which is stable. `start_hidden.vbs` uses that
  bat, so Windows logon autostart is reliable.
- Autostart is per-user (HKCU Run), not per-machine; Task Scheduler was not usable
  on this machine ("Access is denied" without admin).
- Changing `backend\.env` (port, depth, threads...) requires restarting the engine.
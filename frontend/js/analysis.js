/**
 * analysis.js - Advanced Chess Analysis Engine
 * Version: 5.3.0 - Final Production Ready
 */

(function () {
    'use strict';

    // ==============================================
    // 1. STATE & CONFIGURATION
    // ==============================================
    
    var state = {
        movetime: 1500,
        minTime: 600,
        token: 0,
        auto: false,
        autoTimer: null,
        lastFen: null,
        busy: false,
        useMock: false,
        showBook: true,
        engineAvailable: true,
        review: null,
        reviewing: false,
        depthLevels: [10, 15, 20, 25, 30],
        timeLevels: [400, 800, 1500, 3000, 5000],
        baseUrl: 'http://localhost:5050',
        engineInitialized: false,
        games: [],
        currentGameIndex: 0,
        currentPgn: null
    };

    var store = [];
    var START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

    // ==============================================
    // 2. THRESHOLDS
    // ==============================================
    
    var THRESHOLDS = {
        BEST_GAP: 10,
        EXCELLENT_MAX: 50,
        GOOD_MAX: 100,
        INACCURACY_MAX: 200,
        MISTAKE_MAX: 400,
        BLUNDER_MIN: 400,
        MISSED_WIN_GAP: 300,
        BRILLIANT_MAX_LOSS: 50,
        GREAT_IMPROVEMENT: 80
    };

    // ==============================================
    // 3. ANNOTATION TYPES
    // ==============================================
    
    var ANNOT = {
        BRILLIANT:   { symbol: '!!', cls: 'brilliant', label: 'Brilliant', score: 10, emoji: '💎' },
        GREAT:       { symbol: '!',  cls: 'great', label: 'Great', score: 9, emoji: '⭐' },
        BEST:        { symbol: '✓', cls: 'best', label: 'Best Move', score: 9, emoji: '👑' },
        EXCELLENT:   { symbol: '✓',  cls: 'excellent', label: 'Excellent', score: 8, emoji: '✅' },
        GOOD:        { symbol: '=',  cls: 'good', label: 'Good', score: 7, emoji: '👍' },
        INACCURACY:  { symbol: '?!', cls: 'inaccuracy', label: 'Inaccuracy', score: 5, emoji: '⚠️' },
        MISTAKE:     { symbol: '?',  cls: 'mistake', label: 'Mistake', score: 3, emoji: '❌' },
        BLUNDER:     { symbol: '??', cls: 'blunder', label: 'Blunder', score: 1, emoji: '💣' },
        BOOK:        { symbol: '📖', cls: 'book', label: 'Book Move', score: 9, emoji: '📖' },
        CHECKMATE:   { symbol: '#', cls: 'checkmate', label: 'Checkmate', score: 10, emoji: '♛' },
        MISS:        { symbol: '⌚', cls: 'miss', label: 'Missed Win', score: 10, emoji: '⌚' },
        FORCED:      { symbol: '🔒', cls: 'forced', label: 'Forced Move', score: 9, emoji: '🔒' }
    };

    var ENGINE_TO_ANNOT = {
        theory:     ANNOT.BOOK,
        brilliant:  ANNOT.BRILLIANT,
        best:       ANNOT.BEST,
        excellent:  ANNOT.EXCELLENT,
        great:      ANNOT.GREAT,
        good:       ANNOT.GOOD,
        inaccuracy: ANNOT.INACCURACY,
        mistake:    ANNOT.MISTAKE,
        blunder:    ANNOT.BLUNDER,
        forced:     ANNOT.FORCED
    };

    // ==============================================
    // 4. HELPERS
    // ==============================================

    function $(id) { 
        return document.getElementById(id); 
    }

    function whitePov(cp) {
        return cp;
    }

    function plain(san) {
        return san ? san.replace(/[!?=+]+/g, '').replace(/[#]$/g, '') : san;
    }

    function setBusy(busy) {
        state.busy = busy;
        var qAnalyzing = $('analyzing');
        var qDot = $('engine-status-dot');
        var qStatus = $('engine-status');
        var qProgressBar = $('analyzing-progress-bar');
        
        if (qAnalyzing) { 
            qAnalyzing.hidden = !busy; 
        }
        if (qDot) { 
            qDot.classList.toggle('analyzing', busy);
            qDot.classList.toggle('idle', !busy);
        }
        if (qStatus) {
            qStatus.textContent = busy ? 'در حال تحلیل...' : 'آماده';
        }
        if (qProgressBar && !busy) {
            qProgressBar.style.width = '0%';
        }
    }

    function getLegalMoves(fen) {
        try {
            var chess = new Chess(fen);
            return chess.moves({ verbose: true });
        } catch (e) {
            return [];
        }
    }

    function fenTurnColor(fen) {
        if (!fen) return null;
        if (fen.indexOf(' w ') >= 0) return 'w';
        if (fen.indexOf(' b ') >= 0) return 'b';
        return null;
    }

    function shuffle(arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
    }

    function _getPieceValue(type) {
        if (!type) return 0;
        var values = { 'p': 1, 'n': 3, 'b': 3, 'r': 5, 'q': 9, 'k': 0 };
        return values[type] || 0;
    }

    function sanFromUci(fen, uci) {
        if (!uci || uci.length < 4) return null;
        try {
            var chess = new Chess(fen);
            var mo = { from: uci.slice(0, 2), to: uci.slice(2, 4) };
            if (uci.length > 4) { 
                mo.promotion = uci[4].toLowerCase(); 
            }
            var r = chess.move(mo);
            if (r) { 
                return r.san; 
            }
        } catch (e) { /* ignore */ }
        return null;
    }

    // ==============================================
    // 5. ENGINE API CALLS
    // ==============================================

    function engineBaseUrl() {
        return state.baseUrl;
    }

    function engineEval(fen, ms, multiPv) {
        var url = engineBaseUrl() + '/api/position';
        var body = {
            fen: fen,
            movetime_ms: ms || 1200,
            multipv: multiPv || 1
        };

        return fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        })
        .then(function (r) {
            if (!r.ok) {
                return r.json().catch(function() { return {}; })
                    .then(function (errBody) {
                        throw new Error((errBody && errBody.detail) || 'HTTP ' + r.status);
                    });
            }
            return r.json();
        })
        .then(function (json) {
            if (!json || !json.best_move) {
                throw new Error('Invalid position analysis response');
            }

            var multi = (json.lines || []).map(function (line) {
                return {
                    uci: line.uci || '',
                    san: sanFromUci(fen, line.uci) || line.san || line.uci,
                    cp: (typeof line.cp === 'number') ? line.cp : 0,
                    mate: (typeof line.mate === 'number') ? line.mate : null,
                    depth: line.depth || 0,
                    pv: (line.pv && line.pv.length) ? line.pv : []
                };
            });

            var primary = multi[0] || {};
            var cp = (typeof json.cp === 'number') ? json.cp : (primary.cp || 0);
            var mate = (typeof json.mate === 'number') ? json.mate : (primary.mate || null);

            return {
                uci: json.best_move,
                san: sanFromUci(fen, json.best_move) || primary.san || json.best_move,
                mate: mate,
                cp: cp,
                white: whitePov(cp),
                depth: json.depth || 0,
                pv: (json.pv && json.pv.length) ? json.pv : (primary.pv || []),
                multiPv: multi
            };
        })
        .catch(function (err) {
            state.engineAvailable = false;
            var e = new Error('ENGINE_UNAVAILABLE');
            e.code = 'ENGINE_UNAVAILABLE';
            e.cause = err;
            throw e;
        });
    }

    // ==============================================
    // 6. PGN PARSING - توابع کامل
    // ==============================================

    /**
     * تجزیه PGN با چندین بازی - نسخه کامل
     */
    function parseMultiGamePGN(pgn) {
        if (!pgn || typeof pgn !== 'string') {
            return [];
        }
        
        var games = [];
        var lines = pgn.split('\n');
        var currentGame = '';
        var inGame = false;
        var headerCount = 0;
        var moveFound = false;
        
        for (var i = 0; i < lines.length; i++) {
            var line = lines[i];
            var trimmed = line.trim();
            
            // شروع بازی جدید با سرآیند
            if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
                // اگر در حال جمع‌آوری بازی قبلی هستیم و حرکت داشته، ذخیره کن
                if (inGame && moveFound && currentGame.trim().length > 0) {
                    games.push(currentGame.trim());
                    currentGame = '';
                    headerCount = 0;
                    moveFound = false;
                }
                inGame = true;
                currentGame += line + '\n';
                headerCount++;
                continue;
            }
            
            // خطوط حرکات
            if (trimmed.length > 0 && !trimmed.startsWith('[') && !trimmed.startsWith('{')) {
                // بررسی وجود حرکت در خط
                var hasMove = /\d+\./.test(trimmed) || /[a-h][1-8]/.test(trimmed);
                if (hasMove) {
                    moveFound = true;
                }
                if (inGame) {
                    currentGame += line + '\n';
                } else {
                    // اگر بازی بدون سرآیند شروع شده
                    inGame = true;
                    moveFound = true;
                    currentGame = line + '\n';
                }
                continue;
            }
            
            // خط خالی - پایان بازی
            if (trimmed === '' && inGame && currentGame.trim().length > 0 && moveFound) {
                // اگر حداقل یک حرکت داشته باشد
                var testMoves = extractMovesFromGame(currentGame);
                if (testMoves && testMoves.length > 1) {
                    games.push(currentGame.trim());
                }
                currentGame = '';
                inGame = false;
                moveFound = false;
                headerCount = 0;
            }
        }
        
        // آخرین بازی
        if (currentGame.trim().length > 0 && moveFound) {
            var testMoves = extractMovesFromGame(currentGame);
            if (testMoves && testMoves.length > 1) {
                games.push(currentGame.trim());
            } else {
                // اگر حرکتی پیدا نشد ولی سرآیند داشت
                var hasHeaders = currentGame.indexOf('[') !== -1;
                if (hasHeaders) {
                    // بررسی مجدد با روش دیگر
                    var altMoves = currentGame.match(/[a-h][1-8][a-h][1-8]|[a-h][1-8]=[NBRQ]|[NBRQK]?[a-h]?[1-8]?x?[a-h][1-8]|O-O-O|O-O/g);
                    if (altMoves && altMoves.length > 1) {
                        games.push(currentGame.trim());
                    }
                }
            }
        }
        
        // اگر هیچ بازی با سرآیند پیدا نشد، کل متن را یک بازی در نظر بگیر
        if (games.length === 0 && pgn.trim().length > 0) {
            var testMoves = extractMovesFromGame(pgn);
            if (testMoves && testMoves.length > 1) {
                games.push(pgn.trim());
            }
        }
        
        return games;
    }

    /**
     * استخراج هدرهای یک بازی
     */
    function extractGameHeaders(gamePgn) {
        var headers = {};
        var lines = gamePgn.split('\n');
        
        for (var i = 0; i < lines.length; i++) {
            var line = lines[i].trim();
            if (line.startsWith('[') && line.endsWith(']')) {
                var match = line.match(/\[(\w+)\s+"([^"]*)"\]/);
                if (match) {
                    headers[match[1]] = match[2];
                }
            }
        }
        
        return headers;
    }

    /**
     * استخراج حرکات از یک بازی PGN - نسخه قوی
     */
    function extractMovesFromGame(gamePgn) {
        if (!gamePgn || typeof gamePgn !== 'string') {
            return [];
        }
        
        var moves = [];
        var lines = gamePgn.split('\n');
        
        // الگوهای تشخیص حرکت
        var movePatterns = [
            /^[a-h][1-8]$/,           // e4
            /^[a-h][1-8][a-h][1-8]$/, // e2e4
            /^[NBRQK][a-h]?[1-8]?x?[a-h][1-8]$/, // Nf3, Qxe5
            /^[a-h]x[a-h][1-8]$/,     // exd5
            /^[a-h][1-8]=[NBRQ]$/,    // e8=Q
            /^O-O$/,                  // Castling kingside
            /^O-O-O$/                 // Castling queenside
        ];
        
        function isValidMove(move) {
            if (!move || move.length === 0) return false;
            var clean = move.replace(/[+#?!=]/g, '');
            if (clean.length === 0) return false;
            for (var i = 0; i < movePatterns.length; i++) {
                if (movePatterns[i].test(clean)) {
                    return true;
                }
            }
            return false;
        }
        
        for (var i = 0; i < lines.length; i++) {
            var line = lines[i].trim();
            if (line.startsWith('[')) continue;
            if (line.length === 0) continue;
            if (line.startsWith('{') || line.startsWith(';') || line.startsWith('(')) continue;
            
            // حذف شماره‌های حرکت
            var cleanLine = line;
            cleanLine = cleanLine.replace(/\d+\.\.\./g, '');
            cleanLine = cleanLine.replace(/\d+\./g, '');
            cleanLine = cleanLine.replace(/\{[^}]*\}/g, '');
            cleanLine = cleanLine.replace(/;.*$/g, '');
            cleanLine = cleanLine.trim();
            
            if (cleanLine.length === 0) continue;
            
            var parts = cleanLine.split(/\s+/);
            for (var j = 0; j < parts.length; j++) {
                var part = parts[j].trim();
                if (part.length === 0) continue;
                var cleanPart = part.replace(/[+#?!=]/g, '');
                if (cleanPart.length === 0) continue;
                if (isValidMove(cleanPart)) {
                    moves.push(cleanPart);
                }
            }
        }
        
        // اگر حرکتی پیدا نشد، با regex مستقیم
        if (moves.length === 0) {
            var moveRegex = /[a-h][1-8][a-h][1-8]|[a-h][1-8]=[NBRQ]|[NBRQK]?[a-h]?[1-8]?x?[a-h][1-8]|O-O-O|O-O/g;
            var found = gamePgn.match(moveRegex);
            if (found) {
                for (var k = 0; k < found.length; k++) {
                    var m = found[k];
                    if (m && m.length > 0) {
                        var clean = m.replace(/[+#?!=]/g, '');
                        if (clean.length > 0) {
                            moves.push(clean);
                        }
                    }
                }
            }
        }
        
        return moves;
    }

    /**
     * ساخت PGN استاندارد برای ارسال به سرور
     */
    function buildStandardPGN(moves, headers) {
        headers = headers || {};
        
        var pgn = '';
        pgn += '[Event "' + (headers.Event || 'Analysis') + '"]\n';
        pgn += '[Site "' + (headers.Site || '?') + '"]\n';
        pgn += '[Date "' + (headers.Date || new Date().toISOString().slice(0, 10).replace(/-/g, '.')) + '"]\n';
        pgn += '[Round "' + (headers.Round || '-') + '"]\n';
        pgn += '[White "' + (headers.White || 'White') + '"]\n';
        pgn += '[Black "' + (headers.Black || 'Black') + '"]\n';
        pgn += '[Result "' + (headers.Result || '*') + '"]\n';
        pgn += '\n';
        
        // حرکات را به صورت جفت‌های سفید-سیاه مرتب کن
        var moveText = '';
        for (var i = 0; i < moves.length; i++) {
            if (i % 2 === 0) {
                moveText += (Math.floor(i / 2) + 1) + '. ';
            }
            moveText += moves[i] + ' ';
        }
        pgn += moveText.trim();
        
        return pgn;
    }

    /**
     * فرمت‌سازی PGN برای API
     */
    function formatPGNForAPI(pgn) {
        if (!pgn || typeof pgn !== 'string') return '';
        
        // ابتدا حرکات را استخراج کن
        var moves = extractMovesFromGame(pgn);
        if (!moves || moves.length === 0) {
            return '';
        }
        
        // هدرها را استخراج کن
        var headers = extractGameHeaders(pgn);
        
        // PGN استاندارد بساز
        return buildStandardPGN(moves, headers);
    }

    // ==============================================
    // 7. analyzePGN
    // ==============================================

    function validatePGN(pgn) {
        if (!pgn || typeof pgn !== 'string') {
            return { valid: false, error: 'PGN نمی‌تواند خالی باشد' };
        }
        
        var trimmed = pgn.trim();
        if (trimmed.length === 0) {
            return { valid: false, error: 'PGN نمی‌تواند خالی باشد' };
        }
        
        var moveRegex = /[1-9][0-9]*\./;
        if (!moveRegex.test(trimmed)) {
            var simpleMoveRegex = /[a-h][1-8][a-h][1-8]|[O-O]|[O-O-O]/;
            if (!simpleMoveRegex.test(trimmed)) {
                return { valid: false, error: 'PGN معتبر نیست - حرکتی یافت نشد' };
            }
        }
        
        return { valid: true, error: null };
    }

    function formatPGNForAPI(pgn) {
        if (!pgn || typeof pgn !== 'string') return '';
        
        var cleaned = pgn.replace(/\s+/g, ' ').trim();
        
        if (!cleaned.startsWith('[')) {
            var moves = extractMovesFromGame(cleaned);
            if (moves && moves.length > 0) {
                return '[Event "Analysis"]\n[Site "?"]\n[Date "' + new Date().toISOString().slice(0, 10).replace(/-/g, '.') + '"]\n[Round "-"]\n[White "White"]\n[Black "Black"]\n[Result "*"]\n\n' + moves.join(' ');
            }
            return cleaned;
        }
        
        var lines = cleaned.split('\n');
        var headers = [];
        var moves = [];
        
        for (var i = 0; i < lines.length; i++) {
            var line = lines[i].trim();
            if (line.startsWith('[') && line.endsWith(']')) {
                headers.push(line);
            } else if (line.length > 0 && !line.startsWith('[')) {
                var cleanLine = line.replace(/[0-9]+\.\.\./g, '').replace(/[0-9]+\./g, '').trim();
                if (cleanLine.length > 0) {
                    var parts = cleanLine.split(/\s+/);
                    for (var j = 0; j < parts.length; j++) {
                        var part = parts[j].trim().replace(/[+#?!]/g, '');
                        if (part && part.length > 0) {
                            moves.push(part);
                        }
                    }
                }
            }
        }
        
        if (moves.length === 0) {
            return cleaned;
        }
        
        var result = headers.join('\n');
        if (headers.length > 0) {
            result += '\n\n';
        }
        result += moves.join(' ');
        return result;
    }

    /**
     * analyzePGN - نسخه با روش جایگزین برای دریافت نتیجه
     */
    function analyzePGN(pgn, opts, callbacks) {
        opts = opts || {};
        callbacks = callbacks || {};
        var base = engineBaseUrl();
        var defaults = { depth: 14, timePerMove: 200, pollInterval: 3000, maxWait: 120000 };
        var depth = opts.depth || defaults.depth;
        var timePerMove = opts.timePerMove || defaults.timePerMove;

        // ===== بررسی PGN =====
        if (!pgn || typeof pgn !== 'string' || pgn.trim().length === 0) {
            var err = new Error('INVALID_PGN');
            err.code = 'INVALID_PGN';
            err.detail = 'PGN is empty';
            return Promise.reject(err);
        }

        // ===== استخراج حرکات =====
        var moves = extractMovesFromGame(pgn);
        
        if (!moves || moves.length === 0) {
            console.error('❌ No moves found in PGN');
            var err = new Error('INVALID_PGN');
            err.code = 'INVALID_PGN';
            err.detail = 'PGN contains no moves';
            return Promise.reject(err);
        }

        // ===== ساخت PGN استاندارد =====
        var headers = extractGameHeaders(pgn);
        var standardPgn = buildStandardPGN(moves, headers);
        
        if (!standardPgn || standardPgn.trim().length === 0) {
            console.error('❌ Failed to build standard PGN');
            var err = new Error('INVALID_PGN');
            err.code = 'INVALID_PGN';
            err.detail = 'Failed to build PGN';
            return Promise.reject(err);
        }

        console.log('📤 Sending analyze request:', {
            pgn_length: standardPgn.length,
            move_count: moves.length,
            depth: depth,
            timePerMove: timePerMove
        });
        
        // ===== ارسال به سرور =====
        var requestBody = {
            pgn: standardPgn,
            engine_depth: parseInt(depth) || 14,
            time_per_move_ms: parseInt(timePerMove) || 200
        };

        return fetch(base + '/api/analyze', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(requestBody)
        })
        .then(function (r) {
            console.log('📥 Response status:', r.status);
            
            if (r.status === 400 || r.status === 422) {
                return r.json().catch(function() { return {}; })
                    .then(function (errBody) {
                        console.error('❌ API Error:', errBody);
                        var e = new Error('INVALID_PGN');
                        e.code = 'INVALID_PGN';
                        e.detail = (errBody && errBody.detail) || 'Invalid PGN format';
                        throw e;
                    });
            }
            if (!r.ok) {
                return r.json().catch(function() { return {}; })
                    .then(function (errBody) {
                        var e = new Error('ENGINE_UNAVAILABLE');
                        e.code = 'ENGINE_UNAVAILABLE';
                        e.detail = (errBody && errBody.detail) || 'HTTP ' + r.status;
                        throw e;
                    });
            }
            return r.json();
        })
        .then(function (startResp) {
            console.log('📥 Analysis started:', startResp);
            
            if (!startResp || !startResp.task_id) { 
                throw new Error('ENGINE_UNAVAILABLE'); 
            }
            state.engineAvailable = true;
            return startResp;
        })
        .then(function (startResp) {
            return new Promise(function (resolve, reject) {
                var taskId = startResp.task_id;
                var totalMoves = startResp.total_moves || moves.length;
                var startedAt = Date.now();
                var timer = null;
                var settled = false;
                var pollCount = 0;
                var lastProgress = 0;

                function finish(fn, arg) {
                    if (settled) { return; }
                    settled = true;
                    if (timer) { clearTimeout(timer); }
                    fn(arg);
                }

                function updateProgress(progress) {
                    if (progress && progress > lastProgress) {
                        lastProgress = progress;
                        if (callbacks.onProgress) {
                            callbacks.onProgress(progress);
                        }
                        var bar = document.getElementById('analyzing-progress-bar');
                        if (bar) {
                            bar.style.width = Math.min(100, progress) + '%';
                        }
                        var txt = document.getElementById('analyzing-text');
                        if (txt) {
                            txt.textContent = 'تحلیل بازی... ' + Math.round(progress) + '%';
                        }
                    }
                }

                function poll() {
                    pollCount++;
                    var elapsed = Date.now() - startedAt;
                    
                    console.log('🔄 Polling task ' + taskId + ' (attempt ' + pollCount + ', elapsed ' + (elapsed/1000).toFixed(1) + 's)');
                    
                    if (elapsed > defaults.maxWait) {
                        var e = new Error('ENGINE_TIMEOUT');
                        e.code = 'ENGINE_TIMEOUT';
                        finish(reject, e);
                        return;
                    }
                    
                    // ===== روش 1: تلاش با endpoint اصلی =====
                    var statusUrl = base + '/api/game/' + taskId;
                    
                    fetch(statusUrl, { 
                        headers: { 'Accept': 'application/json' } 
                    })
                    .then(function (r) {
                        if (r.status === 404) {
                            // ===== روش 2: اگر 404 بود، با POST به /api/analyze/status =====
                            console.log('⚠️ Game endpoint returned 404, trying alternative...');
                            return fetch(base + '/api/analyze/status', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ task_id: taskId })
                            });
                        }
                        return r;
                    })
                    .then(function (r) {
                        if (r.status === 404) {
                            // هنوز آماده نیست
                            updateProgress(Math.min(90, 20 + (pollCount * 2)));
                            timer = setTimeout(poll, defaults.pollInterval);
                            return null;
                        }
                        if (r.status === 202 || r.status === 200) {
                            return r.json();
                        }
                        if (!r.ok) {
                            throw new Error('HTTP ' + r.status);
                        }
                        return r.json();
                    })
                    .then(function (result) {
                        if (!result || result === null) { return; }
                        
                        console.log('📥 Poll result:', result);
                        
                        // بررسی اینکه آیا تحلیل کامل شده
                        if (result.status === 'completed' || result.moves || result.ready) {
                            console.log('✅ Analysis complete!');
                            updateProgress(100);
                            var review = normalizeReview(result, startResp);
                            finish(resolve, review);
                        } else if (result.status === 'failed' || result.error) {
                            var e = new Error('ANALYSIS_FAILED');
                            e.code = 'ANALYSIS_FAILED';
                            e.detail = result.error || result.message || 'Analysis failed';
                            finish(reject, e);
                        } else {
                            // هنوز در حال پردازش
                            if (result.progress) {
                                updateProgress(result.progress);
                            }
                            timer = setTimeout(poll, defaults.pollInterval);
                        }
                    })
                    .catch(function (err) {
                        if (settled) { return; }
                        console.warn('Poll error:', err);
                        // اگر خطا داشت، دوباره تلاش کن
                        timer = setTimeout(poll, defaults.pollInterval);
                        if (callbacks.onError) { callbacks.onError(err); }
                    });
                }

                // شروع polling بعد از 2 ثانیه
                timer = setTimeout(poll, 2000);
            });
        });
    }

    /**
     * normalizeReview - تبدیل پاسخ سرور به ساختار استاندارد
     */
    function normalizeReview(result, startResp) {
        var store2 = [];
        var moves = result.moves || [];
        
        // اگر moves وجود ندارد ولی result مستقیم داده شده
        if (!moves || moves.length === 0) {
            // بررسی اگر result خودش شامل تحلیل است
            if (result.analysis || result.review) {
                var data = result.analysis || result.review;
                moves = data.moves || [];
            }
        }

        moves.forEach(function (m, index) {
            var annot = ENGINE_TO_ANNOT[m.classification] || ANNOT.EXCELLENT;
            var idx = m.index !== undefined ? m.index : index;
            store2[idx] = {
                sym: annot.symbol,
                cls: annot.cls,
                whiteCp: m.engine ? m.engine.played_eval_cp : 0,
                bestUci: m.engine ? (m.engine.best_move || '') : '',
                bestSan: (m.engine && m.engine.best_move) ? sanFromUci(m.fen_before, m.engine.best_move) : '',
                san: m.san || '',
                accuracy: (typeof m.accuracy === 'number') ? m.accuracy : 100,
                diffCp: m.engine ? (m.engine.eval_diff_cp || 0) : 0,
                classification: m.classification || 'good',
                opening: !!m.opening,
                fen_before: m.fen_before || ''
            };
        });

        var headers = result.headers || {};
        var summary = result.summary || { white: {}, black: {} };

        var whiteAccuracy = 0;
        var blackAccuracy = 0;
        var whiteStats = {};
        var blackStats = {};
        
        if (summary.white) {
            whiteAccuracy = summary.white.accuracy || 0;
            whiteStats = summary.white;
        }
        if (summary.black) {
            blackAccuracy = summary.black.accuracy || 0;
            blackStats = summary.black;
        }

        return {
            task_id: result.task_id || (startResp && startResp.task_id) || '',
            headers: headers,
            moves: moves,
            summary: summary,
            store: store2,
            whiteName: headers.White || 'White',
            blackName: headers.Black || 'Black',
            result: headers.Result || '*',
            event: headers.Event || '',
            whiteAccuracy: whiteAccuracy,
            blackAccuracy: blackAccuracy,
            whiteStats: whiteStats,
            blackStats: blackStats
        };
    }

    /**
     * checkEngineHealth - بررسی سلامت موتور
     */
    function checkEngineHealth() {
        var base = engineBaseUrl();
        
        return fetch(base + '/api/health', { 
            headers: { 'Accept': 'application/json' } 
        })
        .then(function (r) { 
            if (!r.ok) throw new Error('HTTP ' + r.status);
            return r.json(); 
        })
        .then(function (json) {
            state.engineAvailable = !!(json && json.engine_available);
            state.engineInitialized = true;
            var dot = document.getElementById('engine-status-dot');
            if (dot) {
                dot.classList.remove('analyzing');
                dot.classList.add(state.engineAvailable ? 'idle' : 'busy');
            }
            var statusEl = document.getElementById('engine-status');
            if (statusEl) {
                statusEl.textContent = state.engineAvailable ? 'ChessReview Engine' : 'موتور در دسترس نیست';
            }
            console.log('✅ Engine health check:', state.engineAvailable);
            return state.engineAvailable;
        })
        .catch(function (err) {
            state.engineAvailable = false;
            state.engineInitialized = true;
            var dot = document.getElementById('engine-status-dot');
            if (dot) { 
                dot.classList.remove('analyzing');
                dot.classList.add('busy'); 
            }
            var statusEl = document.getElementById('engine-status');
            if (statusEl) { 
                statusEl.textContent = 'موتور در دسترس نیست'; 
            }
            console.warn('⚠️ Engine health check failed:', err);
            return false;
        });
    }

    // ==============================================
    // 8. GENERATE ANNOTATION
    // ==============================================

    function isRealSacrificeMove(fen, move, pre, post) {
        try {
            var chess = new Chess(fen);
            var movedPiece = chess.get(move.from);
            if (!movedPiece) return false;
            
            var movedValue = _getPieceValue(movedPiece.type);
            var capturedValue = 0;
            
            if (move.captured) {
                capturedValue = _getPieceValue(move.captured);
            }
            
            if (move.captured && capturedValue < movedValue) {
                return true;
            }
            
            if (movedValue >= 3 && !move.captured) {
                var improvement = post.white - pre.white;
                if (improvement >= 50) {
                    return true;
                }
            }
            
            return false;
        } catch (e) {
            return false;
        }
    }

    function isRealWinOpportunity(fen, pre, post) {
        try {
            var chess = new Chess(fen);
            var legalMoves = chess.moves({ verbose: true });
            
            if (pre.white >= 300) return true;
            
            for (var i = 0; i < Math.min(legalMoves.length, 5); i++) {
                var test = chess.copy();
                var result = test.move(legalMoves[i]);
                if (result) {
                    var materialDiff = _estimateMaterial(test);
                    if (materialDiff >= 3) {
                        return true;
                    }
                }
            }
            return false;
        } catch (e) {
            return false;
        }
    }

    function _estimateMaterial(chess) {
        var whiteMaterial = 0;
        var blackMaterial = 0;
        var board = chess.board();
        
        for (var row = 0; row < 8; row++) {
            for (var col = 0; col < 8; col++) {
                var piece = board[row][col];
                if (piece) {
                    var value = _getPieceValue(piece.type);
                    if (piece.color === 'w') {
                        whiteMaterial += value;
                    } else {
                        blackMaterial += value;
                    }
                }
            }
        }
        return whiteMaterial - blackMaterial;
    }

    function isForcedMove(fen, move) {
        try {
            var chess = new Chess(fen);
            var moves = chess.moves({ verbose: true });
            
            if (moves.length === 1) {
                return true;
            }
            
            var isInCheck = chess.inCheck();
            if (isInCheck) {
                var reasonableMoves = moves.filter(function(m) {
                    var test = chess.copy();
                    var result = test.move(m);
                    if (!result) return false;
                    return !test.inCheck();
                });
                if (reasonableMoves.length === 1 && reasonableMoves[0].san === move.san) {
                    return true;
                }
            }
            return false;
        } catch (e) {
            return false;
        }
    }

    function generateAnnotation(mv, pre, post, preFen) {
        var bestSan = plain(pre.san);
        var userSan = plain(mv.san);
        var moverWhite = mv.color === 'w';
        var isCheckmate = mv.san && mv.san.indexOf('#') !== -1;

        if (isCheckmate) {
            return ANNOT.CHECKMATE;
        }

        var legalMoves = getLegalMoves(preFen);
        if (legalMoves.length === 1) {
            return ANNOT.FORCED;
        }
        
        var forced = isForcedMove(preFen, mv);
        if (forced) {
            return ANNOT.FORCED;
        }

        var same = userSan === bestSan;
        
        if (same) {
            var improvement = post.white - pre.white;
            var isGoodImprovement = moverWhite ? (improvement >= 0) : (improvement <= 0);
            var absImprovement = Math.abs(improvement);
            
            var isRealSacrifice = isRealSacrificeMove(preFen, mv, pre, post);
            
            if (isRealSacrifice && absImprovement < THRESHOLDS.BRILLIANT_MAX_LOSS) {
                return ANNOT.BRILLIANT;
            }
            
            if (isGoodImprovement && absImprovement >= THRESHOLDS.GREAT_IMPROVEMENT) {
                return ANNOT.GREAT;
            }
            
            if (isGoodImprovement && absImprovement >= 10) {
                return ANNOT.BEST;
            }
            
            if (absImprovement < THRESHOLDS.EXCELLENT_MAX) {
                return ANNOT.EXCELLENT;
            }
            
            if (absImprovement < THRESHOLDS.GOOD_MAX) {
                return ANNOT.GOOD;
            }
            
            return ANNOT.INACCURACY;
        }

        var loss = pre.white - post.white;
        var moverLoss = moverWhite ? loss : -loss;
        var absLoss = Math.abs(moverLoss);

        if (absLoss >= THRESHOLDS.MISSED_WIN_GAP) {
            var isRealWin = isRealWinOpportunity(preFen, pre, post);
            if (isRealWin) {
                return ANNOT.MISS;
            }
        }

        if (absLoss < 50) {
            return ANNOT.GOOD;
        }
        
        if (absLoss < 100) {
            return ANNOT.EXCELLENT;
        }
        
        if (absLoss < 200) {
            return ANNOT.INACCURACY;
        }
        
        if (absLoss < 400) {
            return ANNOT.MISTAKE;
        }
        
        return ANNOT.BLUNDER;
    }

    // ==============================================
    // 9. SUGGESTIONS
    // ==============================================

    function legalByUci(fen) {
        var tmp;
        try { 
            tmp = new Chess(fen); 
        } catch (e) { 
            return { moves: [], byUci: {} }; 
        }
        var moves = tmp.moves({ verbose: true });
        var byUci = {};
        moves.forEach(function (m) { 
            byUci[m.from + m.to] = m; 
        });
        return { moves: moves, byUci: byUci };
    }

    function buildSuggestions(fen, engineMulti, count, forColor) {
        var info = legalByUci(fen);
        var out = [];
        var used = {};

        function push(move, score) {
            if (!move) return;
            var key = move.from + move.to;
            if (used[key]) return;
            used[key] = true;

            if (typeof score === 'number' && forColor === 'b') {
                score = -score;
            }
            out.push({
                from: move.from,
                to: move.to,
                san: move.san,
                score: (typeof score === 'number') ? score : 0,
                color: forColor || 'w',
                isCapture: !!move.captured,
                isCheck: move.san && move.san.indexOf('+') !== -1,
                isMate: move.san && move.san.indexOf('#') !== -1
            });
        }

        if (engineMulti && engineMulti.length) {
            for (var i = 0; i < engineMulti.length && out.length < count; i++) {
                var em = engineMulti[i];
                var mv = info.byUci[em.uci] || info.byUci[(em.from || '') + (em.to || '')];
                if (!mv && em.san) {
                    for (var k = 0; k < info.moves.length; k++) {
                        if (info.moves[k].san === em.san) { 
                            mv = info.moves[k]; 
                            break; 
                        }
                    }
                }
                if (mv) { 
                    push(mv, em.cp); 
                }
            }
        }

        if (out.length < count && info.moves.length) {
            var fallback = shuffle(info.moves);
            for (var f = 0; f < fallback.length && out.length < count; f++) {
                var score = 0;
                if (fallback[f].captured) score += 30;
                if (fallback[f].san && fallback[f].san.indexOf('+') !== -1) score += 20;
                if (fallback[f].san && fallback[f].san.indexOf('#') !== -1) score += 100;
                push(fallback[f], score);
            }
        }

        return out.slice(0, count);
    }

    function generateSuggestions(fen, count, forColor) {
        count = count || 3;
        forColor = forColor || fenTurnColor(fen) || 'w';
        
        return engineEval(fen, state.movetime, count)
            .then(function (result) {
                return buildSuggestions(fen, result.multiPv, count, forColor);
            })
            .catch(function (err) {
                console.warn('Suggestions unavailable:', err);
                return [];
            });
    }

    // ==============================================
    // 10. UI UPDATE
    // ==============================================

    function updateEvalBar(whiteCp) {
        var qWhite = $('eval-white');
        var qEvalLabel = $('eval-label');
        var qIndicator = $('eval-indicator');

        if (!qWhite) return;

        var pawns = whiteCp / 100;
        var pct = Math.max(0, Math.min(100, Math.round(((pawns + 10) / 20) * 100)));
        qWhite.style.height = pct + '%';

        if (qEvalLabel) {
            qEvalLabel.textContent = (pawns >= 0 ? '+' : '') + pawns.toFixed(2);
            qEvalLabel.style.color = pawns > 0.5 ? '#22c55e' : pawns < -0.5 ? '#ef4444' : '#f59e0b';
        }

        if (qIndicator) {
            qIndicator.style.top = (100 - pct) + '%';
        }
    }

    function setBestMoveText(res) {
        var qBestMove = $('best-move');
        var qBestScore = $('best-score');
        var qPvMoves = $('pv-moves');

        if (qBestMove) {
            qBestMove.textContent = (res && res.san) ? res.san : '–';
        }

        if (qBestScore) {
            if (res && res.mate) {
                qBestScore.textContent = 'M' + Math.abs(res.mate);
            } else if (res && res.cp !== undefined) {
                qBestScore.textContent = (res.cp >= 0 ? '+' : '') + (res.cp / 100).toFixed(2);
            } else {
                qBestScore.textContent = '–';
            }
        }

        if (qPvMoves && res && res.pv && res.pv.length > 0) {
            var pvMoves = res.pv.slice(0, 5).join(' ');
            qPvMoves.textContent = pvMoves;
        } else if (qPvMoves) {
            qPvMoves.textContent = '–';
        }
    }

    function updateShapes(bestUci) {
        var shapes = [];
        if (bestUci && bestUci.length >= 4) {
            shapes.push({
                orig: bestUci.slice(0, 2),
                dest: bestUci.slice(2, 4),
                brush: 'green'
            });
        }
        if (window.Game && window.Game.inCheck && window.Game.inCheck()) {
            var k = window.Game.inCheckKing ? window.Game.inCheckKing() : null;
            if (k) {
                shapes.push({
                    orig: k,
                    brush: 'paleRed'
                });
            }
        }
        if (window.Game && window.Game.setShapes) {
            window.Game.setShapes(shapes);
        }
    }

    // ==============================================
    // 11. MOVE LIST
    // ==============================================

    function renderMoves() {
        var qMoveList = $('move-list');
        var qMoveCount = $('move-count');
        if (!qMoveList) return;

        var history = window.Game ? window.Game.history() : [];
        var cursor = window.Game ? window.Game.cursor() : 0;
        
        qMoveList.innerHTML = '';

        for (var i = 0; i < history.length; i++) {
            var mv = history[i];
            var res = store[i] || {};
            
            var numSpan = document.createElement('span');
            numSpan.className = 'move-number';
            numSpan.textContent = (i % 2 === 0) ? (Math.floor(i / 2) + 1) + '.' : '';
            
            var moveSpan = document.createElement('span');
            moveSpan.className = 'move';
            if (i === cursor - 1) {
                moveSpan.classList.add('active');
            }
            if (res.cls === 'book') {
                moveSpan.classList.add('book');
            }
            
            var displaySan = mv.san || '';
            if (res.sym && res.cls !== 'book') {
                displaySan += ' ' + res.sym;
            }
            moveSpan.textContent = displaySan;
            
            if (numSpan.textContent) {
                qMoveList.appendChild(numSpan);
            }
            qMoveList.appendChild(moveSpan);
            
            var space = document.createTextNode(' ');
            qMoveList.appendChild(space);

            (function (idx) {
                moveSpan.addEventListener('click', function () {
                    if (window.Game && window.Game.gotoMove) {
                        window.Game.gotoMove(idx + 1);
                        if (window.Analysis) { 
                            window.Analysis.onPositionChanged(); 
                        }
                    }
                });
            })(i);
        }

        var lastChild = qMoveList.lastChild;
        if (lastChild && lastChild.nodeType === Node.ELEMENT_NODE) {
            lastChild.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        } else {
            var lastElement = qMoveList.lastElementChild;
            if (lastElement) {
                lastElement.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            }
        }

        if (qMoveCount) { 
            qMoveCount.textContent = history.length; 
        }
        updateStats(history);
    }

    function updateStats(history) {
        var moves = history.length;
        var captures = history.filter(function(m) { return m.captured; }).length;
        var checks = history.filter(function(m) { return m.san && m.san.indexOf('+') !== -1; }).length;

        var qMoves = $('stat-moves');
        var qCaptures = $('stat-captures');
        var qChecks = $('stat-checks');
        var qAccuracy = $('stat-accuracy');

        if (qMoves) qMoves.textContent = moves;
        if (qCaptures) qCaptures.textContent = captures;
        if (qChecks) qChecks.textContent = checks;

        if (qAccuracy && moves > 0) {
            var goodMoves = store.filter(function(r) {
                return r && (r.cls === 'brilliant' || r.cls === 'great' || 
                           r.cls === 'excellent' || r.cls === 'good' || 
                           r.cls === 'best' || r.cls === 'book');
            }).length;
            var accuracy = Math.round((goodMoves / moves) * 100);
            qAccuracy.textContent = accuracy + '%';
        }
    }

    // ==============================================
    // 12. CORE: ON USER MOVE
    // ==============================================

    function onUserMove(mv, callback) {
        var token = ++state.token;
        var preFen = state.lastFen || START_FEN;
        var postFen = window.Game ? window.Game.fen() : START_FEN;

        setBusy(true);

        if (window.Game && window.Game.clearSuggestedMoves) {
            window.Game.clearSuggestedMoves();
        }

        Promise.all([
            engineEval(preFen, state.movetime),
            engineEval(postFen, state.minTime)
        ]).then(function (res) {
            if (token !== state.token) { return; }
            setBusy(false);

            var pre = res[0];
            var post = res[1];

            var cursor = window.Game ? window.Game.cursor() : 0;
            store.length = Math.max(0, cursor);
            var idx = cursor - 1;

            var annotation = generateAnnotation(mv, pre, post, preFen);

            if (idx >= 0) {
                store[idx] = {
                    sym: annotation.symbol,
                    cls: annotation.cls,
                    whiteCp: post.white,
                    bestUci: pre.uci,
                    san: mv.san,
                    bestSan: pre.san,
                    classification: annotation.cls,
                    accuracy: null,
                    diffCp: pre.white - post.white,
                    fen_before: preFen
                };
            }

            updateEvalBar(post.white);
            setBestMoveText(pre);
            updateShapes(pre.uci);
            renderMoves();

            state.lastFen = postFen;

            if (callback) { 
                callback(annotation, null); 
            }

            var nextTurn = null;
            if (window.Game && !window.Game.isGameOver()) {
                nextTurn = fenTurnColor(window.Game.fen());
            }

            if (nextTurn && !state.auto) {
                generateSuggestions(window.Game.fen(), 3, nextTurn)
                    .then(function (suggestions) {
                        if (token !== state.token) { return; }
                        if (window.Game && window.Game.showSuggestedMoves) {
                            window.Game.showSuggestedMoves(suggestions);
                        }
                    })
                    .catch(function (err) {
                        console.warn('Suggestions failed:', err);
                        if (window.Game && window.Game.clearSuggestedMoves) {
                            window.Game.clearSuggestedMoves();
                        }
                    });
            }

            if (window.Game && window.Game.isGameOver()) {
                renderMoves();
                if (window.showToast) {
                    window.showToast('🏁 بازی تمام شد!');
                }
            }

        }).catch(function (err) {
            if (token !== state.token) { return; }
            setBusy(false);
            console.error('Analysis failed:', err);
            if (window.showToast) {
                window.showToast('⚠️ تحلیل موقتاً در دسترس نیست');
            }
            if (window.Game && window.Game.clearSuggestedMoves) {
                window.Game.clearSuggestedMoves();
            }
        });
    }

    // ==============================================
    // 13. AUTO-PLAY
    // ==============================================

    function scheduleEngine() {
        if (state.auto && window.Game && !window.Game.isGameOver()) {
            state.autoTimer = setTimeout(engineStep, 1200);
        }
    }

    function engineStep() {
        if (!state.auto || !window.Game || window.Game.isGameOver()) { 
            if (state.auto && window.Game && window.Game.isGameOver()) {
                setBusy(false);
                if (window.showToast) {
                    window.showToast('🏁 بازی خودکار تمام شد!');
                }
            }
            return; 
        }

        var fen = window.Game.fen();
        state.lastFen = fen;
        setBusy(true);

        engineEval(fen, state.movetime).then(function (pre) {
            var move = window.Game.applyUCI(pre.uci);
            if (!move) {
                state.auto = false;
                if (window.showToast) {
                    window.showToast('⏸️ حالت خودکار متوقف شد');
                }
                setBusy(false);
                return null;
            }

            var postFen = window.Game.fen();
            return engineEval(postFen, state.minTime).then(function (post) {
                var cursor = window.Game.cursor();
                store.length = Math.max(0, cursor);
                var idx = cursor - 1;
                if (idx >= 0) {
                    store[idx] = {
                        sym: ANNOT.GOOD.symbol,
                        cls: ANNOT.GOOD.cls,
                        whiteCp: post.white,
                        bestUci: pre.uci,
                        san: move.san,
                        bestSan: pre.san,
                        fen_before: fen
                    };
                }

                window.Game.setShapes([]);
                updateEvalBar(post.white);
                setBestMoveText(pre);
                renderMoves();
                state.lastFen = postFen;
            });
        }).then(function () {
            setBusy(false);
            if (state.auto) { 
                scheduleEngine(); 
            }
        }).catch(function (err) {
            console.error('Auto-play error:', err);
            setBusy(false);
            state.auto = false;
            var autoBtn = $('btn-auto');
            if (autoBtn) {
                autoBtn.innerHTML = '<i class="fas fa-play"></i>';
                autoBtn.classList.remove('active');
            }
            if (window.showToast) {
                window.showToast('⏸️ حالت خودکار متوقف شد');
            }
        });
    }

    // ==============================================
    // 14. GAME MANAGEMENT
    // ==============================================

    /**
     * بارگذاری و تجزیه یک فایل PGN با چندین بازی
     */
    function loadMultiGamePGN(pgn) {
        console.log('📚 Parsing PGN with multiple games...');
        
        // بررسی وجود تابع parseMultiGamePGN
        if (typeof parseMultiGamePGN === 'undefined') {
            console.error('❌ parseMultiGamePGN is not defined!');
            if (window.showToast) {
                window.showToast('❌ خطا در解析 PGN');
            }
            return [];
        }
        
        var games = parseMultiGamePGN(pgn);
        
        if (!games || games.length === 0) {
            console.warn('⚠️ No games found in PGN');
            if (window.showToast) {
                window.showToast('⚠️ هیچ بازی معتبری در PGN یافت نشد');
            }
            return [];
        }
        
        console.log('📚 Found ' + games.length + ' game(s) in PGN');
        
        // فیلتر کردن بازی‌های معتبر (حداقل 2 حرکت داشته باشند)
        var validGames = [];
        var skippedCount = 0;
        
        for (var i = 0; i < games.length; i++) {
            var game = games[i];
            var moves = extractMovesFromGame(game);
            var headers = extractGameHeaders(game);
            var hasValidMoves = moves && moves.length >= 2;
            
            if (hasValidMoves) {
                validGames.push(game);
            } else {
                skippedCount++;
                // فقط برای بازی‌های اول لاگ کن تا پیام زیاد نشه
                if (skippedCount <= 5 || i % 10 === 0) {
                    console.log('⏭️ Game ' + (i + 1) + ' has ' + (moves ? moves.length : 0) + ' moves, skipping');
                }
            }
        }
        
        if (validGames.length === 0) {
            console.warn('⚠️ No valid games found after filtering');
            
            // تلاش نهایی: استخراج مستقیم با regex
            console.log('🔄 Trying direct move extraction...');
            var allMoves = pgn.match(/[a-h][1-8][a-h][1-8]|[a-h][1-8]=[NBRQ]|[NBRQK]?[a-h]?[1-8]?x?[a-h][1-8]|O-O-O|O-O/g);
            if (allMoves && allMoves.length > 2) {
                // یک بازی ساختگی با حرکات
                var fakeGame = '[Event "Extracted"]\n[Site "?"]\n[Date "????.??.??"]\n[Round "-"]\n[White "White"]\n[Black "Black"]\n[Result "*"]\n\n' + allMoves.join(' ');
                validGames.push(fakeGame);
                console.log('✅ Created game with ' + allMoves.length + ' extracted moves');
            } else {
                if (window.showToast) {
                    window.showToast('⚠️ هیچ بازی معتبری با حرکات کافی یافت نشد');
                }
                return [];
            }
        }
        
        if (skippedCount > 0) {
            console.log('⏭️ Skipped ' + skippedCount + ' games with insufficient moves');
        }
        console.log('✅ ' + validGames.length + ' valid games out of ' + games.length);
        
        state.games = validGames;
        state.currentGameIndex = 0;
        state.currentPgn = pgn;
        
        // ذخیره اطلاعات بازی‌ها در localStorage
        try {
            var gamesInfo = validGames.map(function(game, index) {
                var headers = extractGameHeaders(game);
                var moves = extractMovesFromGame(game);
                return {
                    index: index,
                    white: headers.White || 'Unknown',
                    black: headers.Black || 'Unknown',
                    result: headers.Result || '*',
                    event: headers.Event || 'Game',
                    date: headers.Date || '????',
                    moveCount: moves ? moves.length : 0,
                    pgn: game
                };
            });
            localStorage.setItem('chess_analyzer_games_info', JSON.stringify(gamesInfo));
        } catch (e) {
            // ignore
        }
        
        renderGameList();
        
        if (validGames.length > 0) {
            loadGameByIndex(0);
        }
        
        updateGameCounter();
        
        if (window.showToast) {
            window.showToast('📚 ' + validGames.length + ' بازی بارگذاری شد' + 
                (skippedCount > 0 ? ' (' + skippedCount + ' بازی نادیده گرفته شد)' : ''));
        }
        
        return validGames;
    }

    /**
     * تحلیل یک بازی با ایندکس - با مدیریت خطا
     */
    function analyzeGameByIndex(index) {
        if (index === undefined || index === null) {
            index = state.currentGameIndex || 0;
        }
        
        if (!state.games || index < 0 || index >= state.games.length) {
            window.showToast('⚠️ بازی یافت نشد');
            return;
        }
        
        var gamePgn = state.games[index];
        var headers = extractGameHeaders(gamePgn);
        var moves = extractMovesFromGame(gamePgn);
        
        if (!moves || moves.length < 2) {
            window.showToast('⚠️ بازی حرکات کافی ندارد');
            return;
        }
        
        if (moves.length > 150) {
            window.showToast('⚠️ بازی بیش از حد طولانی است (' + moves.length + ' حرکت)');
            return;
        }
        
        // ساخت PGN استاندارد
        var standardPgn = buildStandardPGN(moves, headers);
        if (!standardPgn || standardPgn.trim().length === 0) {
            window.showToast('⚠️ خطا در ساخت PGN');
            return;
        }
        
        console.log('📊 Analyzing game ' + (index + 1) + ' with ' + moves.length + ' moves');
        
        if (window.setAnalyzing) {
            window.setAnalyzing(true, 'تحلیل بازی ' + (index + 1) + ' (' + moves.length + ' حرکت)...', 0);
        }
        
        window.Analysis.analyzePGN(standardPgn, { depth: 14, timePerMove: 200 })
            .then(function(review) {
                if (window.setAnalyzing) {
                    window.setAnalyzing(false);
                }
                if (review) {
                    state.review = review;
                    store = review.store || [];
                    if (window.Analysis.renderMoves) {
                        window.Analysis.renderMoves();
                    }
                    renderGameList();
                    // به‌روزرسانی آمار
                    updateStatsFromReview(review);
                    window.showToast('✅ تحلیل بازی ' + (index + 1) + ' کامل شد');
                }
            })
            .catch(function(err) {
                if (window.setAnalyzing) {
                    window.setAnalyzing(false);
                }
                console.error('Analysis error:', err);
                
                // نمایش پیام مناسب
                if (err.code === 'ENGINE_UNAVAILABLE') {
                    window.showToast('⚠️ موتور تحلیل در دسترس نیست');
                } else if (err.code === 'ENGINE_TIMEOUT') {
                    window.showToast('⚠️ زمان تحلیل به پایان رسید');
                } else if (err.code === 'INVALID_PGN') {
                    window.showToast('⚠️ فرمت PGN نامعتبر است');
                } else {
                    window.showToast('⚠️ خطا در تحلیل: ' + (err.message || 'نامشخص'));
                }
            });
    }

    /**
     * به‌روزرسانی آمار از review
     */
    function updateStatsFromReview(review) {
        if (!review) return;
        
        var qAccuracy = document.getElementById('stat-accuracy');
        if (qAccuracy) {
            var acc = Math.round((review.whiteAccuracy + review.blackAccuracy) / 2);
            qAccuracy.textContent = acc + '%';
        }
    }

    /**
     * بارگذاری یک بازی خاص با ایندکس
     */
    function loadGameByIndex(index) {
        if (index === undefined || index === null) {
            index = state.currentGameIndex || 0;
        }
        
        if (!state.games || index < 0 || index >= state.games.length) {
            console.warn('Invalid game index:', index);
            return;
        }
        
        state.currentGameIndex = index;
        var gamePgn = state.games[index];
        var headers = extractGameHeaders(gamePgn);
        var moves = extractMovesFromGame(gamePgn);
        
        console.log('🎯 Loading game ' + (index + 1) + ' of ' + state.games.length);
        console.log('📋 Moves count:', moves.length);
        
        // ===== بارگذاری در Board با PGN استاندارد =====
        if (window.Game && window.Game.loadPGN) {
            var standardPgn = buildStandardPGN(moves, headers);
            
            if (standardPgn && standardPgn.trim().length > 0) {
                var ok = window.Game.loadPGN(standardPgn);
                if (!ok) {
                    console.warn('Board load failed, trying direct moves...');
                    // تلاش با حرکات مستقیم
                    try {
                        if (typeof Chess !== 'undefined' && moves.length > 0) {
                            var chess = new Chess();
                            var success = true;
                            for (var i = 0; i < moves.length; i++) {
                                var result = chess.move(moves[i]);
                                if (!result) {
                                    success = false;
                                    break;
                                }
                            }
                            if (success) {
                                if (window.Game && window.Game.setPosition) {
                                    window.Game.setPosition(chess.fen());
                                    ok = true;
                                }
                            }
                        }
                    } catch(e) {
                        console.warn('Direct loading failed:', e);
                    }
                }
            }
        }
        
        // به‌روزرسانی UI
        updateGameInfo(headers, index);
        renderGameList();
        updateGameCounter();
        
        if (window.showToast) {
            window.showToast('✅ بازی ' + (index + 1) + ' بارگذاری شد (' + moves.length + ' حرکت)');
        }
    }

    function analyzeSingleGame(pgn, index) {
        return new Promise(function(resolve, reject) {
            if (!pgn || typeof pgn !== 'string' || pgn.trim().length === 0) {
                reject(new Error('EMPTY_PGN'));
                return;
            }
            
            var moves = extractMovesFromGame(pgn);
            if (!moves || moves.length < 2) {
                reject(new Error('INSUFFICIENT_MOVES'));
                return;
            }
            
            if (moves.length > 100) {
                reject(new Error('TOO_MANY_MOVES'));
                return;
            }
            
            var timeoutId = setTimeout(function() {
                reject(new Error('TIMEOUT'));
            }, 20000);
            
            window.Analysis.analyzePGN(pgn, { depth: 12, timePerMove: 150 })
                .then(function(review) {
                    clearTimeout(timeoutId);
                    resolve(review);
                })
                .catch(function(err) {
                    clearTimeout(timeoutId);
                    reject(err);
                });
        });
    }

    /**
     * نمایش لیست بازی‌ها - با دکمه تحلیل
     */
    function renderGameList() {
        var container = document.getElementById('games-list');
        if (!container) {
            console.warn('Games list container not found');
            return;
        }
        
        container.innerHTML = '';
        
        if (!state.games || state.games.length === 0) {
            container.innerHTML = '<div class="empty-state">📭 هیچ بازی‌ای یافت نشد</div>';
            return;
        }
        
        // هدر با اطلاعات
        var header = document.createElement('div');
        header.className = 'games-header';
        header.innerHTML = `
            <div class="games-header-info">
                <span class="games-count">📚 ${state.games.length} بازی</span>
                <span class="games-hint">💡 روی هر بازی کلیک کنید تا بارگذاری و تحلیل شود</span>
            </div>
        `;
        container.appendChild(header);
        
        // لیست
        var list = document.createElement('div');
        list.className = 'games-list-container';
        
        state.games.forEach(function(game, index) {
            var headers = extractGameHeaders(game);
            var moves = extractMovesFromGame(game);
            var moveCount = moves.length;
            var isActive = index === state.currentGameIndex;
            var isAnalyzed = state.review && state.review.moves && state.review.moves.length > 0 && index === state.currentGameIndex;
            
            var item = document.createElement('div');
            item.className = 'game-item' + (isActive ? ' active' : '');
            item.setAttribute('data-index', index);
            
            var number = document.createElement('div');
            number.className = 'game-number';
            number.textContent = '#' + (index + 1);
            
            var info = document.createElement('div');
            info.className = 'game-info';
            
            var title = document.createElement('div');
            title.className = 'game-title';
            var white = headers.White || 'Unknown';
            var black = headers.Black || 'Unknown';
            var result = headers.Result || '*';
            title.innerHTML = `
                <span class="game-players">
                    <span class="player-white">${white}</span>
                    <span class="game-vs">vs</span>
                    <span class="player-black">${black}</span>
                </span>
                <span class="game-result">${result}</span>
            `;
            
            var meta = document.createElement('div');
            meta.className = 'game-meta';
            var eventName = headers.Event || 'Game';
            var date = headers.Date || '????';
            meta.textContent = eventName + ' • ' + date + ' • ' + moveCount + ' حرکت';
            
            info.appendChild(title);
            info.appendChild(meta);
            
            // وضعیت
            var status = document.createElement('div');
            status.className = 'game-status';
            if (isAnalyzed) {
                status.innerHTML = '<span class="status-analyzed">✅ تحلیل شده</span>';
            } else if (isActive) {
                status.innerHTML = '<span class="status-loading">⏳ بارگذاری شده</span>';
            } else {
                status.innerHTML = '<span class="status-pending">📋 آماده</span>';
            }
            
            // دکمه‌های عملیات
            var actions = document.createElement('div');
            actions.className = 'game-actions';
            
            // دکمه بارگذاری
            var loadBtn = document.createElement('button');
            loadBtn.className = 'btn btn-sm primary';
            loadBtn.innerHTML = '<i class="fas fa-play"></i> بارگذاری';
            loadBtn.addEventListener('click', function(e) {
                e.stopPropagation();
                loadGameByIndex(index);
            });
            
            // دکمه تحلیل
            var analyzeBtn = document.createElement('button');
            analyzeBtn.className = 'btn btn-sm';
            analyzeBtn.innerHTML = '<i class="fas fa-chart-line"></i> تحلیل';
            analyzeBtn.style.marginRight = '4px';
            analyzeBtn.addEventListener('click', function(e) {
                e.stopPropagation();
                // تحلیل بازی
                if (window.setAnalyzing) {
                    window.setAnalyzing(true, 'تحلیل بازی ' + (index + 1) + ' (' + moveCount + ' حرکت)...', 0);
                }
                
                // ساخت PGN استاندارد
                var standardPgn = formatPGNForAPI(game);
                if (!standardPgn) {
                    if (window.setAnalyzing) window.setAnalyzing(false);
                    window.showToast('⚠️ حرکات بازی قابل استخراج نیست');
                    return;
                }
                
                window.Analysis.analyzePGN(standardPgn, { depth: 14, timePerMove: 200 })
                    .then(function(review) {
                        if (window.setAnalyzing) {
                            window.setAnalyzing(false);
                        }
                        if (review) {
                            state.review = review;
                            store = review.store || [];
                            if (window.Analysis.renderMoves) {
                                window.Analysis.renderMoves();
                            }
                            renderGameList();
                            window.showToast('✅ تحلیل بازی ' + (index + 1) + ' کامل شد');
                        }
                    })
                    .catch(function(err) {
                        if (window.setAnalyzing) {
                            window.setAnalyzing(false);
                        }
                        console.error('Analysis error:', err);
                        window.showToast('⚠️ تحلیل بازی با خطا مواجه شد');
                    });
            });
            
            // دکمه خروجی
            var exportBtn = document.createElement('button');
            exportBtn.className = 'btn btn-sm';
            exportBtn.innerHTML = '<i class="fas fa-download"></i>';
            exportBtn.title = 'خروجی PGN';
            exportBtn.addEventListener('click', function(e) {
                e.stopPropagation();
                try {
                    var standardPgn = formatPGNForAPI(game);
                    var blob = new Blob([standardPgn || game], { type: 'text/plain;charset=utf-8' });
                    var a = document.createElement('a');
                    a.href = URL.createObjectURL(blob);
                    var name = (headers.White || 'game') + '_vs_' + (headers.Black || 'unknown') + '.pgn';
                    a.download = name.replace(/\s/g, '_');
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(a.href);
                    window.showToast('📥 خروجی گرفته شد');
                } catch(err) {
                    console.error(err);
                }
            });
            
            actions.appendChild(loadBtn);
            actions.appendChild(analyzeBtn);
            actions.appendChild(exportBtn);
            
            // کلیک روی آیتم = بارگذاری
            item.addEventListener('click', function() {
                loadGameByIndex(index);
            });
            
            item.appendChild(number);
            item.appendChild(info);
            item.appendChild(status);
            item.appendChild(actions);
            list.appendChild(item);
        });
        
        container.appendChild(list);
        
        // ناوبری
        var nav = document.createElement('div');
        nav.className = 'games-nav';
        
        var prevBtn = document.createElement('button');
        prevBtn.className = 'btn btn-sm';
        prevBtn.innerHTML = '◀ قبلی';
        prevBtn.disabled = state.currentGameIndex <= 0;
        prevBtn.addEventListener('click', function() {
            if (state.currentGameIndex > 0) {
                loadGameByIndex(state.currentGameIndex - 1);
            }
        });
        
        var counter = document.createElement('span');
        counter.className = 'game-counter-nav';
        counter.textContent = (state.currentGameIndex + 1) + ' / ' + state.games.length;
        
        var nextBtn = document.createElement('button');
        nextBtn.className = 'btn btn-sm';
        nextBtn.innerHTML = 'بعدی ▶';
        nextBtn.disabled = state.currentGameIndex >= state.games.length - 1;
        nextBtn.addEventListener('click', function() {
            if (state.currentGameIndex < state.games.length - 1) {
                loadGameByIndex(state.currentGameIndex + 1);
            }
        });
        
        nav.appendChild(prevBtn);
        nav.appendChild(counter);
        nav.appendChild(nextBtn);
        container.appendChild(nav);
    }
    function updateGameInfo(headers, index) {
        var container = document.getElementById('game-info-header');
        if (!container) {
            var header = document.querySelector('.app-header');
            if (header) {
                container = document.createElement('div');
                container.id = 'game-info-header';
                container.className = 'game-info-header';
                header.parentNode.insertBefore(container, header.nextSibling);
            }
        }
        
        if (!container) return;
        
        var white = headers.White || 'White';
        var black = headers.Black || 'Black';
        var result = headers.Result || '*';
        var total = state.games ? state.games.length : 0;
        
        container.innerHTML = `
            <div class="game-info-content">
                <span class="game-info-index">${index + 1}/${total}</span>
                <span class="game-info-players">
                    <span class="player-w">${white}</span>
                    <span class="vs">vs</span>
                    <span class="player-b">${black}</span>
                </span>
                <span class="game-info-result">${result}</span>
            </div>
        `;
    }

    function updateGameCounter() {
        var counter = document.getElementById('header-game-counter');
        if (!counter) return;
        
        var count = state.games ? state.games.length : 0;
        
        if (count > 0) {
            var current = state.currentGameIndex + 1;
            counter.textContent = current + '/' + count;
            counter.className = 'game-counter visible';
        } else {
            counter.className = 'game-counter';
        }
    }

    // ==============================================
    // 15. PUBLIC API
    // ==============================================

    window.Analysis = {
        onUserMove: onUserMove,
        renderMoves: renderMoves,
        generateAnnotation: generateAnnotation,
        THRESHOLDS: THRESHOLDS,
        
        onPositionChanged: function() {
            var cursor = window.Game ? window.Game.cursor() : 0;
            if (store.length > cursor) { 
                store.length = cursor; 
            }
            renderMoves();
            
            var fen = window.Game ? window.Game.fen() : START_FEN;
            state.lastFen = fen;
            
            engineEval(fen, state.minTime).then(function(res) {
                updateEvalBar(res.white);
                setBestMoveText(res);
                updateShapes(res.uci);
            }).catch(function() {
                // Silent fail
            });
        },

        analyzeGameByIndex: /**
 * تحلیل یک بازی با ایندکس
 */
/**
 * تحلیل یک بازی با ایندکس
 */
function analyzeGameByIndex(index) {
    if (index === undefined || index === null) {
        index = state.currentGameIndex || 0;
    }
    
    if (!state.games || index < 0 || index >= state.games.length) {
        window.showToast('⚠️ بازی یافت نشد');
        return;
    }
    
    var gamePgn = state.games[index];
    var headers = extractGameHeaders(gamePgn);
    var moves = extractMovesFromGame(gamePgn);
    
    if (!moves || moves.length < 2) {
        window.showToast('⚠️ بازی حرکات کافی ندارد');
        return;
    }
    
    if (moves.length > 200) {
        window.showToast('⚠️ بازی بیش از حد طولانی است (' + moves.length + ' حرکت)');
        return;
    }
    
    // ساخت PGN استاندارد
    var standardPgn = buildStandardPGN(moves, headers);
    if (!standardPgn || standardPgn.trim().length === 0) {
        window.showToast('⚠️ خطا در ساخت PGN');
        return;
    }
    
    console.log('📊 Analyzing game ' + (index + 1) + ' with ' + moves.length + ' moves');
    
    if (window.setAnalyzing) {
        window.setAnalyzing(true, 'تحلیل بازی ' + (index + 1) + ' (' + moves.length + ' حرکت)...', 0);
    }
    
    window.Analysis.analyzePGN(standardPgn, { 
        depth: 14, 
        timePerMove: 200 
    }, {
        onProgress: function(pct) {
            // به‌روزرسانی پیشرفت در UI
            var bar = document.getElementById('analyzing-progress-bar');
            if (bar) {
                bar.style.width = Math.min(100, pct) + '%';
            }
            var txt = document.getElementById('analyzing-text');
            if (txt) {
                txt.textContent = 'تحلیل بازی ' + (index + 1) + '... ' + Math.round(pct) + '%';
            }
        },
        onError: function(err) {
            console.warn('Analysis progress error:', err);
        }
    })
    .then(function(review) {
        if (window.setAnalyzing) {
            window.setAnalyzing(false);
        }
        if (review) {
            state.review = review;
            store = review.store || [];
            if (window.Analysis.renderMoves) {
                window.Analysis.renderMoves();
            }
            renderGameList();
            updateStatsFromReview(review);
            
            var acc = Math.round((review.whiteAccuracy + review.blackAccuracy) / 2);
            window.showToast('✅ تحلیل بازی ' + (index + 1) + ' کامل شد (دقت: ' + acc + '%)');
        }
    })
    .catch(function(err) {
        if (window.setAnalyzing) {
            window.setAnalyzing(false);
        }
        console.error('Analysis error:', err);
        
        // نمایش پیام مناسب
        if (err.code === 'ENGINE_UNAVAILABLE') {
            window.showToast('⚠️ موتور تحلیل در دسترس نیست');
        } else if (err.code === 'ENGINE_TIMEOUT') {
            window.showToast('⚠️ زمان تحلیل به پایان رسید');
        } else if (err.code === 'INVALID_PGN') {
            window.showToast('⚠️ فرمت PGN نامعتبر است');
        } else if (err.code === 'ANALYSIS_FAILED') {
            window.showToast('⚠️ تحلیل با خطا مواجه شد: ' + (err.detail || ''));
        } else {
            window.showToast('⚠️ خطا در تحلیل: ' + (err.message || 'نامشخص'));
        }
    });
},
        parseMultiGamePGN: parseMultiGamePGN,
        extractGameHeaders: extractGameHeaders,
        extractMovesFromGame: extractMovesFromGame,
        buildStandardPGN: buildStandardPGN,
        formatPGNForAPI: formatPGNForAPI,
        updateStatsFromReview: updateStatsFromReview,
        
        reset: function() {
            store = [];
            state.lastFen = START_FEN;
            state.review = null;
            if (state.autoTimer) { 
                clearTimeout(state.autoTimer); 
                state.autoTimer = null; 
            }
            state.auto = false;
            updateEvalBar(0);
            setBestMoveText({ cp: 0, mate: null, pv: [] });
            if (window.Game && window.Game.setShapes) {
                window.Game.setShapes([]);
            }
            renderMoves();
            
            var qStatus = $('engine-status');
            if (qStatus) {
                qStatus.textContent = 'آماده';
            }
            
            var autoBtn = $('btn-auto');
            if (autoBtn) {
                autoBtn.innerHTML = '<i class="fas fa-play"></i>';
                autoBtn.classList.remove('active');
            }
            
            checkEngineHealth();
        },
        
        setDepth: function(ms) {
            state.movetime = ms;
            state.minTime = Math.max(500, Math.round(ms * 0.4));
            
            var depthText = $('depth-text');
            var depthTime = $('depth-time');
            var depthSlider = $('depth-slider');
            
            if (depthText) {
                var idx = state.timeLevels.indexOf(ms);
                var depth = idx >= 0 ? state.depthLevels[idx] : 20;
                depthText.textContent = depth;
            }
            if (depthTime) {
                depthTime.textContent = '~' + (ms / 1000).toFixed(1) + 's';
            }
            if (depthSlider) {
                var sliderIdx = state.timeLevels.indexOf(ms);
                if (sliderIdx >= 0) {
                    depthSlider.value = sliderIdx;
                }
            }
            
            var presets = document.querySelectorAll('.depth-preset');
            presets.forEach(function(btn, index) {
                btn.classList.toggle('active', state.timeLevels[index] === ms);
            });
        },
        
        toggleAuto: function(enabled) {
            state.auto = !!enabled;
            if (state.autoTimer) { 
                clearTimeout(state.autoTimer); 
                state.autoTimer = null; 
            }
            
            var autoBtn = $('btn-auto');
            if (autoBtn) {
                if (state.auto) {
                    autoBtn.innerHTML = '<i class="fas fa-pause"></i>';
                    autoBtn.classList.add('active');
                } else {
                    autoBtn.innerHTML = '<i class="fas fa-play"></i>';
                    autoBtn.classList.remove('active');
                }
            }
            
            if (state.auto) {
                if (window.Game) {
                    window.Game.setInteraction(false);
                    window.Game.setShapes([]);
                    if (window.Game.clearSuggestedMoves) {
                        window.Game.clearSuggestedMoves();
                    }
                }
                if (!window.Game || !window.Game.isGameOver()) {
                    scheduleEngine();
                } else if (window.showToast) {
                    window.showToast('⏸️ بازی تمام شده، شروع مجدد کنید');
                }
            } else {
                if (window.Game) {
                    window.Game.setInteraction(true);
                }
                if (window.showToast) {
                    window.showToast('⏸️ حالت خودکار متوقف شد');
                }
            }
        },
        
        isAuto: function() { 
            return state.auto; 
        },
        
        showBookAnnotations: function(on) {
            state.showBook = !!on;
            renderMoves();
        },
        
        getBookAnnotations: function() { 
            return state.showBook; 
        },
        
        records: function() {
            var out = [];
            for (var i = 0; i < store.length; i++) {
                var r = store[i];
                out.push({
                    move_number: i + 1,
                    fen: (r && r.fen_before) || '',
                    best_move: (r && r.bestUci) ? r.bestUci : '',
                    best_san: (r && r.bestSan) ? r.bestSan : '',
                    evaluation: (r && typeof r.whiteCp === 'number') ? (r.whiteCp / 100).toFixed(2) : '',
                    annotation: (r && r.sym) ? r.sym : '',
                    classification: (r && r.cls) ? r.cls : '',
                    accuracy: (r && typeof r.accuracy === 'number') ? r.accuracy : null,
                    diff_cp: (r && typeof r.diffCp === 'number') ? r.diffCp : null
                });
            }
            return out;
        },
        
        analyzePGN: function(pgn, opts) {
            var games = parseMultiGamePGN(pgn);
            if (games.length > 1) {
                state.games = games;
                state.currentGameIndex = 0;
                renderGameList();
                updateGameCounter();
                
                return analyzePGN(games[0], opts || {}, {
                    onProgress: function (pct) {
                        var bar = $('analyzing-progress-bar');
                        if (bar) { bar.style.width = pct + '%'; }
                        var txt = $('analyzing-text');
                        if (txt) { 
                            txt.textContent = 'تحلیل بازی 1 از ' + games.length + '... ' + pct + '%';
                        }
                    }
                }).then(function (review) {
                    state.review = review;
                    store = review.store || [];
                    renderMoves();
                    updateStats(window.Game ? window.Game.history() : []);
                    if (window.showToast) {
                        window.showToast('✅ ' + games.length + ' بازی با موفقیت بارگذاری شد!');
                    }
                    return review;
                });
            } else {
                return analyzePGN(pgn, opts || {}, {
                    onProgress: function (pct) {
                        var bar = $('analyzing-progress-bar');
                        if (bar) { bar.style.width = pct + '%'; }
                        var txt = $('analyzing-text');
                        if (txt) { 
                            txt.textContent = 'تحلیل بازی... ' + pct + '%';
                        }
                    }
                }).then(function (review) {
                    state.review = review;
                    store = review.store || [];
                    renderMoves();
                    updateStats(window.Game ? window.Game.history() : []);
                    if (window.showToast) {
                        window.showToast('✅ تحلیل بازی کامل شد!');
                    }
                    return review;
                });
            }
        },

        reviewData: function() {
            return state.review;
        },

        checkEngineHealth: checkEngineHealth,

        isEngineAvailable: function() {
            return state.engineAvailable;
        },
        
        setEngineUrl: function(url) {
            state.baseUrl = url || 'http://localhost:5050';
            console.log('🔧 Engine URL set to:', state.baseUrl);
        },
        
        onPositionLoaded: function(fen) {
            store = [];
            state.lastFen = fen || START_FEN;
            renderMoves();
            
            if (fen) {
                engineEval(fen, state.minTime).then(function(res) {
                    updateEvalBar(res.white);
                    setBestMoveText(res);
                    updateShapes(res.uci);
                }).catch(function() {
                    // Silent fail
                });
            }
        },
        
        setUseMock: function(useMock) {
            state.useMock = !!useMock;
            state.engineAvailable = !useMock;
        },
        
        generateSuggestions: generateSuggestions,
        
        // Game Management
        loadMultiGamePGN: loadMultiGamePGN,
        loadGameByIndex: loadGameByIndex,
        renderGameList: renderGameList,
        updateGameCounter: updateGameCounter,
        getGames: function() { return state.games || []; },
        getGameCount: function() { return state.games ? state.games.length : 0; },
        getCurrentGameIndex: function() { return state.currentGameIndex || 0; },
        getCurrentGame: function() { 
            return state.games[state.currentGameIndex] || null; 
        },
        getGameHeaders: function(index) {
            if (index === undefined) index = state.currentGameIndex;
            if (state.games[index]) {
                return extractGameHeaders(state.games[index]);
            }
            return null;
        },
        
        getState: function() {
            return {
                movetime: state.movetime,
                minTime: state.minTime,
                auto: state.auto,
                showBook: state.showBook,
                engineAvailable: state.engineAvailable,
                baseUrl: state.baseUrl,
                gameCount: state.games ? state.games.length : 0,
                currentGame: state.currentGameIndex
            };
        },
        
        VERSION: '5.3.0'
    };

    // ==============================================
    // 16. RESTORE SAVED GAMES
    // ==============================================
    
    try {
        var savedGames = localStorage.getItem('chess_analyzer_games_info');
        if (savedGames) {
            var gamesInfo = JSON.parse(savedGames);
            if (gamesInfo && gamesInfo.length > 0) {
                // فقط اطلاعات رو بازیابی کن
                console.log('📚 Found ' + gamesInfo.length + ' games in localStorage');
            }
        }
    } catch (e) {
        // ignore
    }

    document.dispatchEvent(new Event('analysis-ready'));
    
    console.log('✅ Analysis module v5.3.0 loaded successfully');
    console.log('📚 Multi-game PGN support enabled');
    console.log('🔧 Engine URL: http://localhost:5050');

})();
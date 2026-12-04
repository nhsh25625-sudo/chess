/**
 * board.js - Chess Board with PNG Icons
 * Version: 3.1.0 - Fixed Syntax Error
 */

(function () {
    'use strict';

    const ICONS_BASE_PATH = 'assets/icons/';
    
    const ICON_FILES = {
        brilliant: 'brilliant.png',
        great: 'great.png',
        best: 'best.png',
        excellent: 'excellent.png',
        good: 'good.png',
        inaccuracy: 'inaccuracy.png',
        mistake: 'mistake.png',
        blunder: 'blunder.png',
        book: 'book.png',
        miss: 'miss.png'
    };

    const iconCache = new Map();

    // ==============================================
    // 2. بارگذاری آیکون‌های PNG
    // ==============================================

    function loadIconPNG(type) {
        const fileName = ICON_FILES[type];
        if (!fileName) {
            return null;
        }

        const filePath = ICONS_BASE_PATH + fileName;
        const fallbackEmoji = getFallbackEmoji(type);

        return `<img src="${filePath}"
                    alt="${type}"
                    loading="lazy"
                    onerror="this.style.display='none';this.parentElement.textContent='${fallbackEmoji}';"
                    style="width:100%;height:100%;object-fit:contain;display:block;" />`;
    }

    function getIconHTML(type) {
        if (!type) {
            return getFallbackEmoji('unknown');
        }

        if (type === 'checkmate') {
            return '♛';
        }

        if (iconCache.has(type)) {
            return iconCache.get(type);
        }

        const iconHTML = loadIconPNG(type);
        if (iconHTML) {
            iconCache.set(type, iconHTML);
        } else {
            iconCache.set(type, getFallbackEmoji(type));
        }
        return iconCache.get(type);
    }

    function getFallbackEmoji(type) {
        const fallbacks = {
            brilliant: '💎',
            great: '⭐',
            best: '🏆',
            excellent: '✅',
            good: '👍',
            inaccuracy: '⚠️',
            mistake: '❌',
            blunder: '💣',
            book: '📖',
            miss: '⌛',
            checkmate: '♛'
        };
        return fallbacks[type] || '❓';
    }

    // ==============================================
    // 3. MOVE_ICONS
    // ==============================================
    
    const MOVE_ICONS = {
        brilliant: {
            label: 'Brilliant',
            color: '#8B5CF6',
            bgColor: 'rgba(139, 92, 246, 0.92)',
            glowColor: 'rgba(139, 92, 246, 0.5)'
        },
        great: {
            label: 'Great',
            color: '#F59E0B',
            bgColor: 'rgba(245, 158, 11, 0.92)',
            glowColor: 'rgba(245, 158, 11, 0.5)'
        },
        best: {
            label: 'Best',
            color: '#10B981',
            bgColor: 'rgba(16, 185, 129, 0.92)',
            glowColor: 'rgba(16, 185, 129, 0.5)'
        },
        excellent: {
            label: 'Excellent',
            color: '#22C55E',
            bgColor: 'rgba(34, 197, 94, 0.88)',
            glowColor: 'rgba(34, 197, 94, 0.4)'
        },
        good: {
            label: 'Good',
            color: '#3B82F6',
            bgColor: 'rgba(59, 130, 246, 0.88)',
            glowColor: 'rgba(59, 130, 246, 0.4)'
        },
        inaccuracy: {
            label: 'Inaccuracy',
            color: '#F59E0B',
            bgColor: 'rgba(245, 158, 11, 0.85)',
            glowColor: 'rgba(245, 158, 11, 0.35)'
        },
        mistake: {
            label: 'Mistake',
            color: '#EF4444',
            bgColor: 'rgba(239, 68, 68, 0.88)',
            glowColor: 'rgba(239, 68, 68, 0.4)'
        },
        blunder: {
            label: 'Blunder',
            color: '#DC2626',
            bgColor: 'rgba(220, 38, 38, 0.92)',
            glowColor: 'rgba(220, 38, 38, 0.5)'
        },
        book: {
            label: 'Book',
            color: '#FCD34D',
            bgColor: 'rgba(252, 211, 77, 0.92)',
            glowColor: 'rgba(252, 211, 77, 0.5)'
        },
        checkmate: {
            label: 'Checkmate',
            color: '#DC2626',
            bgColor: 'rgba(220, 38, 38, 0.92)',
            glowColor: 'rgba(220, 38, 38, 0.5)'
        },
        miss: {
            label: 'Missed Win',
            color: '#F97316',
            bgColor: 'rgba(249, 115, 22, 0.92)',
            glowColor: 'rgba(249, 115, 22, 0.5)'
        }
    };

    function getIconContent(type) {
        if (type === 'checkmate') {
            return '♛';
        }
        const validType = MOVE_ICONS[type] ? type : 'good';
        return getIconHTML(validType);
    }

    // ==============================================
    // 4. ANNOTATION MAP
    // ==============================================
    
    const ANNOTATION_MAP = {
        '!!': 'brilliant',
        '!': 'great',
        '!?': 'good',
        '?': 'mistake',
        '??': 'blunder',
        '?!': 'inaccuracy',
        'book': 'book',
        'excellent': 'excellent',
        'best': 'best',
        'miss': 'miss',
        'missed': 'miss',
        'missed win': 'miss',
        '♛': 'checkmate',
        '#': 'checkmate'
    };

    // ==============================================
    // 5. CHESSGROUND LOADER
    // ==============================================
    
    let chessgroundReady = false;
    let pendingCallbacks = [];

    function loadChessground(callback) {
        const ChessgroundGlobal = window.Chessground || (typeof Chessground !== 'undefined' ? Chessground : null);
        
        if (ChessgroundGlobal) {
            chessgroundReady = true;
            callback();
            return;
        }

        if (pendingCallbacks.length > 0) {
            pendingCallbacks.push(callback);
            return;
        }

        pendingCallbacks.push(callback);

        const handler = function() {
            const ChessgroundGlobal2 = window.Chessground || (typeof Chessground !== 'undefined' ? Chessground : null);
            if (ChessgroundGlobal2) {
                chessgroundReady = true;
                document.removeEventListener('chessground-loaded', handler);
                const callbacks = [...pendingCallbacks];
                pendingCallbacks = [];
                callbacks.forEach(cb => cb());
            }
        };
        document.addEventListener('chessground-loaded', handler);

        setTimeout(function() {
            const ChessgroundGlobal3 = window.Chessground || (typeof Chessground !== 'undefined' ? Chessground : null);
            if (ChessgroundGlobal3) {
                chessgroundReady = true;
                document.removeEventListener('chessground-loaded', handler);
                const callbacks = [...pendingCallbacks];
                pendingCallbacks = [];
                callbacks.forEach(cb => cb());
            }
        }, 3000);
    }

    // ==============================================
    // 6. BOARD CONTROLLER
    // ==============================================

    class BoardController {
        constructor() {
            this.el = document.getElementById('board');
            this.chess = null;
            this.ground = null;
            this.orientation = 'white';
            this.history = [];
            this.cursor = 0;
            this.interaction = true;
            this.soundEnabled = true;
            this.initialized = false;
            this.audioContext = null;
            this.positionCache = new Map();
            this.moveAnnotations = {};
            this.annotationElements = [];
            this.pvShapes = [];
            this.suggestionShapes = [];
            this.drawnShapes = [];
            this.isProcessingMove = false;
            this.annotationContainer = null;
            this.isDestroyed = false;
            this.eventListeners = [];

            if (typeof Chess === 'undefined') {
                console.error('❌ Chess.js library not loaded!');
                this.loadChessJS();
                return;
            }

            this.chess = new Chess();
            this.init();
        }

        loadChessJS() {
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/chess.js/0.10.3/chess.min.js';
            script.onload = () => {
                if (typeof Chess !== 'undefined') {
                    this.chess = new Chess();
                    this.init();
                }
            };
            document.head.appendChild(script);
        }

        init() {
            if (this.isDestroyed) return;
            if (!this.el) {
                console.error('❌ Board element not found');
                return;
            }

            if (window.getComputedStyle(this.el).position === 'static') {
                this.el.style.position = 'relative';
            }

            console.log('⏳ Initializing board...');
            
            const ChessgroundGlobal = window.Chessground || (typeof Chessground !== 'undefined' ? Chessground : null);
            
            if (ChessgroundGlobal) {
                this.createBoard();
            } else {
                loadChessground(() => {
                    if (!this.isDestroyed) {
                        this.createBoard();
                    }
                });
            }
        }

        createBoard() {
            if (this.initialized || this.isDestroyed) return;
            
            try {
                const ChessgroundGlobal = window.Chessground || (typeof Chessground !== 'undefined' ? Chessground : null);
                
                if (!ChessgroundGlobal) {
                    console.error('❌ Chessground is undefined');
                    setTimeout(() => {
                        if (!this.initialized && !this.isDestroyed) {
                            this.createBoard();
                        }
                    }, 1000);
                    return;
                }

                console.log('🔨 Creating board with Chessground...');

                const config = {
                    fen: this.chess ? this.chess.fen() : 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
                    orientation: this.orientation,
                    movable: {
                        free: false,
                        color: 'both',
                        showDests: true,
                        dests: this.getLegalDests()
                    },
                    draggable: {
                        enabled: true,
                        showGhost: true,
                        distance: 3
                    },
                    highlight: {
                        lastMove: true,
                        check: true
                    },
                    animation: {
                        enabled: true,
                        duration: 200
                    },
                    drawable: {
                        enabled: true,
                        visible: true,
                        eraseOnClick: false,
                        defaultSnapToValidMove: true,
                        brushes: {
                            green:     { color: '#15781B', opacity: 0.7, lineWidth: 10 },
                            red:       { color: '#882020', opacity: 0.7, lineWidth: 10 },
                            blue:      { color: '#003088', opacity: 0.7, lineWidth: 10 },
                            yellow:    { color: '#e68f00', opacity: 0.7, lineWidth: 10 },
                            paleBlue:  { color: '#003088', opacity: 0.20, lineWidth: 18 },
                            paleGreen: { color: '#15781B', opacity: 0.20, lineWidth: 18 },
                            paleRed:   { color: '#882020', opacity: 0.20, lineWidth: 18 },
                            paleYellow:{ color: '#e68f00', opacity: 0.20, lineWidth: 18 },
                            paleGold:  { color: '#ffd700', opacity: 0.20, lineWidth: 18 },
                            paleGrey:  { color: '#4a4a4a', opacity: 0.10, lineWidth: 18 }
                        }
                    },
                    events: {
                        move:   this.handleMove.bind(this),
                        select: this.handleSelect.bind(this),
                        draw:   this.handleDraw.bind(this)
                    }
                };

                this.ground = ChessgroundGlobal(this.el, config);
                this.initialized = true;
                console.log('✅ Board created successfully!');

                this.setupAnnotationContainer();
                
                setTimeout(() => {
                    document.dispatchEvent(new CustomEvent('board-ready'));
                }, 100);

                let resizeTimeout;
                const resizeHandler = () => {
                    clearTimeout(resizeTimeout);
                    resizeTimeout = setTimeout(() => {
                        if (!this.isDestroyed) {
                            this.positionCache.clear();
                            this.repositionAnnotations();
                        }
                    }, 200);
                };
                window.addEventListener('resize', resizeHandler);
                this.eventListeners.push({ element: window, event: 'resize', handler: resizeHandler });

            } catch (error) {
                console.error('❌ Failed to create board:', error);
            }
        }

        setupAnnotationContainer() {
            if (!this.el || this.isDestroyed) return;
            
            const oldContainer = this.el.querySelector('.annotation-container');
            if (oldContainer) {
                oldContainer.remove();
            }
            
            const container = document.createElement('div');
            container.className = 'annotation-container';
            container.style.cssText = `
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                pointer-events: none;
                z-index: 4;
                overflow: visible;
            `;
            this.el.appendChild(container);
            this.annotationContainer = container;
        }

        // ==============================================
        // 7. MOVE ANNOTATION
        // ==============================================

        showMoveAnnotation(square, type, className) {
            if (!this.ground || !this.annotationContainer || this.isDestroyed) return;

            let iconKey = ANNOTATION_MAP[type] || type || 'good';
            
            if (!MOVE_ICONS[iconKey]) {
                iconKey = 'good';
            }
            
            this.clearAnnotationAtSquare(square);

            const badge = document.createElement('div');
            badge.className = `move-annotation show annot-${className || iconKey}`;
            badge.dataset.square = square;
            badge.dataset.type = iconKey;
            
            const iconContent = getIconContent(iconKey);
            if (iconContent) {
                badge.innerHTML = iconContent;
            } else {
                badge.textContent = getFallbackEmoji(iconKey);
            }

            const icon = MOVE_ICONS[iconKey] || MOVE_ICONS.good;
            this.styleAnnotationBadge(badge, square, icon, iconKey);
            this.annotationContainer.appendChild(badge);

            this.annotationElements.push(badge);
            this.moveAnnotations[square] = { type: iconKey };
            
            requestAnimationFrame(() => {
                this.repositionAnnotations();
            });
        }

        styleAnnotationBadge(badge, square, icon, iconKey) {
            const isBook = iconKey === 'book';
            const pos = this.getSquarePosition(square);
            if (!pos) return;

            const size = pos.size;
            if (!size || size <= 0) return;
            
            badge.style.position = 'absolute';
            badge.style.display = 'flex';
            badge.style.alignItems = 'center';
            badge.style.justifyContent = 'center';
            badge.style.pointerEvents = 'none';
            badge.style.userSelect = 'none';
            badge.style.zIndex = '10';

            if (isBook) {
                const s = Math.max(20, Math.round(size * 0.38));
                badge.style.width = s + 'px';
                badge.style.height = s + 'px';
                badge.style.left = (pos.x + size - s - 2) + 'px';
                badge.style.top = (pos.y + 2) + 'px';
                badge.style.borderRadius = '4px';
                badge.style.background = icon.bgColor || 'rgba(252, 211, 77, 0.92)';
                badge.style.boxShadow = '0 2px 8px rgba(0,0,0,0.2)';
                badge.style.border = '1px solid rgba(251, 191, 36, 0.5)';
                badge.style.padding = '2px';
            } else {
                const s = Math.max(28, Math.round(size * 0.60));
                badge.style.width = s + 'px';
                badge.style.height = s + 'px';
                badge.style.left = (pos.x + size - s - 1) + 'px';
                badge.style.top = (pos.y - 1) + 'px';
                badge.style.borderRadius = '50%';
                badge.style.background = icon.bgColor || 'rgba(59, 130, 246, 0.88)';
                badge.style.boxShadow = `0 2px 10px rgba(0,0,0,0.25), 0 0 20px ${icon.glowColor || 'rgba(59, 130, 246, 0.3)'}`;
                badge.style.border = '2px solid rgba(255,255,255,0.3)';
                badge.style.padding = '4px';
            }

            const img = badge.querySelector('img');
            if (img) {
                img.style.width = '100%';
                img.style.height = '100%';
                img.style.objectFit = 'contain';
                img.style.display = 'block';
                if (isBook) {
                    img.style.borderRadius = '2px';
                } else {
                    img.style.borderRadius = '50%';
                }
            }
        }

        clearAnnotationAtSquare(square) {
            if (!this.annotationContainer) return;
            const existing = this.annotationContainer.querySelector(`[data-square="${square}"]`);
            if (existing) {
                existing.remove();
                this.annotationElements = this.annotationElements.filter(el => el !== existing);
            }
            delete this.moveAnnotations[square];
        }

        getSquarePosition(square) {
            let pos = this.positionCache.get(square);
            if (!pos) {
                pos = this.squareToPx(square);
                if (pos) {
                    this.positionCache.set(square, pos);
                }
            }
            return pos;
        }

        repositionAnnotations() {
            if (!this.annotationElements || this.annotationElements.length === 0 || this.isDestroyed) return;
            
            requestAnimationFrame(() => {
                this.annotationElements.forEach((el) => {
                    if (!el || !el.parentNode) return;
                    const sq = el.dataset?.square;
                    const type = el.dataset?.type;
                    if (sq) {
                        const pos = this.getSquarePosition(sq);
                        if (pos && pos.size && pos.size > 0) {
                            const isBook = type === 'book';
                            const size = pos.size;
                            const icon = MOVE_ICONS[type] || MOVE_ICONS.good;
                            
                            if (isBook) {
                                const s = Math.max(20, Math.round(size * 0.38));
                                el.style.left = (pos.x + size - s - 2) + 'px';
                                el.style.top = (pos.y + 2) + 'px';
                                el.style.width = s + 'px';
                                el.style.height = s + 'px';
                            } else {
                                const s = Math.max(28, Math.round(size * 0.60));
                                el.style.left = (pos.x + size - s - 1) + 'px';
                                el.style.top = (pos.y - 1) + 'px';
                                el.style.width = s + 'px';
                                el.style.height = s + 'px';
                            }
                        }
                    }
                });
            });
        }

        squareToPx(square) {
            if (!this.el || !square || this.isDestroyed) return null;
            
            try {
                const rect = this.el.getBoundingClientRect();
                const size = rect.width / 8;
                if (!size || size <= 0) return null;

                const file = square.charCodeAt(0) - 97;
                const rank = parseInt(square.charAt(1), 10) - 1;

                let x, y;
                if (this.orientation === 'black') {
                    x = (7 - file) * size;
                    y = (7 - rank) * size;
                } else {
                    x = file * size;
                    y = (7 - rank) * size;
                }
                
                return { x, y, size };
            } catch (e) {
                return null;
            }
        }

        clearAllAnnotations() {
            if (this.annotationContainer) {
                this.annotationContainer.innerHTML = '';
            }
            this.annotationElements = [];
            this.moveAnnotations = {};
            this.positionCache.clear();
        }

        // ==============================================
        // 8. SUGGESTED MOVES
        // ==============================================

        showSuggestedMoves(moves) {
            if (!this.ground || this.isDestroyed) return;

            this.suggestionShapes = [];
            this.renderShapes();

            if (!moves || moves.length === 0) {
                this.clearSuggestionPanel();
                return;
            }

            const shapes = [];
            moves.forEach((move, index) => {
                if (!move || !move.from || !move.to) return;

                shapes.push({
                    orig: move.from,
                    dest: move.to,
                    brush: index === 0 ? 'green' : 'yellow'
                });

                shapes.push({
                    orig: move.from,
                    brush: index === 0 ? 'paleGreen' : 'paleYellow'
                });
            });

            this.suggestionShapes = shapes;
            this.renderShapes();
            this.showSuggestionPanel(moves);
        }

        clearSuggestedMoves() {
            if (!this.ground || this.isDestroyed) return;
            this.suggestionShapes = [];
            this.renderShapes();
            this.clearSuggestionPanel();
        }

        clearSuggestionPanel() {
            const container = document.getElementById('move-suggestions');
            if (!container) return;
            container.innerHTML = '';
            container.style.display = 'none';
        }

        showSuggestionPanel(moves) {
            const container = document.getElementById('move-suggestions');
            if (!container || this.isDestroyed) return;

            container.innerHTML = '';
            container.style.display = 'block';

            const title = document.createElement('div');
            title.className = 'suggestions-title';
            title.textContent = '🔍 حرکات پیشنهادی';
            container.appendChild(title);

            moves.forEach((move, index) => {
                const item = document.createElement('div');
                item.className = 'suggestion-item' + (index === 0 ? ' best' : '');

                const rank = document.createElement('span');
                rank.className = 'suggestion-rank';
                rank.textContent = index === 0 ? '⭐' : String(index + 1);

                const moveText = document.createElement('span');
                moveText.className = 'suggestion-move';
                moveText.textContent = move.san || move.from + move.to;

                const score = document.createElement('span');
                score.className = 'suggestion-score';
                const scoreVal = Number(move.score) || 0;
                score.textContent = (scoreVal > 0 ? '+' : '') + (scoreVal / 100).toFixed(2);

                item.appendChild(rank);
                item.appendChild(moveText);
                item.appendChild(score);

                item.addEventListener('click', () => {
                    this.applySuggestedMove(move);
                });

                container.appendChild(item);
            });
        }

        applySuggestedMove(move) {
            if (window.Game && window.Game.handleMove) {
                window.Game.handleMove(move.from, move.to);
            }
        }

        renderShapes() {
            if (!this.ground || this.isDestroyed) return;
            
            try {
                const allShapes = [...this.pvShapes, ...this.suggestionShapes, ...this.drawnShapes];
                this.ground.set({ drawable: { shapes: allShapes } });
            } catch (e) {
                // ignore
            }
        }

        // ==============================================
        // 9. MOVE HANDLERS
        // ==============================================

        handleMove(orig, dest) {
            if (!this.interaction || this.isProcessingMove || this.isDestroyed) return;

            this.isProcessingMove = true;

            try {
                const move = this.chess.move({ from: orig, to: dest, promotion: 'q' });
                if (!move) {
                    this.refresh();
                    return;
                }

                this.history.push(move);
                this.cursor = this.history.length;
                this.playSound();
                this.refresh();

                this.clearAllAnnotations();

                if (window.Analysis && window.Analysis.onUserMove) {
                    window.Analysis.onUserMove(move, (annotation) => {
                        if (annotation) {
                            const iconType = annotation.type || annotation.cls || 'good';
                            this.showMoveAnnotation(dest, iconType, iconType);
                        }
                    });
                }
            } catch (e) {
                console.error('Error in handleMove:', e);
                this.refresh();
            } finally {
                this.isProcessingMove = false;
            }
        }

        handleSelect(square) {}

        handleDraw(shapes) {}

        // ==============================================
        // 10. LEGAL MOVES & REFRESH
        // ==============================================

        getLegalDests() {
            const dests = new Map();
            if (!this.chess || this.isDestroyed) return dests;
            
            try {
                const moves = this.chess.moves({ verbose: true });
                for (const move of moves) {
                    if (!dests.has(move.from)) {
                        dests.set(move.from, []);
                    }
                    const toList = dests.get(move.from);
                    if (!toList.includes(move.to)) {
                        toList.push(move.to);
                    }
                }
            } catch (e) {
                // ignore
            }
            return dests;
        }

        refresh() {
            if (!this.ground || this.isDestroyed) return;
            
            try {
                const config = {
                    fen: this.chess ? this.chess.fen() : 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
                    turnColor: this.chess && this.chess.turn() === 'w' ? 'white' : 'black',
                    lastMove: this.cursor > 0 && this.history[this.cursor - 1] ? 
                        [this.history[this.cursor - 1].from, this.history[this.cursor - 1].to] : 
                        undefined,
                    movable: {
                        dests: this.getLegalDests()
                    }
                };
                
                this.ground.set(config);
            } catch (e) {
                // ignore
            }
        }

        rebuildFromHistory() {
            if (!this.chess || this.isDestroyed) return;
            
            const tmp = new Chess();
            for (let i = 0; i < this.cursor && i < this.history.length; i++) {
                const m = this.history[i];
                try {
                    tmp.move({
                        from: m.from,
                        to: m.to,
                        promotion: m.promotion || 'q'
                    });
                } catch (e) {
                    break;
                }
            }
            this.chess = tmp;
        }

        notifyPositionChanged() {
            if (window.Analysis && window.Analysis.onPositionChanged) {
                window.Analysis.onPositionChanged();
            }
        }

        playSound() {
            if (!this.soundEnabled || this.isDestroyed) return;
            
            try {
                if (!this.audioContext) {
                    this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
                }
                
                if (this.audioContext.state === 'suspended') {
                    this.audioContext.resume();
                }
                
                const osc = this.audioContext.createOscillator();
                const gain = this.audioContext.createGain();
                
                osc.frequency.value = 620;
                gain.gain.setValueAtTime(0.06, this.audioContext.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.0001, this.audioContext.currentTime + 0.12);
                
                osc.connect(gain);
                gain.connect(this.audioContext.destination);
                
                osc.start();
                osc.stop(this.audioContext.currentTime + 0.13);
            } catch (e) {
                // ignore
            }
        }

        // ==============================================
        // 11. LOAD PGN - اصلاح شده (به عنوان متد کلاس)
        // ==============================================

        loadPGN(pgn) {
            if (!pgn || typeof pgn !== 'string') {
                console.warn('Invalid PGN');
                return false;
            }
            
            var trimmed = pgn.trim();
            if (trimmed.length === 0) {
                console.warn('Empty PGN');
                return false;
            }
            
            try {
                // روش 1: استفاده از Chess.js
                if (typeof Chess !== 'undefined') {
                    try {
                        // استخراج حرکات
                        var moves = this.extractMovesFromPGN(trimmed);
                        
                        if (moves && moves.length > 0) {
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
                                this.chess = chess;
                                if (this.ground) {
                                    this.ground.set({ fen: chess.fen() });
                                }
                                this.history = chess.history({ verbose: true });
                                this.cursor = this.history.length;
                                this.clearAllAnnotations();
                                this.positionCache.clear();
                                this.refresh();
                                console.log('✅ PGN loaded via Chess.js');
                                return true;
                            }
                        }
                    } catch(e) {
                        console.warn('Chess.js load failed:', e);
                    }
                }
                
                console.warn('❌ Failed to load PGN');
                return false;
                
            } catch (e) {
                console.error('❌ loadPGN error:', e);
                return false;
            }
        }

        /**
         * استخراج حرکات از PGN - متد کلاس
         */
        extractMovesFromPGN(pgn) {
            if (!pgn) return [];
            var moves = [];
            var lines = pgn.split('\n');
            
            for (var i = 0; i < lines.length; i++) {
                var line = lines[i].trim();
                if (line.startsWith('[')) continue;
                if (line.length === 0) continue;
                
                var clean = line.replace(/\d+\.\.\./g, '').replace(/\d+\./g, '').trim();
                var parts = clean.split(/\s+/);
                
                for (var j = 0; j < parts.length; j++) {
                    var part = parts[j].trim().replace(/[+#?!=]/g, '');
                    if (part && part.length > 0) {
                        var valid = /^[a-h][1-8]$|^[a-h][1-8][a-h][1-8]$|^[A-Z]?[a-h]?[1-8]?x?[a-h][1-8]$|^O-O$|^O-O-O$/;
                        if (valid.test(part) || part.length >= 2) {
                            moves.push(part);
                        }
                    }
                }
            }
            return moves;
        }

        // ==============================================
        // 12. PUBLIC API
        // ==============================================

        getAPI() {
            const self = this;
            return {
                start: () => {
                    if (!this.initialized && !this.isDestroyed) {
                        this.init();
                    }
                },
                handleMove: (orig, dest) => {
                    this.handleMove(orig, dest);
                },
                fen: () => this.chess ? this.chess.fen() : '',
                orientation: () => this.orientation,
                history: () => this.history,
                cursor: () => this.cursor,
                moveCount: () => this.history.length,
                isGameOver: () => this.chess ? this.chess.game_over() : true,
                inCheck: () => this.chess ? this.chess.in_check() : false,
                flip: () => {
                    this.orientation = this.orientation === 'white' ? 'black' : 'white';
                    if (this.ground) {
                        this.ground.set({ orientation: this.orientation });
                    }
                    this.positionCache.clear();
                    this.repositionAnnotations();
                    return this.orientation;
                },
                reset: () => {
                    this.chess = new Chess();
                    this.history = [];
                    this.cursor = 0;
                    this.clearAllAnnotations();
                    this.positionCache.clear();
                    this.refresh();
                },
                undo: () => {
                    if (this.cursor === 0 || this.isDestroyed) return false;
                    this.cursor--;
                    this.rebuildFromHistory();
                    this.clearAllAnnotations();
                    this.positionCache.clear();
                    this.refresh();
                    this.notifyPositionChanged();
                    return true;
                },
                redo: () => {
                    if (this.cursor >= this.history.length || this.isDestroyed) return false;
                    this.cursor++;
                    this.rebuildFromHistory();
                    this.clearAllAnnotations();
                    this.positionCache.clear();
                    this.refresh();
                    this.notifyPositionChanged();
                    return true;
                },
                loadPGN: (pgn) => {
                    return this.loadPGN(pgn);
                },
                exportPGN: () => this.chess ? this.chess.pgn() : '',
                gotoMove: (index) => {
                    try {
                        if (index < 0 || index > this.history.length || this.isDestroyed) return false;
                        this.cursor = index;
                        this.rebuildFromHistory();
                        this.clearAllAnnotations();
                        this.positionCache.clear();
                        this.refresh();
                        this.notifyPositionChanged();
                        return true;
                    } catch (e) {
                        return false;
                    }
                },
                applyUCI: (uci) => {
                    if (!uci || uci.length < 4 || this.isDestroyed) return false;
                    try {
                        const from = uci.slice(0, 2);
                        const to = uci.slice(2, 4);
                        const promotion = uci.length > 4 ? uci[4] : 'q';
                        
                        const move = this.chess.move({ from, to, promotion });
                        if (!move) return false;
                        
                        this.history.push(move);
                        this.cursor = this.history.length;
                        this.clearAllAnnotations();
                        this.positionCache.clear();
                        this.refresh();
                        return move;
                    } catch (e) {
                        return false;
                    }
                },
                setInteraction: (on) => {
                    this.interaction = on;
                    this.refresh();
                },
                setShapes: (shapes) => {
                    this.pvShapes = (shapes && shapes.slice()) || [];
                    this.renderShapes();
                },
                showMoveAnnotation: (square, type, className) => {
                    this.showMoveAnnotation(square, type, className);
                },
                showSuggestedMoves: (moves) => {
                    this.showSuggestedMoves(moves);
                },
                clearSuggestedMoves: () => {
                    this.clearSuggestedMoves();
                },
                clearAllAnnotations: () => {
                    this.clearAllAnnotations();
                },
                addSquareHighlight: (square, color) => {
                    if (!this.ground || this.isDestroyed) return;
                    this.drawnShapes.push({ orig: square, brush: color || 'paleBlue' });
                    this.renderShapes();
                },
                addArrowShape: (from, to, color) => {
                    if (!this.ground || this.isDestroyed) return;
                    this.drawnShapes.push({ orig: from, dest: to, brush: color || 'green' });
                    this.renderShapes();
                },
                clearShapes: () => {
                    this.drawnShapes = [];
                    this.renderShapes();
                },
                clearAllShapes: () => {
                    this.pvShapes = [];
                    this.suggestionShapes = [];
                    this.drawnShapes = [];
                    this.clearAllAnnotations();
                    this.clearSuggestionPanel();
                    this.renderShapes();
                },
                getSquareSize: () => {
                    if (!this.el || this.isDestroyed) return 50;
                    const rect = this.el.getBoundingClientRect();
                    return rect.width / 8;
                },
                result: () => {
                    if (!this.chess) return '*';
                    if (this.chess.in_checkmate()) {
                        return this.chess.turn() === 'w' ? '0-1' : '1-0';
                    }
                    if (this.chess.in_stalemate() || this.chess.in_draw()) {
                        return '1/2-1/2';
                    }
                    return '*';
                },
                inCheckKing: () => {
                    try {
                        if (!this.chess) return null;
                        const board = this.chess.board();
                        const turn = this.chess.turn();
                        const files = 'abcdefgh';
                        for (let r = 0; r < 8; r++) {
                            for (let f = 0; f < 8; f++) {
                                const p = board[r][f];
                                if (p && p.type === 'k' && p.color === turn) {
                                    return files[f] + (8 - r);
                                }
                            }
                        }
                    } catch (e) {
                        // ignore
                    }
                    return null;
                },
                setSound: (on) => { 
                    this.soundEnabled = on; 
                },
                getSound: () => this.soundEnabled,
                getIcon: (type) => {
                    const icon = MOVE_ICONS[type];
                    if (!icon) return null;
                    return {
                        ...icon,
                        html: getIconContent(type)
                    };
                },
                getIconTypes: () => {
                    return Object.keys(ICON_FILES);
                },
                destroy: () => {
                    this.isDestroyed = true;
                    
                    for (const listener of this.eventListeners) {
                        try {
                            listener.element.removeEventListener(listener.event, listener.handler);
                        } catch (e) {
                            // ignore
                        }
                    }
                    this.eventListeners = [];
                    
                    if (this.annotationContainer && this.annotationContainer.parentNode) {
                        this.annotationContainer.parentNode.removeChild(this.annotationContainer);
                    }
                    this.annotationContainer = null;
                    this.annotationElements = [];
                    this.moveAnnotations = {};
                    
                    if (this.ground) {
                        try {
                            this.ground.destroy();
                        } catch (e) {
                            // ignore
                        }
                        this.ground = null;
                    }
                    
                    this.positionCache.clear();
                    this.initialized = false;
                    console.log('♟️ Board destroyed');
                }
            };
        }
    }

    // ==============================================
    // 13. CSS ANIMATIONS
    // ==============================================
    
    function addAnimationStyles() {
        const style = document.createElement('style');
        style.textContent = `
            @keyframes annotationPopIn {
                0% { transform: scale(0) rotate(-15deg); opacity: 0; }
                60% { transform: scale(1.2) rotate(3deg); opacity: 1; }
                100% { transform: scale(1) rotate(0deg); opacity: 1; }
            }
            
            .move-annotation {
                animation: annotationPopIn 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
            }
            
            .move-annotation img {
                filter: drop-shadow(0 1px 2px rgba(0,0,0,0.2));
                display: block;
                width: 100%;
                height: 100%;
                object-fit: contain;
            }
            
            #move-suggestions {
                position: relative;
                width: 100%;
                box-sizing: border-box;
                margin-top: 10px;
                background: rgba(30, 30, 30, 0.92);
                backdrop-filter: blur(10px);
                border-radius: 12px;
                padding: 12px 16px;
                max-height: 260px;
                overflow-y: auto;
                box-shadow: 0 8px 32px rgba(0,0,0,0.4);
                z-index: 20;
                border: 1px solid rgba(255,255,255,0.08);
                display: none;
                color: #e0e0e0;
            }
            
            #move-suggestions .suggestions-title {
                font-size: 13px;
                font-weight: 600;
                color: #a0a0a0;
                margin-bottom: 8px;
                padding-bottom: 6px;
                border-bottom: 1px solid rgba(255,255,255,0.06);
            }
            
            #move-suggestions .suggestion-item {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 6px 8px;
                border-radius: 6px;
                cursor: pointer;
                transition: background 0.2s;
                font-size: 14px;
            }
            
            #move-suggestions .suggestion-item:hover {
                background: rgba(255,255,255,0.08);
            }
            
            #move-suggestions .suggestion-item.best {
                background: rgba(16, 185, 129, 0.15);
                border-left: 3px solid #10B981;
            }
            
            #move-suggestions .suggestion-rank {
                font-size: 12px;
                color: #888;
                min-width: 20px;
            }
            
            #move-suggestions .suggestion-move {
                flex: 1;
                font-weight: 500;
                color: #f0f0f0;
            }
            
            #move-suggestions .suggestion-score {
                font-size: 12px;
                color: #888;
                font-family: monospace;
            }
        `;
        document.head.appendChild(style);
    }

    // ==============================================
    // 14. BOOT
    // ==============================================

    let boardInstance = null;

    function initBoard() {
        if (boardInstance) {
            console.log('♟️ Board already initialized');
            return;
        }
        
        console.log('♟️ Initializing board (PNG Icons Version v3.0.0)');
        
        addAnimationStyles();
        boardInstance = new BoardController();
        
        if (boardInstance && boardInstance.getAPI) {
            window.Game = boardInstance.getAPI();
            console.log('✅ Board API ready!');
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initBoard);
    } else {
        setTimeout(initBoard, 50);
    }

})();
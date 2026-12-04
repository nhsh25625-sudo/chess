/**
 * app.js - Application Orchestrator
 * نسخه نهایی - کاملاً ساده و بدون خطا
 */

(function () {
    'use strict';

    // ==============================================
    // 1. TOAST SYSTEM
    // ==============================================

    window.showToast = function(message, duration) {
        duration = duration || 3000;
        var toast = document.getElementById('toast');
        if (!toast) {
            console.log('[Toast]', message);
            return;
        }
        toast.textContent = message;
        toast.hidden = false;
        clearTimeout(toast._timer);
        toast._timer = setTimeout(function() {
            toast.hidden = true;
        }, duration);
    };

    // ==============================================
    // 2. MODALS
    // ==============================================

    function openModal(id) {
        var m = document.getElementById(id);
        if (m) m.hidden = false;
    }

    function closeModal(id) {
        var m = document.getElementById(id);
        if (m) m.hidden = true;
    }

    // ==============================================
    // SET ANALYZING - نمایش وضعیت تحلیل
    // ==============================================

    window.setAnalyzing = function(visible, text, progress) {
        var overlay = document.getElementById('analyzing');
        if (!overlay) return;

        if (visible) {
            overlay.hidden = false;
            var txt = overlay.querySelector('.analyzing-text');
            if (txt && text) txt.textContent = text;
            
            var bar = document.getElementById('analyzing-progress-bar');
            if (bar) {
                bar.style.width = Math.min(100, progress || 0) + '%';
            }
            
            // اطمینان از استایل درست
            overlay.style.cssText = `
                position: fixed !important;
                bottom: 20px !important;
                left: 50% !important;
                transform: translateX(-50%) !important;
                background: var(--bg-secondary, #1a1a2e) !important;
                border: 1px solid var(--border, rgba(255,255,255,0.08)) !important;
                border-radius: 12px !important;
                padding: 10px 20px !important;
                z-index: 9999 !important;
                display: flex !important;
                align-items: center !important;
                gap: 12px !important;
                box-shadow: 0 8px 32px rgba(0,0,0,0.5) !important;
                backdrop-filter: blur(16px) !important;
                -webkit-backdrop-filter: blur(16px) !important;
                font-size: 0.8rem !important;
                width: auto !important;
                height: auto !important;
                min-height: unset !important;
                max-height: none !important;
                top: auto !important;
                right: auto !important;
            `;
        } else {
            overlay.hidden = true;
            overlay.style.cssText = '';
            var bar = document.getElementById('analyzing-progress-bar');
            if (bar) bar.style.width = '0%';
        }
    };

    // ==============================================
    // 4. NAVIGATION
    // ==============================================

    function newGame() {
        if (window.Analysis && window.Analysis.isAuto && window.Analysis.isAuto()) {
            window.Analysis.toggleAuto(false);
        }
        if (window.Game && window.Game.reset) {
            window.Game.reset();
        }
        if (window.Analysis && window.Analysis.reset) {
            window.Analysis.reset();
        }
        updateAutoButton();
        window.showToast('♟️ بازی جدید');
        setAnalyzing(false);
    }

    function flipBoard() {
        if (window.Game && window.Game.flip) {
            window.Game.flip();
            window.showToast('🔄 چرخش صفحه');
        }
    }

    // ==============================================
    // 5. PGN LOAD
    // ==============================================

    function loadPGN(pgn) {
        if (!pgn || !pgn.trim()) {
            window.showToast('❌ لطفا PGN را وارد کنید');
            return;
        }

        if (!window.Game) {
            window.showToast('❌ موتور بازی در دسترس نیست');
            return;
        }

        // ===== بارگذاری با Analysis =====
        if (window.Analysis && window.Analysis.loadMultiGamePGN) {
            var games = window.Analysis.loadMultiGamePGN(pgn);
            
            if (games && games.length > 0) {
                window.showToast('📚 ' + games.length + ' بازی بارگذاری شد');
                updateGameCounter();
                
                if (games.length > 1) {
                    setTimeout(function() {
                        openModal('modal-games');
                        if (window.Analysis.renderGameList) {
                            window.Analysis.renderGameList();
                        }
                    }, 300);
                }
            } else {
                var ok = window.Game.loadPGN(pgn);
                if (!ok) {
                    window.showToast('❌ PGN نامعتبر است');
                    return;
                }
                if (window.Analysis) {
                    window.Analysis.onPositionLoaded(window.Game.fen());
                }
                window.showToast('✅ PGN بارگذاری شد');
            }
        } else {
            var ok = window.Game.loadPGN(pgn);
            if (!ok) {
                window.showToast('❌ PGN نامعتبر است');
                return;
            }
            if (window.Analysis) {
                window.Analysis.onPositionLoaded(window.Game.fen());
            }
            window.showToast('✅ PGN بارگذاری شد');
        }

        closeModal('modal-pgn');
        
        // ===== تحلیل خودکار (با overlay کوچک) =====
        if (window.Analysis && window.Analysis.analyzePGN) {
            setAnalyzing(true, 'تحلیل بازی...', 0);
            
            window.Analysis.analyzePGN(pgn, { depth: 18, timePerMove: 300 })
                .then(function(review) {
                    setAnalyzing(false);
                    if (review && review.summary) {
                        var acc = Math.round((review.whiteAccuracy + review.blackAccuracy) / 2);
                        window.showToast('✅ تحلیل کامل - دقت: ' + acc + '%');
                        updateAccuracyStat(review);
                    } else {
                        window.showToast('✅ تحلیل کامل شد');
                    }
                    if (window.Analysis.renderMoves) {
                        window.Analysis.renderMoves();
                    }
                })
                .catch(function(err) {
                    setAnalyzing(false);
                    console.error('Analysis error:', err);
                    window.showToast('⚠️ تحلیل با خطا مواجه شد');
                });
        }
    }

    function updateAccuracyStat(review) {
        var el = document.getElementById('stat-accuracy');
        if (el && review) {
            var acc = Math.round((review.whiteAccuracy + review.blackAccuracy) / 2);
            el.textContent = acc + '%';
        }
    }

    function updateGameCounter() {
        var counter = document.getElementById('header-game-counter');
        if (!counter) return;
        
        var count = 0;
        if (window.Analysis && window.Analysis.getGameCount) {
            count = window.Analysis.getGameCount();
        }
        
        if (count > 0) {
            var current = 0;
            if (window.Analysis && window.Analysis.getCurrentGameIndex) {
                current = window.Analysis.getCurrentGameIndex() + 1;
            }
            counter.textContent = current + '/' + count;
            counter.style.display = 'inline';
        } else {
            counter.style.display = 'none';
        }
    }

    // ==============================================
    // EXPOSE ANALYSIS FUNCTIONS
    // ==============================================

    // توابع مورد نیاز analysis.js
    window.renderGameList = function() {
        if (window.Analysis && window.Analysis.renderGameList) {
            window.Analysis.renderGameList();
        }
    };

    window.loadGameByIndex = function(index) {
        if (window.Analysis && window.Analysis.loadGameByIndex) {
            window.Analysis.loadGameByIndex(index);
        }
    };

    window.updateGameCounter = function() {
        if (window.Analysis && window.Analysis.updateGameCounter) {
            window.Analysis.updateGameCounter();
        }
    };

    window.setAnalyzing = function(visible, text, progress) {
        var overlay = document.getElementById('analyzing');
        if (!overlay) return;

        if (visible) {
            overlay.hidden = false;
            var txt = overlay.querySelector('.analyzing-text');
            if (txt && text) txt.textContent = text;
            
            var bar = document.getElementById('analyzing-progress-bar');
            if (bar) {
                bar.style.width = Math.min(100, progress || 0) + '%';
            }
            
            overlay.style.cssText = `
                position: fixed !important;
                bottom: 20px !important;
                left: 50% !important;
                transform: translateX(-50%) !important;
                background: var(--bg-secondary, #1a1a2e) !important;
                border: 1px solid var(--border, rgba(255,255,255,0.08)) !important;
                border-radius: 12px !important;
                padding: 8px 16px !important;
                z-index: 9999 !important;
                display: flex !important;
                align-items: center !important;
                gap: 10px !important;
                box-shadow: 0 8px 32px rgba(0,0,0,0.5) !important;
                backdrop-filter: blur(16px) !important;
                font-size: 0.75rem !important;
                width: auto !important;
                height: auto !important;
                min-height: unset !important;
                max-height: none !important;
                top: auto !important;
                right: auto !important;
            `;
        } else {
            overlay.hidden = true;
            overlay.style.cssText = '';
            var bar = document.getElementById('analyzing-progress-bar');
            if (bar) bar.style.width = '0%';
        }
    };

    // ==============================================
    // 6. SAVE / LOAD
    // ==============================================

    var GAMES_KEY = 'chessAnalyzerGames';

    function readGames() {
        try {
            var list = JSON.parse(localStorage.getItem(GAMES_KEY) || '[]');
            return Array.isArray(list) ? list : [];
        } catch (e) {
            return [];
        }
    }

    function writeGames(list) {
        try {
            localStorage.setItem(GAMES_KEY, JSON.stringify(list));
            return true;
        } catch (e) {
            return false;
        }
    }

    function saveGame() {
        if (!window.Game || !window.Game.exportPGN) {
            window.showToast('❌ بازی در دسترس نیست');
            return;
        }
        
        var pgn = window.Game.exportPGN();
        if (!pgn || !pgn.trim()) {
            window.showToast('⚠️ هیچ حرکتی برای ذخیره نیست');
            return;
        }
        
        var list = readGames();
        var game = {
            id: Date.now(),
            name: 'بازی ' + (list.length + 1),
            date: new Date().toISOString(),
            pgn: pgn,
            moves: window.Game.history ? window.Game.history().length : 0
        };
        list.push(game);
        
        if (!writeGames(list)) {
            window.showToast('❌ ذخیره ناموفق');
            return;
        }
        window.showToast('✅ بازی ذخیره شد');
    }

    function renderSavedGames() {
        var container = document.getElementById('games-list');
        if (!container) return;

        var list = readGames();
        container.innerHTML = '';

        if (list.length === 0) {
            var empty = document.createElement('div');
            empty.className = 'empty-state';
            empty.textContent = '📭 هیچ بازی ذخیره‌ای یافت نشد';
            container.appendChild(empty);
            return;
        }

        var listEl = document.createElement('div');
        listEl.className = 'games-list';

        list.slice().reverse().forEach(function(game) {
            var item = document.createElement('div');
            item.className = 'game-item';

            var title = document.createElement('div');
            title.className = 'game-title';
            title.textContent = game.name;

            var meta = document.createElement('div');
            meta.className = 'game-meta';
            var d = new Date(game.date || game.id);
            meta.textContent = d.toLocaleDateString('fa-IR') + ' | ' + (game.moves || 0) + ' حرکت';

            var actions = document.createElement('div');
            actions.className = 'game-actions';

            var loadBtn = document.createElement('button');
            loadBtn.className = 'btn btn-sm primary';
            loadBtn.textContent = '📂 بارگذاری';
            loadBtn.addEventListener('click', function(e) {
                e.stopPropagation();
                if (window.Game && window.Game.loadPGN(game.pgn)) {
                    if (window.Analysis) {
                        window.Analysis.onPositionLoaded(window.Game.fen());
                    }
                    closeModal('modal-games');
                    window.showToast('✅ بازی بارگذاری شد');
                } else {
                    window.showToast('❌ خطا در بارگذاری');
                }
            });

            var delBtn = document.createElement('button');
            delBtn.className = 'btn btn-sm danger';
            delBtn.textContent = '🗑️ حذف';
            delBtn.addEventListener('click', function(e) {
                e.stopPropagation();
                if (confirm('حذف این بازی؟')) {
                    var remaining = readGames().filter(function(g) { return g.id !== game.id; });
                    writeGames(remaining);
                    renderSavedGames();
                    window.showToast('🗑️ بازی حذف شد');
                }
            });

            actions.appendChild(loadBtn);
            actions.appendChild(delBtn);
            item.appendChild(title);
            item.appendChild(meta);
            item.appendChild(actions);
            listEl.appendChild(item);
        });

        container.appendChild(listEl);
    }

    function showGames() {
        renderSavedGames();
        openModal('modal-games');
    }

    // ==============================================
    // 7. EXPORT
    // ==============================================

    function exportPGN() {
        if (!window.Game || !window.Game.exportPGN) return;
        var pgn = window.Game.exportPGN();
        if (!pgn || !pgn.trim()) {
            window.showToast('⚠️ هیچ حرکتی نیست');
            return;
        }
        
        try {
            var blob = new Blob([pgn], { type: 'text/plain;charset=utf-8' });
            var a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'game_' + new Date().getTime() + '.pgn';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(a.href);
            window.showToast('✅ خروجی گرفته شد');
        } catch (e) {
            window.showToast('❌ خطا');
            console.error(e);
        }
    }

    // ==============================================
    // 8. REPORT
    // ==============================================

    function showReport() {
        var review = window.Analysis && window.Analysis.reviewData ? window.Analysis.reviewData() : null;
        var content = document.getElementById('report-content');
        if (!content) return;

        if (!review || !review.moves || !review.moves.length) {
            content.innerHTML = '<div class="empty-state">📊 هنوز تحلیلی انجام نشده است</div>';
            openModal('modal-report');
            return;
        }

        var html = '<div style="font-family: Vazirmatn, sans-serif; font-size:0.85rem;">';
        html += '<h3 style="margin-bottom:12px;">📊 گزارش تحلیل</h3>';
        html += '<div style="display:flex;justify-content:space-between;margin-bottom:16px;flex-wrap:wrap;gap:8px;">';
        html += '<div><strong>⚪ ' + (review.whiteName || 'White') + '</strong> دقت: ' + (review.whiteAccuracy || 0).toFixed(1) + '%</div>';
        html += '<div><strong>⚫ ' + (review.blackName || 'Black') + '</strong> دقت: ' + (review.blackAccuracy || 0).toFixed(1) + '%</div>';
        html += '<div>نتیجه: ' + (review.result || '*') + '</div>';
        html += '</div>';
        
        html += '<div style="max-height:350px;overflow-y:auto;font-size:0.75rem;">';
        html += '<table style="width:100%;border-collapse:collapse;text-align:right;">';
        html += '<thead><tr style="border-bottom:1px solid var(--border);">';
        html += '<th style="padding:4px 6px;">#</th><th style="padding:4px 6px;">حرکت</th>';
        html += '<th style="padding:4px 6px;">کیفیت</th><th style="padding:4px 6px;">دقت</th>';
        html += '</tr></thead><tbody>';
        
        (review.moves || []).forEach(function(m) {
            var num = Math.floor(m.index / 2) + 1 + (m.side === 'white' ? '.' : '…');
            var cls = m.classification || 'good';
            var label = cls.charAt(0).toUpperCase() + cls.slice(1);
            var acc = typeof m.accuracy === 'number' ? m.accuracy.toFixed(1) + '%' : '—';
            html += '<tr style="border-bottom:1px solid var(--border);">';
            html += '<td style="padding:3px 6px;color:var(--text-muted);">' + num + '</td>';
            html += '<td style="padding:3px 6px;font-family:Inter,monospace;">' + (m.san || '—') + '</td>';
            html += '<td style="padding:3px 6px;">' + label + '</td>';
            html += '<td style="padding:3px 6px;">' + acc + '</td>';
            html += '</tr>';
        });
        
        html += '</tbody></table></div></div>';
        content.innerHTML = html;
        openModal('modal-report');
    }

    // ==============================================
    // 9. CONTROLS
    // ==============================================

    function updateAutoButton() {
        var btn = document.getElementById('btn-auto');
        if (!btn) return;
        var on = window.Analysis && window.Analysis.isAuto && window.Analysis.isAuto();
        btn.classList.toggle('active', on);
        btn.innerHTML = on ? '<i class="fas fa-pause"></i>' : '<i class="fas fa-play"></i>';
    }

    function toggleAuto() {
        if (!window.Analysis || !window.Analysis.toggleAuto) return;
        window.Analysis.toggleAuto(!window.Analysis.isAuto());
        updateAutoButton();
        window.showToast(window.Analysis.isAuto() ? '▶️ خودکار فعال' : '⏸️ خودکار غیرفعال');
    }

    function toggleSound() {
        if (window.Game && window.Game.toggleSound) {
            window.Game.toggleSound();
        }
        var btn = document.getElementById('btn-sound');
        if (btn) {
            var on = window.Game && window.Game.getSound ? window.Game.getSound() : true;
            btn.innerHTML = on ? '<i class="fas fa-volume-up"></i>' : '<i class="fas fa-volume-mute"></i>';
        }
        window.showToast('🔊 صدا');
    }

    function toggleBook() {
        if (!window.Analysis || !window.Analysis.showBookAnnotations) {
            window.showToast('📖 حرکات کتابی');
            return;
        }
        var on = !window.Analysis.getBookAnnotations();
        window.Analysis.showBookAnnotations(on);
        var btn = document.getElementById('btn-book');
        if (btn) btn.classList.toggle('active', on);
        window.showToast(on ? '📖 نمایش کتابی' : '📖 مخفی کردن کتابی');
    }

    // ==============================================
    // 10. KEYBOARD
    // ==============================================

    function handleKeydown(e) {
        var t = e.target;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        
        switch ((e.key || '').toLowerCase()) {
            case 'u':
                e.preventDefault();
                if (window.Game && window.Game.undo) {
                    window.Game.undo();
                    if (window.Analysis) window.Analysis.onPositionChanged();
                    window.showToast('↩️ برگشت');
                }
                break;
            case 'r':
                e.preventDefault();
                if (window.Game && window.Game.redo) {
                    window.Game.redo();
                    if (window.Analysis) window.Analysis.onPositionChanged();
                    window.showToast('↪️ جلو');
                }
                break;
            case 'f':
                e.preventDefault();
                flipBoard();
                break;
            case 'a':
                e.preventDefault();
                toggleAuto();
                break;
            case 'n':
                e.preventDefault();
                newGame();
                break;
            case 's':
                if (e.shiftKey) {
                    e.preventDefault();
                    saveGame();
                }
                break;
        }
    }

    // ==============================================
    // 11. BIND ALL
    // ==============================================

    function bind(id, handler) {
        var el = document.getElementById(id);
        if (el) el.addEventListener('click', handler);
    }

    function bindAll() {
        // Navigation
        document.querySelectorAll('[data-nav]').forEach(function(el) {
            el.addEventListener('click', function(e) {
                e.preventDefault();
                var action = el.getAttribute('data-nav');
                switch (action) {
                    case 'new': newGame(); break;
                    case 'pgn': openModal('modal-pgn'); break;
                    case 'save': saveGame(); break;
                    case 'load': showGames(); break;
                    case 'help': openModal('modal-help'); break;
                }
            });
        });

        // Controls
        bind('btn-undo', function() {
            if (window.Game && window.Game.undo) {
                window.Game.undo();
                if (window.Analysis) window.Analysis.onPositionChanged();
                window.showToast('↩️ برگشت');
            }
        });
        bind('btn-redo', function() {
            if (window.Game && window.Game.redo) {
                window.Game.redo();
                if (window.Analysis) window.Analysis.onPositionChanged();
                window.showToast('↪️ جلو');
            }
        });
        bind('btn-flip', flipBoard);
        bind('btn-new', newGame);
        bind('btn-auto', toggleAuto);
        bind('btn-sound', toggleSound);
        bind('btn-book', toggleBook);
        bind('btn-import', function() { openModal('modal-pgn'); });
        bind('btn-export', exportPGN);
        bind('btn-save', saveGame);
        bind('btn-report', showReport);

        // PGN apply
        bind('pgn-apply', function() {
            var input = document.getElementById('pgn-input');
            if (input && input.value.trim()) {
                loadPGN(input.value);
            } else {
                window.showToast('⚠️ لطفاً PGN را وارد کنید');
            }
        });

        // File upload
        var fileInput = document.getElementById('pgn-file');
        if (fileInput) {
            fileInput.addEventListener('change', function() {
                var file = this.files[0];
                if (!file) return;
                var fn = document.getElementById('file-name');
                if (fn) fn.textContent = file.name;
                var reader = new FileReader();
                reader.onload = function(e) {
                    var pgn = e.target.result;
                    var input = document.getElementById('pgn-input');
                    if (input) input.value = pgn;
                    loadPGN(pgn);
                };
                reader.readAsText(file);
            });
        }

        // Modals
        document.querySelectorAll('[data-close]').forEach(function(btn) {
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                var modal = this.closest('.modal');
                if (modal) modal.hidden = true;
            });
        });
        document.querySelectorAll('.modal').forEach(function(m) {
            m.addEventListener('click', function(e) {
                if (e.target === this) this.hidden = true;
            });
        });

        // Depth
        var DEPTHS = [10, 15, 20, 25, 30];
        var TIMES = [400, 800, 1500, 3000, 5000];

        function applyDepth(idx) {
            idx = Math.max(0, Math.min(DEPTHS.length - 1, idx || 2));
            var d = DEPTHS[idx];
            var t = TIMES[idx];
            
            var dt = document.getElementById('depth-text');
            if (dt) dt.textContent = d;
            
            var tm = document.getElementById('depth-time');
            if (tm) tm.textContent = '~' + (t / 1000).toFixed(1) + 's';
            
            if (window.Analysis && window.Analysis.setDepth) {
                window.Analysis.setDepth(t);
            }
            
            var slider = document.getElementById('depth-slider');
            if (slider) slider.value = idx;
            
            document.querySelectorAll('.depth-preset').forEach(function(b) {
                var bi = parseInt(b.getAttribute('data-depth'), 10);
                b.classList.toggle('active', bi === idx);
            });
        }

        var slider = document.getElementById('depth-slider');
        if (slider) {
            slider.addEventListener('input', function() {
                applyDepth(parseInt(slider.value, 10) || 0);
            });
        }

        document.querySelectorAll('.depth-preset').forEach(function(b) {
            b.addEventListener('click', function() {
                applyDepth(parseInt(b.getAttribute('data-depth'), 10) || 0);
            });
        });

        applyDepth(2);

        // Keyboard
        document.addEventListener('keydown', handleKeydown);

        // Theme
        var savedTheme = localStorage.getItem('theme');
        if (savedTheme) {
            document.body.setAttribute('data-theme', savedTheme);
            var icon = document.getElementById('theme-icon');
            if (icon) icon.className = savedTheme === 'light' ? 'fas fa-sun' : 'fas fa-moon';
        }

        // Theme toggle
        var themeToggle = document.getElementById('theme-toggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', function() {
                var isDark = document.body.getAttribute('data-theme') !== 'light';
                var theme = isDark ? 'light' : 'dark';
                document.body.setAttribute('data-theme', theme);
                localStorage.setItem('theme', theme);
                var icon = document.getElementById('theme-icon');
                if (icon) icon.className = theme === 'light' ? 'fas fa-sun' : 'fas fa-moon';
                window.showToast(theme === 'light' ? '☀️ تم روشن' : '🌙 تم تیره');
            });
        }

        // Update states
        updateAutoButton();
        updateGameCounter();

        // Check for saved games
        if (window.Analysis && window.Analysis.getGameCount) {
            var count = window.Analysis.getGameCount();
            if (count > 0) {
                updateGameCounter();
                if (window.Analysis.renderGameList) {
                    window.Analysis.renderGameList();
                }
            }
        }

        console.log('✅ All events bound');
    }

    // ==============================================
    // 12. BOOT
    // ==============================================

    function boot() {
        console.log('🚀 Booting Chess Application...');
        
        if (window.Game && window.Game.start) {
            window.Game.start();
        }
        
        if (window.Analysis && window.Analysis.reset) {
            window.Analysis.reset();
            if (window.Analysis.checkEngineHealth) {
                window.Analysis.checkEngineHealth();
            }
        }
        
        bindAll();
        
        var ev = document.getElementById('engine-version');
        if (ev) ev.textContent = 'ChessReview Engine';
        
        document.dispatchEvent(new Event('app-ready'));
        console.log('✅ Chess Application ready!');
        console.log('📖 Shortcuts: U=Undo, R=Redo, F=Flip, A=Auto, N=New');
    }

    // ==============================================
    // 13. EXPOSE
    // ==============================================

    // ==============================================
    // LOAD PGN
    // ==============================================

    window.loadPGN = function(pgn) {
        if (!pgn || typeof pgn !== 'string') {
            window.showToast('❌ لطفا PGN معتبر وارد کنید');
            return;
        }
        
        var trimmed = pgn.trim();
        if (trimmed.length === 0) {
            window.showToast('❌ PGN نمی‌تواند خالی باشد');
            return;
        }
        
        // استفاده از Analysis برای بارگذاری چندین بازی
        if (window.Analysis && window.Analysis.loadMultiGamePGN) {
            var games = window.Analysis.loadMultiGamePGN(trimmed);
            
            if (games && games.length > 0) {
                window.showToast('📚 ' + games.length + ' بازی بارگذاری شد');
                // نمایش مودال بازی‌ها
                setTimeout(function() {
                    openModal('modal-games');
                    if (window.Analysis.renderGameList) {
                        window.Analysis.renderGameList();
                    }
                }, 300);
            } else {
                window.showToast('⚠️ هیچ بازی معتبری یافت نشد');
            }
        } else {
            // Fallback
            if (window.Game && window.Game.loadPGN) {
                var ok = window.Game.loadPGN(trimmed);
                if (ok) {
                    window.showToast('✅ PGN بارگذاری شد');
                } else {
                    window.showToast('❌ خطا در بارگذاری PGN');
                }
            }
        }
    };

    // تابع تحلیل بازی با ایندکس
    window.analyzeGameByIndex = function(index) {
        if (window.Analysis && window.Analysis.analyzeGameByIndex) {
            window.Analysis.analyzeGameByIndex(index);
        }
    };
    window.loadMultiGamePGN = function(pgn) {
        if (window.Analysis && window.Analysis.loadMultiGamePGN) {
            return window.Analysis.loadMultiGamePGN(pgn);
        }
        return loadPGN(pgn);
    };
    window.renderGameList = function() {
        if (window.Analysis && window.Analysis.renderGameList) {
            window.Analysis.renderGameList();
        }
        renderSavedGames();
    };
    window.loadSavedGames = function() {
        renderSavedGames();
        updateGameCounter();
    };
    window.getGameCount = function() {
        if (window.Analysis && window.Analysis.getGameCount) {
            return window.Analysis.getGameCount();
        }
        return 0;
    };
    window.newGame = newGame;
    window.flipBoard = flipBoard;
    window.saveGame = saveGame;
    window.exportPGN = exportPGN;
    window.showReport = showReport;
    window.toggleAuto = toggleAuto;
    window.undoMove = function() {
        if (window.Game && window.Game.undo) {
            window.Game.undo();
            if (window.Analysis) window.Analysis.onPositionChanged();
            window.showToast('↩️ برگشت');
        }
    };
    window.redoMove = function() {
        if (window.Game && window.Game.redo) {
            window.Game.redo();
            if (window.Analysis) window.Analysis.onPositionChanged();
            window.showToast('↪️ جلو');
        }
    };
    window.showBookMoves = toggleBook;
    window.generateReport = function() {
        var review = window.Analysis && window.Analysis.reviewData ? window.Analysis.reviewData() : null;
        if (!review) return '<p>📊 هنوز تحلیلی نشده است</p>';
        return '<p>دقت سفید: ' + (review.whiteAccuracy || 0).toFixed(1) + '%</p>' +
               '<p>دقت سیاه: ' + (review.blackAccuracy || 0).toFixed(1) + '%</p>';
    };
    window.setDepth = function(d) {
        var DEPTHS = [10, 15, 20, 25, 30];
        var TIMES = [400, 800, 1500, 3000, 5000];
        var idx = DEPTHS.indexOf(d);
        if (idx === -1) idx = 2;
        if (window.Analysis && window.Analysis.setDepth) {
            window.Analysis.setDepth(TIMES[idx]);
        }
    };

    // ==============================================
    // 14. START
    // ==============================================

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        setTimeout(boot, 100);
    }

})();
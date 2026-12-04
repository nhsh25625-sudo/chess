/**
 * config.js - Application Configuration
 * Version: 2.0.0 - کاملاً بهینه و بدون مشکل
 */

(function() {
    'use strict';

    // ==============================================
    // 1. تشخیص محیط و کنترل لاگ
    // ==============================================
    
    const isProduction = window.location.hostname !== 'localhost' && 
                        !window.location.hostname.includes('127.0.0.1') &&
                        !window.location.hostname.includes('192.168.');
    
    // فقط در محیط توسعه لاگ‌ها نمایش داده شوند
    if (isProduction) {
        // ذخیره‌سازی توابع اصلی برای بازیابی در صورت نیاز
        const originalLog = console.log;
        const originalWarn = console.warn;
        const originalError = console.error;
        const originalInfo = console.info;
        
        // جایگزینی با توابع خالی برای کاهش مصرف CPU
        console.log = function() {};
        console.warn = function() {};
        console.info = function() {};
        
        // خطاها همچنان در محیط Production هم نمایش داده می‌شوند (برای دیباگ)
        // ولی با یک فیلتر ساده
        console.error = function() {
            // فقط خطاهای واقعی را نمایش بده (نه خطاهای بی‌اهمیت)
            const args = Array.from(arguments);
            const shouldShow = args.some(arg => 
                typeof arg === 'string' && 
                (arg.includes('critical') || 
                 arg.includes('fatal') || 
                 arg.includes('emergency'))
            );
            if (shouldShow) {
                originalError.apply(console, args);
            }
        };
        
        // اضافه کردن متد برای بازیابی لاگ در صورت نیاز
        console.enableLogging = function() {
            console.log = originalLog;
            console.warn = originalWarn;
            console.error = originalError;
            console.info = originalInfo;
        };
        
        console.disableLogging = function() {
            console.log = function() {};
            console.warn = function() {};
            console.info = function() {};
            console.error = function() {
                const args = Array.from(arguments);
                const shouldShow = args.some(arg => 
                    typeof arg === 'string' && 
                    (arg.includes('critical') || 
                     arg.includes('fatal') || 
                     arg.includes('emergency'))
                );
                if (shouldShow) {
                    originalError.apply(console, args);
                }
            };
        };
    }

    // ==============================================
    // 2. Configuration Object
    // ==============================================

    const CONFIG = {
        // API path relative to the frontend directory
        API_BASE: 'backend/api/',
        
        // ChessReviewEngine (new analysis engine) - base URL of the FastAPI backend
        // Override by setting localStorage key 'chess_review_engine_url'
        ENGINE_URL: 'http://localhost:5050',
        
        // Default analysis parameters sent to ChessReviewEngine
        REVIEW_DEFAULT_DEPTH: 18,
        REVIEW_DEFAULT_TIME_PER_MOVE_MS: 300,
        REVIEW_POLL_INTERVAL_MS: 1500,
        REVIEW_MAX_WAIT_MS: 600000, // 10 minutes
        
        // Depth levels for engine analysis
        DEPTHS: [
            { plies: 10, ms: 400, label: 'سریع', labelEn: 'Fast' },
            { plies: 15, ms: 800, label: 'معمولی', labelEn: 'Normal' },
            { plies: 20, ms: 1500, label: 'عمیق', labelEn: 'Deep' },
            { plies: 25, ms: 3000, label: 'عمیق‌تر', labelEn: 'Deeper' },
            { plies: 30, ms: 5000, label: 'حرفه‌ای', labelEn: 'Master' }
        ],
        
        // Storage keys
        STORAGE_KEY: 'chess_game_data',
        GAMES_KEY: 'chessGames',
        THEME_KEY: 'chess_theme',
        LANGUAGE_KEY: 'chess_language',
        
        // Auto-save settings
        AUTO_SAVE_INTERVAL: 30000, // 30 seconds
        MAX_HISTORY: 100,
        
        // Board themes
        BOARD_THEMES: {
            classic: { light: '#f0d9b5', dark: '#b58863', name: 'کلاسیک' },
            green: { light: '#e8f0e0', dark: '#7a9a5a', name: 'سبز' },
            blue: { light: '#ddeeff', dark: '#4488bb', name: 'آبی' },
            wood: { light: '#deb887', dark: '#8b6914', name: 'چوبی' },
            marble: { light: '#f5f0e8', dark: '#a09080', name: 'مرمری' },
            cosmic: { light: '#1a1a3e', dark: '#2d1b69', name: 'کیهانی' },
            gold: { light: '#f5e6ca', dark: '#c9a84c', name: 'طلایی' }
        },
        
        // Available board themes list
        AVAILABLE_THEMES: ['classic', 'green', 'blue', 'wood', 'marble', 'cosmic', 'gold'],
        
        // Default settings
        DEFAULTS: {
            theme: 'classic',
            boardTheme: 'classic',
            language: 'fa',
            depthIndex: 2, // 20 plies
            soundEnabled: true,
            autoPlay: false,
            showBookMoves: true
        },
        
        // UI Configuration
        UI: {
            toastDuration: 3000,
            animationDuration: 300,
            preloaderTimeout: 5000,
            maxMoveDisplay: 50
        },
        
        // Engine configuration
        ENGINE: {
            maxDepth: 30,
            minDepth: 10,
            defaultDepth: 20,
            moveTimeMin: 400,
            moveTimeMax: 5000,
            multiPvCount: 3
        },
        
        // Feature flags
        FEATURES: {
            enableBookMoves: true,
            enableAutoPlay: true,
            enableSound: true,
            enableDragDrop: true,
            enablePGNExport: true,
            enableLocalStorage: true
        }
    };

    // ==============================================
    // 3. Helper Functions
    // ==============================================
    
    // Resolve API base URL
    window.resolveApiBase = function() {
        return new Promise(function(resolve) {
            // اگر API_BASE تنظیم شده باشد از آن استفاده کن
            if (CONFIG.API_BASE) {
                // بررسی اینکه آیا مسیر با http شروع می‌شود یا خیر
                if (CONFIG.API_BASE.startsWith('http://') || CONFIG.API_BASE.startsWith('https://')) {
                    resolve(CONFIG.API_BASE);
                } else {
                    // ساخت URL کامل با توجه به موقعیت فعلی
                    const baseUrl = window.location.origin + '/' + CONFIG.API_BASE.replace(/^\/+/, '');
                    resolve(baseUrl);
                }
            } else {
                // Fallback برای محیط توسعه
                if (window.location.hostname === 'localhost' || window.location.hostname.includes('127.0.0.1')) {
                    resolve('http://localhost:8000/backend/api/');
                } else {
                    resolve('/mock/api/');
                }
            }
        });
    };

    // Resolve ChessReviewEngine base URL (dedicated analysis engine)
    window.getReviewEngineUrl = function() {
        try {
            var override = localStorage.getItem('chess_review_engine_url');
            if (override) { return override.replace(/\/+$/, ''); }
        } catch (e) { /* ignore */ }
        return (CONFIG.ENGINE_URL || 'http://localhost:5050').replace(/\/+$/, '');
    };

    // Get default review parameters for ChessReviewEngine
    window.getReviewDefaults = function() {
        return {
            depth: CONFIG.REVIEW_DEFAULT_DEPTH,
            timePerMove: CONFIG.REVIEW_DEFAULT_TIME_PER_MOVE_MS,
            pollInterval: CONFIG.REVIEW_POLL_INTERVAL_MS,
            maxWait: CONFIG.REVIEW_MAX_WAIT_MS
        };
    };

    // Get depth configuration by index
    window.getDepthConfig = function(index) {
        const depths = CONFIG.DEPTHS;
        if (typeof index === 'number' && index >= 0 && index < depths.length) {
            return depths[index];
        }
        // اگر index معتبر نبود، از مقدار پیش‌فرض استفاده کن
        return depths[CONFIG.DEFAULTS.depthIndex] || depths[2];
    };

    // Get depth configuration by ply count
    window.getDepthByPlies = function(plies) {
        const depths = CONFIG.DEPTHS;
        for (let i = 0; i < depths.length; i++) {
            if (depths[i].plies === plies) {
                return depths[i];
            }
        }
        // اگر پیدا نشد، نزدیک‌ترین مقدار را پیدا کن
        let closest = depths[0];
        for (let i = 1; i < depths.length; i++) {
            if (Math.abs(depths[i].plies - plies) < Math.abs(closest.plies - plies)) {
                closest = depths[i];
            }
        }
        return closest;
    };

    // Get theme configuration by name
    window.getBoardTheme = function(themeName) {
        return CONFIG.BOARD_THEMES[themeName] || CONFIG.BOARD_THEMES[CONFIG.DEFAULTS.boardTheme];
    };

    // Check if feature is enabled
    window.isFeatureEnabled = function(featureName) {
        return CONFIG.FEATURES[featureName] !== undefined ? CONFIG.FEATURES[featureName] : true;
    };

    // Save user preferences
    window.saveUserPreferences = function(preferences) {
        try {
            const currentPrefs = window.loadUserPreferences() || {};
            const merged = { ...currentPrefs, ...preferences };
            localStorage.setItem('chess_preferences', JSON.stringify(merged));
            return true;
        } catch (e) {
            console.error('Failed to save preferences:', e);
            return false;
        }
    };

    // Load user preferences
    window.loadUserPreferences = function() {
        try {
            const data = localStorage.getItem('chess_preferences');
            if (data) {
                return JSON.parse(data);
            }
        } catch (e) {
            console.error('Failed to load preferences:', e);
        }
        return null;
    };

    // Apply user preferences to config
    window.applyUserPreferences = function() {
        const prefs = window.loadUserPreferences();
        if (prefs) {
            if (prefs.theme) {
                CONFIG.DEFAULTS.theme = prefs.theme;
                document.body.setAttribute('data-theme', prefs.theme);
            }
            if (prefs.boardTheme) {
                CONFIG.DEFAULTS.boardTheme = prefs.boardTheme;
                document.body.setAttribute('data-board-theme', prefs.boardTheme);
            }
            if (prefs.language) {
                CONFIG.DEFAULTS.language = prefs.language;
            }
            if (typeof prefs.depthIndex === 'number') {
                CONFIG.DEFAULTS.depthIndex = prefs.depthIndex;
            }
            if (typeof prefs.soundEnabled === 'boolean') {
                CONFIG.DEFAULTS.soundEnabled = prefs.soundEnabled;
            }
            if (typeof prefs.autoPlay === 'boolean') {
                CONFIG.DEFAULTS.autoPlay = prefs.autoPlay;
            }
            if (typeof prefs.showBookMoves === 'boolean') {
                CONFIG.DEFAULTS.showBookMoves = prefs.showBookMoves;
            }
        }
    };

    // ==============================================
    // 4. Export
    // ==============================================
    
    // Set global configuration
    window.CONFIG = CONFIG;
    window.API_BASE = CONFIG.API_BASE;
    
    // Apply saved preferences on load
    try {
        window.applyUserPreferences();
    } catch (e) {
        // Silent fail
    }
    
    // Log configuration in development
    if (!isProduction) {
        console.log('📋 Chess App Configuration loaded:');
        console.log('  API_BASE:', CONFIG.API_BASE);
        console.log('  DEPTHS:', CONFIG.DEPTHS.length, 'levels');
        console.log('  THEMES:', Object.keys(CONFIG.BOARD_THEMES).length, 'themes');
        console.log('  DEFAULTS:', CONFIG.DEFAULTS);
        console.log('  FEATURES:', CONFIG.FEATURES);
    }

    // Dispatch event to signal config is ready
    document.dispatchEvent(new Event('config-ready'));

    // ==============================================
    // 5. Cleanup on page unload
    // ==============================================
    
    window.addEventListener('beforeunload', function() {
        // Save any pending preferences
        try {
            const prefs = {
                theme: document.body.getAttribute('data-theme') || CONFIG.DEFAULTS.theme,
                boardTheme: document.body.getAttribute('data-board-theme') || CONFIG.DEFAULTS.boardTheme,
                language: CONFIG.DEFAULTS.language,
                depthIndex: CONFIG.DEFAULTS.depthIndex,
                soundEnabled: CONFIG.DEFAULTS.soundEnabled,
                autoPlay: CONFIG.DEFAULTS.autoPlay,
                showBookMoves: CONFIG.DEFAULTS.showBookMoves
            };
            window.saveUserPreferences(prefs);
        } catch (e) {
            // Silent fail
        }
    });

})();
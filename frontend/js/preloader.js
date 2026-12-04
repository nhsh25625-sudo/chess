/**
 * preloader.js - Preloader Manager
 * نسخه نهایی - با انیمیشن زیبا و مدیریت کامل
 */

(function () {
    'use strict';

    // ==============================================
    // 1. STATE
    // ==============================================

    var state = {
        hidden: false,
        startTime: Date.now(),
        progress: 0,
        interval: null,
        maxWait: 5000,
        eventsFired: 0,
        totalEvents: 5 // chessground-loaded, board-ready, analysis-ready, app-ready, load
    };

    // ==============================================
    // 2. DOM REFS
    // ==============================================

    var preloader = document.getElementById('preloader');
    var progressBar = document.getElementById('loader-progress-bar');
    var progressText = document.querySelector('.loader-text');

    // ==============================================
    // 3. CORE FUNCTIONS
    // ==============================================

    function hidePreloader() {
        if (state.hidden) return;
        state.hidden = true;

        if (state.interval) {
            clearInterval(state.interval);
            state.interval = null;
        }

        if (preloader) {
            // انیمیشن خروج
            preloader.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
            preloader.style.opacity = '0';
            preloader.style.transform = 'scale(0.95)';
            
            setTimeout(function() {
                preloader.style.display = 'none';
                preloader.classList.add('hidden');
            }, 500);
        }

        console.log('✅ Preloader hidden after', (Date.now() - state.startTime), 'ms');
        document.dispatchEvent(new Event('preloader-hidden'));
    }

    function updateProgress(pct) {
        state.progress = Math.min(100, Math.max(0, pct));
        
        if (progressBar) {
            progressBar.style.width = state.progress + '%';
        }
        
        if (progressText) {
            var messages = [
                'بارگذاری موتور شطرنج...',
                'آماده‌سازی تخته...',
                'بارگذاری تحلیل‌گر...',
                'اتصال به موتور...',
                'آماده‌سازی کامل!'
            ];
            var idx = Math.min(Math.floor(state.progress / 20), messages.length - 1);
            progressText.textContent = messages[idx] || 'بارگذاری...';
        }
    }

    function incrementProgress(amount) {
        var newProgress = state.progress + (amount || 10 + Math.random() * 15);
        updateProgress(newProgress);
    }

    function eventFired() {
        state.eventsFired++;
        var progress = Math.min(90, 20 + (state.eventsFired / state.totalEvents) * 70);
        updateProgress(progress);
        
        if (state.eventsFired >= state.totalEvents) {
            setTimeout(hidePreloader, 300);
        }
    }

    // ==============================================
    // 4. PROGRESS SIMULATION
    // ==============================================

    function startProgressSimulation() {
        state.interval = setInterval(function() {
            if (state.hidden) {
                clearInterval(state.interval);
                return;
            }
            
            // افزایش تدریجی تا 90%
            if (state.progress < 90) {
                var increment = 2 + Math.random() * 6;
                updateProgress(state.progress + increment);
            }
        }, 400);
    }

    // ==============================================
    // 5. EVENT LISTENERS
    // ==============================================

    function setupListeners() {
        // بارگذاری صفحه
        if (document.readyState === 'complete') {
            eventFired();
        } else {
            window.addEventListener('load', function() {
                eventFired();
                // بعد از load، 500ms صبر و مخفی کردن
                setTimeout(function() {
                    if (!state.hidden) {
                        updateProgress(95);
                        setTimeout(hidePreloader, 300);
                    }
                }, 500);
            });
        }

        // رویدادهای ماژول‌ها
        var events = [
            'chessground-loaded',
            'board-ready',
            'analysis-ready',
            'app-ready'
        ];

        events.forEach(function(eventName) {
            document.addEventListener(eventName, function() {
                eventFired();
            });
        });

        // Fallback - در صورت عدم دریافت رویدادها
        setTimeout(function() {
            if (!state.hidden) {
                console.warn('⚠️ Force hiding preloader (timeout)');
                updateProgress(100);
                setTimeout(hidePreloader, 200);
            }
        }, state.maxWait);
    }

    // ==============================================
    // 6. PRELOADER CONTENT - انیمیشن زیبا
    // ==============================================

    function enhancePreloader() {
        if (!preloader) return;

        // اضافه کردن دایره‌های پس‌زمینه
        var bgCircles = document.createElement('div');
        bgCircles.style.cssText = `
            position: absolute;
            inset: 0;
            overflow: hidden;
            pointer-events: none;
            z-index: 0;
        `;
        
        for (var i = 0; i < 6; i++) {
            var circle = document.createElement('div');
            var size = 40 + Math.random() * 80;
            var x = Math.random() * 100;
            var y = Math.random() * 100;
            var delay = Math.random() * 2;
            var duration = 3 + Math.random() * 4;
            
            circle.style.cssText = `
                position: absolute;
                width: ${size}px;
                height: ${size}px;
                border-radius: 50%;
                background: radial-gradient(circle, rgba(79,140,255,0.08), transparent);
                left: ${x}%;
                top: ${y}%;
                transform: translate(-50%, -50%);
                animation: floatCircle ${duration}s ease-in-out ${delay}s infinite alternate;
                pointer-events: none;
            `;
            bgCircles.appendChild(circle);
        }
        
        // اضافه کردن کلیدهای انیمیشن
        var style = document.createElement('style');
        style.textContent = `
            @keyframes floatCircle {
                0% { transform: translate(-50%, -50%) scale(0.8); opacity: 0.3; }
                100% { transform: translate(-50%, -50%) scale(1.2); opacity: 0.8; }
            }
            .preloader .loader-pieces {
                display: flex;
                gap: 12px;
                position: relative;
                z-index: 1;
            }
            .preloader .loader-piece {
                font-size: 2rem;
                display: inline-block;
                animation: bouncePiece 0.8s ease-in-out infinite alternate;
                transition: all 0.3s ease;
                filter: drop-shadow(0 4px 8px rgba(79,140,255,0.2));
            }
            .preloader .loader-piece:nth-child(1) { animation-delay: 0s; }
            .preloader .loader-piece:nth-child(2) { animation-delay: 0.1s; }
            .preloader .loader-piece:nth-child(3) { animation-delay: 0.2s; }
            .preloader .loader-piece:nth-child(4) { animation-delay: 0.3s; }
            .preloader .loader-piece:nth-child(5) { animation-delay: 0.4s; }
            .preloader .loader-piece:nth-child(6) { animation-delay: 0.5s; }
            
            @keyframes bouncePiece {
                0% { transform: translateY(0) rotate(0deg) scale(1); }
                100% { transform: translateY(-20px) rotate(15deg) scale(1.1); }
            }
            
            .preloader .loader-text {
                font-family: 'Vazirmatn', sans-serif;
                color: var(--text-muted, #7b8698);
                font-size: 0.85rem;
                margin-top: 8px;
                position: relative;
                z-index: 1;
                transition: all 0.3s ease;
            }
            
            .preloader .loader-progress {
                width: 200px;
                height: 4px;
                background: var(--border, rgba(255,255,255,0.08));
                border-radius: 4px;
                overflow: hidden;
                position: relative;
                z-index: 1;
                margin-top: 4px;
                box-shadow: inset 0 1px 2px rgba(0,0,0,0.1);
            }
            
            .preloader .loader-progress-bar {
                height: 100%;
                width: 0%;
                background: linear-gradient(90deg, var(--primary, #4f8cff), var(--primary-light, #7aadff));
                border-radius: 4px;
                transition: width 0.4s cubic-bezier(0.22, 1, 0.36, 1);
                position: relative;
                box-shadow: 0 0 20px rgba(79,140,255,0.3);
            }
            
            .preloader .loader-progress-bar::after {
                content: '';
                position: absolute;
                right: 0;
                top: 0;
                height: 100%;
                width: 30px;
                background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2));
                animation: shimmer 1.5s ease-in-out infinite;
            }
            
            @keyframes shimmer {
                0% { transform: translateX(-30px); }
                100% { transform: translateX(30px); }
            }
            
            .preloader .loader-percent {
                font-family: 'Inter', sans-serif;
                font-size: 0.75rem;
                color: var(--text-muted, #7b8698);
                margin-top: 6px;
                position: relative;
                z-index: 1;
                font-weight: 600;
                letter-spacing: 0.5px;
            }
        `;
        
        document.head.appendChild(style);
        
        // تغییر ساختار preloader
        var container = preloader;
        container.style.cssText = `
            position: fixed;
            inset: 0;
            background: var(--bg-primary, #0a0e1a);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            z-index: 99999999;
            transition: opacity 0.5s ease, transform 0.5s ease;
            gap: 8px;
            padding: 20px;
        `;
        
        // پیدا کردن عناصر موجود و مرتب‌سازی
        var pieces = container.querySelectorAll('.loader-piece');
        var text = container.querySelector('.loader-text');
        var progress = container.querySelector('.loader-progress');
        var percent = container.querySelector('.loader-percent');
        
        // اگر درصد وجود ندارد، ایجاد کن
        if (!percent) {
            var pct = document.createElement('div');
            pct.className = 'loader-percent';
            pct.textContent = '0%';
            container.appendChild(pct);
        }
        
        // اضافه کردن دایره‌های پس‌زمینه
        container.insertBefore(bgCircles, container.firstChild);
        
        // بروزرسانی درصد
        var percentEl = container.querySelector('.loader-percent');
        if (percentEl) {
            var origUpdate = updateProgress;
            updateProgress = function(pct) {
                origUpdate(pct);
                if (percentEl) {
                    percentEl.textContent = Math.round(pct) + '%';
                }
            };
        }
    }

    // ==============================================
    // 7. EXPOSE
    // ==============================================

    window.preloader = {
        hide: hidePreloader,
        updateProgress: updateProgress,
        incrementProgress: incrementProgress,
        isHidden: function() { return state.hidden; },
        getProgress: function() { return state.progress; },
        eventFired: eventFired
    };

    // ==============================================
    // 8. BOOT
    // ==============================================

    function boot() {
        console.log('🎯 Preloader v2.0 initializing...');
        
        // بهبود ظاهر
        enhancePreloader();
        
        // شروع شبیه‌سازی پیشرفت
        startProgressSimulation();
        
        // تنظیم شنونده‌ها
        setupListeners();
        
        // بروزرسانی اولیه
        updateProgress(5);
        
        console.log('✅ Preloader ready - max wait:', state.maxWait, 'ms');
    }

    // ==============================================
    // 9. START
    // ==============================================

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        setTimeout(boot, 50);
    }

})();
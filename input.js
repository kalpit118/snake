(function () {
    'use strict';

    var G = window.Game;

    var MIN_TOUCH_DIST = 10;
    var canvas = document.getElementById('game-canvas');
    var gameOverOverlay = document.getElementById('game-over-overlay');
    var pauseOverlay = document.getElementById('pause-overlay');

    var touchX, touchY, touchActive;

    function doUnpause() {
        G.paused = false;
        G.pausedBySettings = false;
        G.totalPauseDuration += performance.now() - G.pauseStart;
        pauseOverlay.classList.add('hidden');
        var pbt = document.getElementById('pause-btn');
        pbt.textContent = '\u23f8';
        G.lastTickTime = performance.now();
        G.lastRenderTime = 0;
    }

    function handleKey(dir) {
        if (G.gameOver) {
            G.init();
            return;
        }
        if (G.paused) {
            doUnpause();
            if (dir.x === 0 && dir.y === 0) { return; }
        }
        if (!G.gameStarted) {
            if (G.countdown === 0) {
                G.startCountdown();
            }
            return;
        }
        if (dir.x !== -G.direction.x || dir.y !== -G.direction.y) {
            if (G.dirQueue.length < 3) {
                G.dirQueue.push(dir);
            }
        }
    }

    document.addEventListener('keydown', function (e) {
        var key = e.key;
        var map = {
            ArrowUp: { x: 0, y: -1 },
            ArrowDown: { x: 0, y: 1 },
            ArrowLeft: { x: -1, y: 0 },
            ArrowRight: { x: 1, y: 0 },
            w: { x: 0, y: -1 },
            s: { x: 0, y: 1 },
            a: { x: -1, y: 0 },
            d: { x: 1, y: 0 },
            W: { x: 0, y: -1 },
            S: { x: 0, y: 1 },
            A: { x: -1, y: 0 },
            D: { x: 1, y: 0 },
            ' ': { x: 0, y: 0 }
        };
        if (key === ' ') {
            e.preventDefault();
            if (G.gameOver) {
                G.init();
                return;
            }
            if (!G.gameStarted) {
                if (G.countdown === 0) {
                    G.startCountdown();
                }
                return;
            }
            if (G.paused) {
                doUnpause();
            } else {
                G.paused = true;
                G.pausedBySettings = false;
                G.pauseStart = performance.now();
                pauseOverlay.classList.remove('hidden');
                var pbt2 = document.getElementById('pause-btn');
                pbt2.textContent = '\u25b6';
            }
            return;
        }
        var dir = map[key];
        if (dir) {
            e.preventDefault();
            handleKey(dir);
        }
    });

document.addEventListener('touchstart', function (e) {
        var t = e.touches[0];
        var target = e.target;
        if (target === canvas || target.closest('.board')) {
            e.preventDefault();
        }
        touchX = t.clientX;
        touchY = t.clientY;
        touchActive = true;
    }, { passive: false });

    document.addEventListener('touchmove', function (e) {
        if (touchActive && (e.target === canvas || e.target.closest('.board'))) {
            e.preventDefault();
        }
    }, { passive: false });

    document.addEventListener('touchend', function (e) {
        if (!touchActive) { return; }
        touchActive = false;
        var t = e.changedTouches[0];
        var dx = t.clientX - touchX;
        var dy = t.clientY - touchY;
        if (Math.abs(dx) < MIN_TOUCH_DIST && Math.abs(dy) < MIN_TOUCH_DIST) {
            if (G.gameOver) {
                G.init();
                return;
            }
            if (!G.gameStarted) {
                if (G.countdown === 0) {
                    G.startCountdown();
                }
                return;
            }
            if (G.paused) {
                doUnpause();
            }
            return;
        }
        if (!G.gameStarted) {
            if (G.countdown === 0) {
                G.startCountdown();
            }
            return;
        }
        var dir = Math.abs(dx) > Math.abs(dy)
            ? { x: dx > 0 ? 1 : -1, y: 0 }
            : { x: 0, y: dy > 0 ? 1 : -1 };
        handleKey(dir);
    });

    pauseOverlay.addEventListener('click', function () {
        if (G.gameOver || !G.paused) { return; }
        doUnpause();
    });

    pauseOverlay.addEventListener('touchend', function (e) {
        e.stopPropagation();
        if (G.gameOver || !G.paused) { return; }
        doUnpause();
    });

    gameOverOverlay.addEventListener('click', function () {
        if (G.gameOver) { G.init(); }
    });

    gameOverOverlay.addEventListener('touchend', function (e) {
        e.stopPropagation();
        if (G.gameOver) { G.init(); }
    });

    G.handleKey = handleKey;
})();
(function () {
    'use strict';

    var STORAGE_KEY = 'snakeFpsMode';
    var G = window.Game;

    var settingsBtn = document.getElementById('settings-btn');
    var pauseBtn = document.getElementById('pause-btn');
    var settingsPanel = document.getElementById('settings-panel');
    var settingsClose = document.getElementById('settings-close');
    var settingsBackdrop = document.querySelector('.settings-backdrop');
    var fpsBtns = document.querySelectorAll('.fps-btn');
    var customInput = document.getElementById('custom-fps-input');
    var applyCustom = document.getElementById('apply-custom');
    var toggleShadows = document.getElementById('toggle-shadows');
    var togglePulse = document.getElementById('toggle-pulse');
    var toggleGrid = document.getElementById('toggle-grid');
    var toggleFps = document.getElementById('toggle-fps');
    var fpsEl = document.getElementById('fps-counter');
    var pauseOverlay = document.getElementById('pause-overlay');

    function setFpsMode(mode, customVal) {
        G.fpsMode = mode;
        G.unlimitedMode = mode === 'unlimited';
        if (G.unlimitedMode) {
            G.targetFPS = Infinity;
            G.fpsLabel = '\u221e';
        } else if (mode === 'custom') {
            G.targetFPS = Math.max(1, Math.min(500, customVal || 60));
            G.fpsLabel = String(G.targetFPS);
        } else {
            G.targetFPS = parseInt(mode);
            G.fpsLabel = mode;
        }
        localStorage.setItem(STORAGE_KEY, mode);
        fpsBtns.forEach(function (btn) {
            btn.classList.toggle('selected', btn.dataset.fps === mode);
        });
    }

    function saveVisuals() {
        localStorage.setItem('snakeShadows', G.shadowsOn ? '1' : '0');
        localStorage.setItem('snakePulse', G.pulseOn ? '1' : '0');
        localStorage.setItem('snakeGrid', G.gridOn ? '1' : '0');
        localStorage.setItem('snakeFpsVisible', G.fpsVisible ? '1' : '0');
    }

    function applyCustomFps() {
        var val = parseInt(customInput.value);
        if (val > 0 && val <= 500) {
            setFpsMode('custom', val);
            customInput.value = '';
        } else {
            customInput.focus();
            customInput.select();
        }
    }

    function closeSettings() {
        settingsPanel.classList.add('hidden');
        if (G.pausedBySettings) {
            G.paused = false;
            G.pausedBySettings = false;
            G.totalPauseDuration += performance.now() - G.pauseStart;
            pauseOverlay.classList.add('hidden');
            pauseBtn.textContent = '\u23f8';
            G.lastTickTime = performance.now();
            G.lastRenderTime = 0;
        }
    }

    function loadSettings() {
        setFpsMode(localStorage.getItem(STORAGE_KEY) || '60');
        var s = localStorage.getItem('snakeShadows');
        G.shadowsOn = s !== null ? s === '1' : true;
        var p = localStorage.getItem('snakePulse');
        G.pulseOn = p !== null ? p === '1' : true;
        var g = localStorage.getItem('snakeGrid');
        G.gridOn = g !== null ? g === '1' : true;
        var f = localStorage.getItem('snakeFpsVisible');
        G.fpsVisible = f !== null ? f === '1' : true;
        toggleShadows.checked = G.shadowsOn;
        togglePulse.checked = G.pulseOn;
        toggleGrid.checked = G.gridOn;
        toggleFps.checked = G.fpsVisible;
        fpsEl.style.display = G.fpsVisible ? '' : 'none';
    }

    settingsBtn.addEventListener('click', function () {
        if (G.Sound) { G.Sound.click(); }
        if (G.gameStarted && !G.gameOver && !G.paused) {
            G.paused = true;
            G.pausedBySettings = true;
            G.pauseStart = performance.now();
            pauseOverlay.classList.remove('hidden');
            pauseBtn.textContent = '\u25b6';
        }
        settingsPanel.classList.remove('hidden');
    });

    settingsClose.addEventListener('click', closeSettings);
    settingsBackdrop.addEventListener('click', closeSettings);

    fpsBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
            if (G.Sound) { G.Sound.click(); }
            var mode = btn.dataset.fps;
            setFpsMode(mode === 'unlimited' ? 'unlimited' : mode);
        });
    });

    customInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { applyCustomFps(); }
    });

    applyCustom.addEventListener('click', function () {
        if (G.Sound) { G.Sound.click(); }
        applyCustomFps();
    });

    toggleShadows.addEventListener('change', function () {
        G.shadowsOn = toggleShadows.checked;
        saveVisuals();
    });

    togglePulse.addEventListener('change', function () {
        G.pulseOn = togglePulse.checked;
        saveVisuals();
    });

    toggleGrid.addEventListener('change', function () {
        G.gridOn = toggleGrid.checked;
        saveVisuals();
    });

    toggleFps.addEventListener('change', function () {
        G.fpsVisible = toggleFps.checked;
        fpsEl.style.display = G.fpsVisible ? '' : 'none';
        saveVisuals();
    });

    pauseBtn.addEventListener('click', function () {
        if (G.Sound) { G.Sound.click(); }
        if (!G.gameStarted || G.gameOver) { return; }
        G.paused = !G.paused;
        G.pausedBySettings = false;
        if (G.paused) {
            G.pauseStart = performance.now();
            pauseOverlay.classList.remove('hidden');
            pauseBtn.textContent = '\u25b6';
        } else {
            G.totalPauseDuration += performance.now() - G.pauseStart;
            pauseOverlay.classList.add('hidden');
            G.lastTickTime = performance.now();
            G.lastRenderTime = 0;
            pauseBtn.textContent = '\u23f8';
        }
    });

    G.loadSettings = loadSettings;
})();
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const board = document.querySelector('.board');

const fpsEl = document.getElementById('fps-counter');
const settingsBtn = document.getElementById('settings-btn');
const pauseBtn = document.getElementById('pause-btn');
const settingsPanel = document.getElementById('settings-panel');
const settingsClose = document.getElementById('settings-close');
const settingsBackdrop = document.querySelector('.settings-backdrop');
const fpsBtns = document.querySelectorAll('.fps-btn');
const customInput = document.getElementById('custom-fps-input');
const applyCustom = document.getElementById('apply-custom');
const toggleShadows = document.getElementById('toggle-shadows');
const togglePulse = document.getElementById('toggle-pulse');
const toggleGrid = document.getElementById('toggle-grid');
const toggleFps = document.getElementById('toggle-fps');
const pauseOverlay = document.getElementById('pause-overlay');
const scoreEl = document.getElementById('score');
const highScoreEl = document.getElementById('high-score');
const timeEl = document.getElementById('time');
const gameOverOverlay = document.getElementById('game-over-overlay');
const finalScoreEl = document.getElementById('final-score');

const GAP = 1;
const TICK_RATE = 130;
const STORAGE_KEY = 'snakeFpsMode';
const MIN_TOUCH_DIST = 20;

let snake, prevSnake, food, direction, nextDirection, dirQueue;
let score, highScore, gameOver, gameStarted, lastTickTime, startTime;
let frameCount, fps, lastFpsUpdate;
let fpsMode, targetFPS, unlimitedMode, fpsLabel, lastRenderTime;
let paused, pausedBySettings;
let shadowsOn, pulseOn, gridOn, fpsVisible;
let CELL_SIZE, COLS, ROWS;
let resizeDebounce;
let pauseStart, totalPauseDuration;

function setupCanvas() {
    const rect = board.getBoundingClientRect();
    let maxCols = 28;
    let maxRows = 28;
    const cs = Math.min(
        Math.floor(rect.width / maxCols),
        Math.floor(rect.height / maxRows)
    );
    CELL_SIZE = cs;
    COLS = Math.floor(rect.width / CELL_SIZE);
    ROWS = Math.floor(rect.height / CELL_SIZE);
    if (COLS < 8) COLS = 8;
    if (ROWS < 8) ROWS = 8;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = COLS * CELL_SIZE * dpr;
    canvas.height = ROWS * CELL_SIZE * dpr;
    canvas.style.width = COLS * CELL_SIZE + 'px';
    canvas.style.height = ROWS * CELL_SIZE + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function getStoredMode() {
    return localStorage.getItem(STORAGE_KEY) || '60';
}

function setFpsMode(mode, customVal) {
    fpsMode = mode;
    unlimitedMode = mode === 'unlimited';
    if (unlimitedMode) {
        targetFPS = Infinity;
        fpsLabel = '\u221e';
    } else if (mode === 'custom') {
        targetFPS = Math.max(1, Math.min(500, customVal || 60));
        fpsLabel = String(targetFPS);
    } else {
        targetFPS = parseInt(mode);
        fpsLabel = mode;
    }
    localStorage.setItem(STORAGE_KEY, mode);
    fpsBtns.forEach(btn => {
        btn.classList.toggle('selected', btn.dataset.fps === mode);
    });
}

function loadSettings() {
    setFpsMode(getStoredMode());
    const s = localStorage.getItem('snakeShadows');
    shadowsOn = s !== null ? s === '1' : true;
    const p = localStorage.getItem('snakePulse');
    pulseOn = p !== null ? p === '1' : true;
    const g = localStorage.getItem('snakeGrid');
    gridOn = g !== null ? g === '1' : true;
    const f = localStorage.getItem('snakeFpsVisible');
    fpsVisible = f !== null ? f === '1' : true;
    toggleShadows.checked = shadowsOn;
    togglePulse.checked = pulseOn;
    toggleGrid.checked = gridOn;
    toggleFps.checked = fpsVisible;
    fpsEl.style.display = fpsVisible ? '' : 'none';
}

function saveVisuals() {
    localStorage.setItem('snakeShadows', shadowsOn ? '1' : '0');
    localStorage.setItem('snakePulse', pulseOn ? '1' : '0');
    localStorage.setItem('snakeGrid', gridOn ? '1' : '0');
    localStorage.setItem('snakeFpsVisible', fpsVisible ? '1' : '0');
}

function applyCustomFps() {
    const val = parseInt(customInput.value);
    if (val > 0 && val <= 500) {
        setFpsMode('custom', val);
        customInput.value = '';
    } else {
        customInput.focus();
        customInput.select();
    }
}

settingsBtn.addEventListener('click', () => {
    if (gameStarted && !gameOver && !paused) {
        paused = true;
        pausedBySettings = true;
        pauseStart = performance.now();
        pauseOverlay.classList.remove('hidden');
        pauseBtn.textContent = '\u25b6';
    }
    settingsPanel.classList.remove('hidden');
});

function closeSettings() {
    settingsPanel.classList.add('hidden');
    if (pausedBySettings) {
        paused = false;
        pausedBySettings = false;
        totalPauseDuration += performance.now() - pauseStart;
        pauseOverlay.classList.add('hidden');
        pauseBtn.textContent = '\u23f8';
        lastTickTime = performance.now();
        lastRenderTime = 0;
    }
}

settingsClose.addEventListener('click', closeSettings);
settingsBackdrop.addEventListener('click', closeSettings);

fpsBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const mode = btn.dataset.fps;
        setFpsMode(mode === 'unlimited' ? 'unlimited' : mode);
    });
});

customInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') applyCustomFps();
});

applyCustom.addEventListener('click', applyCustomFps);

toggleShadows.addEventListener('change', () => {
    shadowsOn = toggleShadows.checked;
    saveVisuals();
});

togglePulse.addEventListener('change', () => {
    pulseOn = togglePulse.checked;
    saveVisuals();
});

toggleGrid.addEventListener('change', () => {
    gridOn = toggleGrid.checked;
    saveVisuals();
});

toggleFps.addEventListener('change', () => {
    fpsVisible = toggleFps.checked;
    fpsEl.style.display = fpsVisible ? '' : 'none';
    saveVisuals();
});

pauseBtn.addEventListener('click', () => {
    if (!gameStarted || gameOver) return;
    paused = !paused;
    pausedBySettings = false;
    if (paused) {
        pauseStart = performance.now();
        pauseOverlay.classList.remove('hidden');
        pauseBtn.textContent = '\u25b6';
    } else {
        totalPauseDuration += performance.now() - pauseStart;
        pauseOverlay.classList.add('hidden');
        lastTickTime = performance.now();
        lastRenderTime = 0;
        pauseBtn.textContent = '\u23f8';
    }
});

function init() {
    setupCanvas();
    const midX = Math.floor(COLS / 2);
    const midY = Math.floor(ROWS / 2);
    snake = [
        { x: midX, y: midY },
        { x: midX - 1, y: midY },
        { x: midX - 2, y: midY },
    ];
    prevSnake = snake.map(s => ({ ...s }));
    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    dirQueue = [];
    score = 0;
    gameOver = false;
    gameStarted = false;
    paused = false;
    pausedBySettings = false;
    pauseStart = 0;
    totalPauseDuration = 0;
    lastTickTime = 0;
    startTime = 0;
    frameCount = 0;
    fps = 0;
    lastFpsUpdate = 0;
    lastRenderTime = 0;
    highScore = parseInt(localStorage.getItem('snakeHighScore')) || 0;
    highScoreEl.textContent = highScore;
    scoreEl.textContent = '0';
    timeEl.textContent = '00:00';
    pauseOverlay.classList.add('hidden');
    pauseBtn.textContent = '\u23f8';
    pauseBtn.classList.add('hidden');
    gameOverOverlay.classList.remove('visible');
    loadSettings();
    generateFood();
}

function generateFood() {
    const occupied = new Set(snake.map(s => `${s.x},${s.y}`));
    let pos;
    do {
        pos = {
            x: Math.floor(Math.random() * COLS),
            y: Math.floor(Math.random() * ROWS),
        };
    } while (occupied.has(`${pos.x},${pos.y}`));
    food = pos;
}

function update() {
    if (dirQueue.length > 0) {
        nextDirection = dirQueue.shift();
    }
    if (nextDirection.x === -direction.x && nextDirection.y === -direction.y) {
        nextDirection = { ...direction };
    }
    direction = { ...nextDirection };

    prevSnake = snake.map(s => ({ ...s }));

    const head = snake[0];
    const newHead = {
        x: head.x + direction.x,
        y: head.y + direction.y,
    };

    if (newHead.x < 0 || newHead.x >= COLS || newHead.y < 0 || newHead.y >= ROWS) {
        gameOver = true;
        return;
    }

    const eating = newHead.x === food.x && newHead.y === food.y;

    snake.unshift(newHead);
    if (!eating) {
        snake.pop();
    } else {
        score++;
        scoreEl.textContent = score;
        if (score > highScore) {
            highScore = score;
            highScoreEl.textContent = score;
            localStorage.setItem('snakeHighScore', highScore);
        }
        generateFood();
    }

    for (let i = 1; i < snake.length; i++) {
        if (snake[i].x === newHead.x && snake[i].y === newHead.y) {
            gameOver = true;
            return;
        }
    }
}

function lerp(a, b, t) {
    return a + (b - a) * t;
}

function render(interpolation) {
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, COLS * CELL_SIZE, ROWS * CELL_SIZE);

    if (gridOn) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
        ctx.lineWidth = 0.5;
        for (let x = 1; x < COLS; x++) {
            ctx.beginPath();
            ctx.moveTo(x * CELL_SIZE, 0);
            ctx.lineTo(x * CELL_SIZE, ROWS * CELL_SIZE);
            ctx.stroke();
        }
        for (let y = 1; y < ROWS; y++) {
            ctx.beginPath();
            ctx.moveTo(0, y * CELL_SIZE);
            ctx.lineTo(COLS * CELL_SIZE, y * CELL_SIZE);
            ctx.stroke();
        }
    }

    if (pulseOn) {
        const pulse = 1 + 0.12 * Math.sin(performance.now() / 280);
        const foodR = CELL_SIZE * 0.38 * pulse;
        const foodCX = food.x * CELL_SIZE + CELL_SIZE / 2;
        const foodCY = food.y * CELL_SIZE + CELL_SIZE / 2;
        if (shadowsOn) {
            ctx.shadowColor = 'rgba(239, 68, 68, 0.35)';
            ctx.shadowBlur = 14;
        }
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(foodCX, foodCY, foodR, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    } else {
        const foodCX = food.x * CELL_SIZE + CELL_SIZE / 2;
        const foodCY = food.y * CELL_SIZE + CELL_SIZE / 2;
        if (shadowsOn) {
            ctx.shadowColor = 'rgba(239, 68, 68, 0.25)';
            ctx.shadowBlur = 8;
        }
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(foodCX, foodCY, CELL_SIZE * 0.38, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    }

    for (let i = snake.length - 1; i >= 0; i--) {
        let seg;
        if (i < prevSnake.length) {
            seg = {
                x: lerp(prevSnake[i].x, snake[i].x, interpolation),
                y: lerp(prevSnake[i].y, snake[i].y, interpolation),
            };
        } else {
            seg = { x: snake[i].x, y: snake[i].y };
        }

        const px = seg.x * CELL_SIZE + GAP;
        const py = seg.y * CELL_SIZE + GAP;
        const size = CELL_SIZE - GAP * 2;

        if (i === 0 && shadowsOn) {
            ctx.shadowColor = 'rgba(34, 197, 94, 0.35)';
            ctx.shadowBlur = 10;
        } else {
            ctx.shadowBlur = 0;
        }

        const t = snake.length > 1 ? i / (snake.length - 1) : 0;
        const r = Math.round(34 + (22 - 34) * t);
        const g = Math.round(197 + (163 - 197) * t);
        const b = Math.round(94 + (84 - 94) * t);
        ctx.fillStyle = `rgb(${r},${g},${b})`;

        const radius = i === 0 ? 6 : (i === snake.length - 1 ? 6 : 4);
        ctx.beginPath();
        ctx.roundRect(px, py, size, size, radius);
        ctx.fill();
    }

    ctx.shadowBlur = 0;

    if (snake.length > 0) {
        const head = snake[0];
        const hx = lerp(prevSnake[0] ? prevSnake[0].x : head.x, head.x, interpolation) * CELL_SIZE + CELL_SIZE / 2;
        const hy = lerp(prevSnake[0] ? prevSnake[0].y : head.y, head.y, interpolation) * CELL_SIZE + CELL_SIZE / 2;
        const eyeSize = Math.max(2.5, CELL_SIZE * 0.12);
        const eyeOff = CELL_SIZE * 0.22;
        ctx.fillStyle = '#fff';
        if (direction.x === 1) {
            ctx.beginPath();
            ctx.arc(hx + eyeOff, hy - eyeOff, eyeSize, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(hx + eyeOff, hy + eyeOff, eyeSize, 0, Math.PI * 2);
            ctx.fill();
        } else if (direction.x === -1) {
            ctx.beginPath();
            ctx.arc(hx - eyeOff, hy - eyeOff, eyeSize, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(hx - eyeOff, hy + eyeOff, eyeSize, 0, Math.PI * 2);
            ctx.fill();
        } else if (direction.y === -1) {
            ctx.beginPath();
            ctx.arc(hx - eyeOff, hy - eyeOff, eyeSize, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(hx + eyeOff, hy - eyeOff, eyeSize, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.beginPath();
            ctx.arc(hx - eyeOff, hy + eyeOff, eyeSize, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(hx + eyeOff, hy + eyeOff, eyeSize, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

function loop(timestamp) {
    if (gameStarted && !gameOver && !paused) {
        if (lastTickTime === 0) lastTickTime = timestamp;
        let tickTime = lastTickTime;
        while (timestamp - tickTime >= TICK_RATE) {
            update();
            tickTime += TICK_RATE;
            if (gameOver) {
                pauseBtn.classList.add('hidden');
                gameOverOverlay.classList.add('visible');
                finalScoreEl.textContent = score;
                break;
            }
        }
        lastTickTime = tickTime;

        if (startTime === 0) startTime = timestamp;
        const elapsed = Math.floor((timestamp - startTime - totalPauseDuration) / 1000);
        const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
        const secs = String(elapsed % 60).padStart(2, '0');
        timeEl.textContent = mins + ':' + secs;
    }

    const interp = (!gameStarted || gameOver || !lastTickTime)
        ? 1
        : Math.min(1, (timestamp - lastTickTime) / TICK_RATE);

    if (lastRenderTime === 0) lastRenderTime = timestamp;

    const interval = 1000 / targetFPS;
    const shouldRender = unlimitedMode || lastRenderTime === timestamp || (timestamp - lastRenderTime >= interval - 0.5);
    if (shouldRender) {
        lastRenderTime = timestamp;

        frameCount++;
        if (timestamp - lastFpsUpdate >= 1000) {
            fps = frameCount;
            frameCount = 0;
            lastFpsUpdate = timestamp;
            fpsEl.textContent = 'FPS: ' + fps;
            fpsEl.style.color = fps >= 55 ? '#22c55e' : fps >= 30 ? '#fbbf24' : '#ef4444';
        }

        render(interp);
    }

    requestAnimationFrame(loop);
}

function handleKey(dir) {
    if (gameOver) {
        init();
        return;
    }
    if (paused) {
        paused = false;
        pausedBySettings = false;
        totalPauseDuration += performance.now() - pauseStart;
        pauseOverlay.classList.add('hidden');
        pauseBtn.textContent = '\u23f8';
        lastTickTime = performance.now();
        lastRenderTime = 0;
        if (!gameStarted) {
            gameStarted = true;
            startTime = performance.now();
            lastTickTime = performance.now();
        }
        if (dir.x === 0 && dir.y === 0) return;
    }
    if (!gameStarted) {
        gameStarted = true;
        pauseBtn.classList.remove('hidden');
        startTime = performance.now();
        lastTickTime = performance.now();
    }
    if (dir.x !== -direction.x || dir.y !== -direction.y) {
        if (dirQueue.length < 2) {
            dirQueue.push(dir);
        }
    }
}

document.addEventListener('keydown', e => {
    const key = e.key;
    const map = {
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
        ' ': { x: 0, y: 0 },
    };
    if (key === ' ') {
        e.preventDefault();
        if (gameOver) { init(); return; }
        if (!gameStarted) return;
        if (paused) {
            paused = false;
            pausedBySettings = false;
            totalPauseDuration += performance.now() - pauseStart;
            pauseOverlay.classList.add('hidden');
            pauseBtn.textContent = '\u23f8';
            lastTickTime = performance.now();
            lastRenderTime = 0;
        } else {
            paused = true;
            pausedBySettings = false;
            pauseStart = performance.now();
            pauseOverlay.classList.remove('hidden');
            pauseBtn.textContent = '\u25b6';
        }
        return;
    }
    const dir = map[key];
    if (dir) {
        e.preventDefault();
        handleKey(dir);
    }
});

let touchX, touchY, touchActive;

canvas.addEventListener('touchstart', e => {
    e.preventDefault();
    const t = e.touches[0];
    touchX = t.clientX;
    touchY = t.clientY;
    touchActive = true;
}, { passive: false });

canvas.addEventListener('touchmove', e => {
    e.preventDefault();
}, { passive: false });

canvas.addEventListener('touchend', e => {
    if (!touchActive) return;
    touchActive = false;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchX;
    const dy = t.clientY - touchY;
    if (Math.abs(dx) < MIN_TOUCH_DIST && Math.abs(dy) < MIN_TOUCH_DIST) {
        if (gameOver) { init(); return; }
        if (paused) {
            paused = false;
            pausedBySettings = false;
            totalPauseDuration += performance.now() - pauseStart;
            pauseOverlay.classList.add('hidden');
            pauseBtn.textContent = '\u23f8';
            lastTickTime = performance.now();
            lastRenderTime = 0;
        }
        return;
    }
    const dir = Math.abs(dx) > Math.abs(dy)
        ? { x: dx > 0 ? 1 : -1, y: 0 }
        : { x: 0, y: dy > 0 ? 1 : -1 };
    handleKey(dir);
});

gameOverOverlay.addEventListener('click', () => {
    if (gameOver) init();
});

gameOverOverlay.addEventListener('touchend', e => {
    e.stopPropagation();
    if (gameOver) init();
});

function handleResize() {
    clearTimeout(resizeDebounce);
    resizeDebounce = setTimeout(() => {
        const newRect = board.getBoundingClientRect();
        const oldW = COLS * CELL_SIZE;
        const oldH = ROWS * CELL_SIZE;
        if (Math.abs(newRect.width - oldW) > 30 || Math.abs(newRect.height - oldH) > 30) {
            init();
        }
    }, 300);
}

window.addEventListener('resize', handleResize);
window.addEventListener('orientationchange', () => {
    setTimeout(handleResize, 400);
});

init();
requestAnimationFrame(loop);
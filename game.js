(function () {
    'use strict';

    var G = window.Game;

    var BASE_TICK_RATE = 130;
    var MIN_TICK_RATE = 50;
    var SPEED_FACTOR = 0.03;

    var BONUS_INTERVAL = 10000;
    var BONUS_DURATION = 6000;
    var BONUS_POINTS = 3;

    var COUNTDOWN_STEP = 700;

    var scoreEl = document.getElementById('score');
    var highScoreEl = document.getElementById('high-score');
    var timeEl = document.getElementById('time');
    var finalScoreEl = document.getElementById('final-score');
    var fpsEl = document.getElementById('fps-counter');
    var gameOverOverlay = document.getElementById('game-over-overlay');
    var pauseBtn = document.getElementById('pause-btn');
    var pauseOverlay = document.getElementById('pause-overlay');
    var countdownOverlay = document.getElementById('countdown-overlay');
    var countdownText = countdownOverlay.querySelector('.countdown-text');

    function getTickRate() {
        return Math.max(MIN_TICK_RATE, Math.floor(BASE_TICK_RATE / (1 + G.score * SPEED_FACTOR)));
    }

    function spawnParticles(x, y, color) {
        var count = 10;
        for (var i = 0; i < count; i++) {
            var angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
            var speed = 0.25 + Math.random() * 0.6;
            G.particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 6 + Math.floor(Math.random() * 5),
                color: color
            });
        }
    }

    function updateParticles() {
        for (var i = G.particles.length - 1; i >= 0; i--) {
            var p = G.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.92;
            p.vy *= 0.92;
            p.life--;
            if (p.life <= 0) {
                G.particles.splice(i, 1);
            }
        }
    }

    function trySpawnBonusFood() {
        if (G.bonusFood) { return; }
        var occupied = {};
        if (G.food) {
            occupied[G.food.x + ',' + G.food.y] = true;
        }
        for (var i = 0; i < G.snake.length; i++) {
            occupied[G.snake[i].x + ',' + G.snake[i].y] = true;
        }
        var pos;
        var attempts = 0;
        var marginX = G.COLS > 3 ? 1 : 0;
        var marginY = G.ROWS > 3 ? 1 : 0;
        do {
            pos = {
                x: marginX + Math.floor(Math.random() * (G.COLS - marginX * 2)),
                y: marginY + Math.floor(Math.random() * (G.ROWS - marginY * 2))
            };
            attempts++;
        } while (occupied[pos.x + ',' + pos.y] && attempts < 100);
        if (attempts >= 100) { return; }
        G.bonusFood = pos;
        G.bonusFoodSpawnedAt = performance.now();
    }

    function generateFood() {
        var occupied = {};
        for (var i = 0; i < G.snake.length; i++) {
            occupied[G.snake[i].x + ',' + G.snake[i].y] = true;
        }
        if (G.bonusFood) {
            occupied[G.bonusFood.x + ',' + G.bonusFood.y] = true;
        }
        var pos;
        var marginX = G.COLS > 3 ? 1 : 0;
        var marginY = G.ROWS > 3 ? 1 : 0;
        do {
            pos = {
                x: marginX + Math.floor(Math.random() * (G.COLS - marginX * 2)),
                y: marginY + Math.floor(Math.random() * (G.ROWS - marginY * 2))
            };
        } while (occupied[pos.x + ',' + pos.y]);
        G.food = pos;
    }

    function startCountdown() {
        if (G.countdown !== 0) { return; }
        G.countdown = 3;
        G.countdownStep = performance.now();
        countdownOverlay.classList.remove('hidden');
        countdownText.textContent = '3';
        countdownText.style.animation = 'none';
        countdownText.offsetHeight;
        countdownText.style.animation = '';
        if (G.Sound) { G.Sound.countdown(); }
    }

    function update() {
        if (G.dirQueue.length > 0) {
            G.nextDirection = G.dirQueue.shift();
        }
        if (G.nextDirection.x === -G.direction.x && G.nextDirection.y === -G.direction.y) {
            G.nextDirection = { x: G.direction.x, y: G.direction.y };
        }
        G.direction = { x: G.nextDirection.x, y: G.nextDirection.y };

        G.prevSnake = [];
        for (var pi = 0; pi < G.snake.length; pi++) {
            G.prevSnake.push({ x: G.snake[pi].x, y: G.snake[pi].y });
        }

        var head = G.snake[0];
        var newHead = {
            x: head.x + G.direction.x,
            y: head.y + G.direction.y
        };

        if (newHead.x < 0 || newHead.x >= G.COLS || newHead.y < 0 || newHead.y >= G.ROWS) {
            G.gameOver = true;
            return;
        }

        var eating = newHead.x === G.food.x && newHead.y === G.food.y;
        var eatingBonus = G.bonusFood && newHead.x === G.bonusFood.x && newHead.y === G.bonusFood.y;

        G.snake.unshift(newHead);
        if (!eating && !eatingBonus) {
            G.snake.pop();
        } else {
            if (eating) {
                if (G.Sound) { G.Sound.eat(); }
                spawnParticles(G.food.x, G.food.y, '#ef4444');
                G.score++;
                scoreEl.textContent = G.score;
                if (G.score > G.highScore) {
                    G.highScore = G.score;
                    highScoreEl.textContent = G.score;
                    localStorage.setItem('snakeHighScore', G.highScore);
                }
                generateFood();
            }
            if (eatingBonus) {
                if (G.Sound) { G.Sound.bonus(); }
                spawnParticles(G.bonusFood.x, G.bonusFood.y, '#fbbf24');
                G.score += BONUS_POINTS;
                scoreEl.textContent = G.score;
                if (G.score > G.highScore) {
                    G.highScore = G.score;
                    highScoreEl.textContent = G.score;
                    localStorage.setItem('snakeHighScore', G.highScore);
                }
                G.bonusFood = null;
            }
        }

        updateParticles();

        for (var i = 1; i < G.snake.length; i++) {
            if (G.snake[i].x === newHead.x && G.snake[i].y === newHead.y) {
                G.gameOver = true;
                return;
            }
        }
    }

    function loop(timestamp) {
        if (G.countdown > 0 && timestamp - G.countdownStep >= COUNTDOWN_STEP) {
            G.countdown--;
            G.countdownStep = timestamp;
            if (G.countdown > 0) {
                countdownText.textContent = String(G.countdown);
                countdownText.style.animation = 'none';
                countdownText.offsetHeight;
                countdownText.style.animation = '';
                if (G.Sound) { G.Sound.countdown(); }
            } else {
                countdownText.textContent = 'GO!';
                countdownText.style.animation = 'none';
                countdownText.offsetHeight;
                countdownText.style.animation = '';
                if (G.Sound) { G.Sound.go(); }
                G.countdown = -1;
                G.countdownStep = timestamp;
            }
        }

        if (G.countdown === -1 && timestamp - G.countdownStep >= 350) {
            countdownOverlay.classList.add('hidden');
            G.countdown = 0;
            G.gameStarted = true;
            G.startTime = timestamp;
            G.lastTickTime = timestamp;
            var pb = document.getElementById('pause-btn');
            pb.classList.remove('hidden');
        }

        if (G.gameStarted && !G.gameOver && !G.paused && G.countdown === 0) {
            if (G.lastTickTime === 0) { G.lastTickTime = timestamp; }
            var tickTime = G.lastTickTime;
            var tickRate = getTickRate();
            while (timestamp - tickTime >= tickRate) {
                update();
                tickTime += tickRate;
                if (G.gameOver) {
                    if (G.Sound) { G.Sound.gameOver(); }
                    pauseBtn.classList.add('hidden');
                    gameOverOverlay.classList.add('visible');
                    finalScoreEl.textContent = G.score;
                    var board = document.querySelector('.board');
                    board.classList.add('shake');
                    setTimeout(function () { board.classList.remove('shake'); }, 400);
                    break;
                }
                tickRate = getTickRate();
            }
            G.lastTickTime = tickTime;

            if (!G.bonusFood && timestamp - G.bonusFoodLastAttempt >= BONUS_INTERVAL) {
                G.bonusFoodLastAttempt = timestamp;
                trySpawnBonusFood();
            }
            if (G.bonusFood && timestamp - G.bonusFoodSpawnedAt >= BONUS_DURATION) {
                G.bonusFood = null;
            }

            if (G.startTime === 0) { G.startTime = timestamp; }
            var elapsed = Math.floor((timestamp - G.startTime - G.totalPauseDuration) / 1000);
            var mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
            var secs = String(elapsed % 60).padStart(2, '0');
            timeEl.textContent = mins + ':' + secs;
        }

        var interp;
        var currentTickRate = getTickRate();
        if (!G.gameStarted || G.gameOver || !G.lastTickTime) {
            interp = 1;
        } else {
            interp = Math.min(1, (timestamp - G.lastTickTime) / currentTickRate);
        }

        if (G.lastRenderTime === 0) { G.lastRenderTime = timestamp; }

        var interval = 1000 / G.targetFPS;
        var shouldRender = G.unlimitedMode || G.lastRenderTime === timestamp || (timestamp - G.lastRenderTime >= interval - 0.5);
        if (shouldRender) {
            G.lastRenderTime = timestamp;

            G.frameCount++;
            if (timestamp - G.lastFpsUpdate >= 1000) {
                G.fps = G.frameCount;
                G.frameCount = 0;
                G.lastFpsUpdate = timestamp;
                fpsEl.textContent = 'FPS: ' + G.fps;
                fpsEl.style.color = G.fps >= 55 ? '#22c55e' : (G.fps >= 30 ? '#fbbf24' : '#ef4444');
            }

            G.render(interp);
        }

        requestAnimationFrame(loop);
    }

    function init() {
        G.setupCanvas();

        var midX = Math.floor(G.COLS / 2);
        var midY = Math.floor(G.ROWS / 2);
        G.snake = [
            { x: midX, y: midY },
            { x: midX - 1, y: midY },
            { x: midX - 2, y: midY }
        ];
        G.prevSnake = [
            { x: midX, y: midY },
            { x: midX - 1, y: midY },
            { x: midX - 2, y: midY }
        ];
        G.direction = { x: 1, y: 0 };
        G.nextDirection = { x: 1, y: 0 };
        G.dirQueue = [];
        G.score = 0;
        G.gameOver = false;
        G.gameStarted = false;
        G.paused = false;
        G.pausedBySettings = false;
        G.pauseStart = 0;
        G.totalPauseDuration = 0;
        G.lastTickTime = 0;
        G.startTime = 0;
        G.frameCount = 0;
        G.fps = 0;
        G.lastFpsUpdate = 0;
        G.lastRenderTime = 0;
        G.highScore = parseInt(localStorage.getItem('snakeHighScore')) || 0;
        G.particles = [];
        G.bonusFood = null;
        G.bonusFoodSpawnedAt = 0;
        G.bonusFoodLastAttempt = performance.now();
        G.countdown = 0;
        G.countdownStep = 0;
        countdownOverlay.classList.add('hidden');
        var board = document.querySelector('.board');
        board.classList.remove('shake');
        highScoreEl.textContent = G.highScore;
        scoreEl.textContent = '0';
        timeEl.textContent = '00:00';
        pauseOverlay.classList.add('hidden');
        pauseBtn.textContent = '\u23f8';
        pauseBtn.classList.add('hidden');
        gameOverOverlay.classList.remove('visible');
        G.loadSettings();
        generateFood();
    }

    function handleResize() {
        clearTimeout(G.resizeDebounce);
        G.resizeDebounce = setTimeout(function () {
            var board = document.querySelector('.board');
            var newRect = board.getBoundingClientRect();
            var oldW = G.COLS * G.CELL_SIZE;
            var oldH = G.ROWS * G.CELL_SIZE;
            if (Math.abs(newRect.width - oldW) > 30 || Math.abs(newRect.height - oldH) > 30) {
                init();
            }
        }, 300);
    }

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', function () {
        setTimeout(handleResize, 400);
    });

    G.init = init;
    G.generateFood = generateFood;
    G.update = update;
    G.getTickRate = getTickRate;
    G.startCountdown = startCountdown;

    init();
    requestAnimationFrame(loop);
})();
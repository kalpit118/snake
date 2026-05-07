(function () {
    'use strict';

    var G = window.Game;

    var canvas = document.getElementById('game-canvas');
    var ctx = canvas.getContext('2d');
    var board = document.querySelector('.board');

    var GAP = 1;

    function lerp(a, b, t) {
        return a + (b - a) * t;
    }

    function setupCanvas() {
        var rect = board.getBoundingClientRect();
        var maxCols = 28;
        var maxRows = 28;
        var cs = Math.min(
            Math.floor(rect.width / maxCols),
            Math.floor(rect.height / maxRows)
        );
        G.CELL_SIZE = cs;
        G.COLS = Math.floor(rect.width / G.CELL_SIZE);
        G.ROWS = Math.floor(rect.height / G.CELL_SIZE);
        if (G.COLS < 8) { G.COLS = 8; }
        if (G.ROWS < 8) { G.ROWS = 8; }

        var dpr = window.devicePixelRatio || 1;
        canvas.width = G.COLS * G.CELL_SIZE * dpr;
        canvas.height = G.ROWS * G.CELL_SIZE * dpr;
        canvas.style.width = G.COLS * G.CELL_SIZE + 'px';
        canvas.style.height = G.ROWS * G.CELL_SIZE + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function render(interpolation) {
        var CELL_SIZE = G.CELL_SIZE;
        var COLS = G.COLS;
        var ROWS = G.ROWS;
        var food = G.food;
        var snake = G.snake;
        var prevSnake = G.prevSnake;
        var direction = G.direction;

        ctx.fillStyle = '#0a0a1a';
        ctx.fillRect(0, 0, COLS * CELL_SIZE, ROWS * CELL_SIZE);

        ctx.strokeStyle = 'rgba(239, 68, 68, 0.15)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(1, 1, COLS * CELL_SIZE - 2, ROWS * CELL_SIZE - 2);

        if (G.gridOn) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
            ctx.lineWidth = 0.5;
            for (var x = 1; x < COLS; x++) {
                ctx.beginPath();
                ctx.moveTo(x * CELL_SIZE, 0);
                ctx.lineTo(x * CELL_SIZE, ROWS * CELL_SIZE);
                ctx.stroke();
            }
            for (var y = 1; y < ROWS; y++) {
                ctx.beginPath();
                ctx.moveTo(0, y * CELL_SIZE);
                ctx.lineTo(COLS * CELL_SIZE, y * CELL_SIZE);
                ctx.stroke();
            }
        }

        if (G.bonusFood) {
            var bfx = G.bonusFood.x * CELL_SIZE + CELL_SIZE / 2;
            var bfy = G.bonusFood.y * CELL_SIZE + CELL_SIZE / 2;
            var bpulse = 1 + 0.15 * Math.sin(performance.now() / 200);
            var br = CELL_SIZE * 0.35 * bpulse;
            if (G.shadowsOn) {
                ctx.shadowColor = 'rgba(251, 191, 36, 0.5)';
                ctx.shadowBlur = 16;
            }
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath();
            ctx.moveTo(bfx, bfy - br);
            ctx.lineTo(bfx + br, bfy);
            ctx.lineTo(bfx, bfy + br);
            ctx.lineTo(bfx - br, bfy);
            ctx.closePath();
            ctx.fill();
            ctx.shadowBlur = 0;
        }

        var foodCX = food.x * CELL_SIZE + CELL_SIZE / 2;
        var foodCY = food.y * CELL_SIZE + CELL_SIZE / 2;

        if (G.pulseOn) {
            var pulse = 1 + 0.12 * Math.sin(performance.now() / 280);
            var foodR = CELL_SIZE * 0.38 * pulse;
            if (G.shadowsOn) {
                ctx.shadowColor = 'rgba(239, 68, 68, 0.35)';
                ctx.shadowBlur = 14;
            }
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(foodCX, foodCY, foodR, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        } else {
            if (G.shadowsOn) {
                ctx.shadowColor = 'rgba(239, 68, 68, 0.25)';
                ctx.shadowBlur = 8;
            }
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(foodCX, foodCY, CELL_SIZE * 0.38, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        }

        for (var i = snake.length - 1; i >= 0; i--) {
            var seg;
            if (i < prevSnake.length) {
                seg = {
                    x: lerp(prevSnake[i].x, snake[i].x, interpolation),
                    y: lerp(prevSnake[i].y, snake[i].y, interpolation)
                };
            } else {
                seg = { x: snake[i].x, y: snake[i].y };
            }

            var px = seg.x * CELL_SIZE + GAP;
            var py = seg.y * CELL_SIZE + GAP;
            var size = CELL_SIZE - GAP * 2;

            if (i === 0 && G.shadowsOn) {
                ctx.shadowColor = 'rgba(34, 197, 94, 0.35)';
                ctx.shadowBlur = 10;
            } else {
                ctx.shadowBlur = 0;
            }

            var t = snake.length > 1 ? i / (snake.length - 1) : 0;
            var r = Math.round(34 + (22 - 34) * t);
            var g = Math.round(197 + (163 - 197) * t);
            var b = Math.round(94 + (84 - 94) * t);
            ctx.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')';

            var radius = i === 0 ? 6 : (i === snake.length - 1 ? 6 : 4);
            ctx.beginPath();
            ctx.roundRect(px, py, size, size, radius);
            ctx.fill();
        }

        ctx.shadowBlur = 0;

        if (G.particles && G.particles.length > 0) {
            for (var pi = 0; pi < G.particles.length; pi++) {
                var p = G.particles[pi];
                var ppx = p.x * CELL_SIZE + CELL_SIZE / 2;
                var ppy = p.y * CELL_SIZE + CELL_SIZE / 2;
                var alpha = Math.max(0, p.life / 10);
                var psize = CELL_SIZE * 0.1 * alpha;
                ctx.globalAlpha = alpha;
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(ppx, ppy, psize, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
        }

        if (snake.length > 0) {
            var head = snake[0];
            var prev0 = prevSnake[0] ? prevSnake[0] : head;
            var hx = lerp(prev0.x, head.x, interpolation) * CELL_SIZE + CELL_SIZE / 2;
            var hy = lerp(prev0.y, head.y, interpolation) * CELL_SIZE + CELL_SIZE / 2;
            var eyeSize = Math.max(2.5, CELL_SIZE * 0.12);
            var eyeOff = CELL_SIZE * 0.22;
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

    G.canvas = canvas;
    G.setupCanvas = setupCanvas;
    G.render = render;
    G.lerp = lerp;
})();
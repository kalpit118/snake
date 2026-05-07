(function () {
    'use strict';

    var ctx = null;

    function getCtx() {
        if (!ctx) {
            ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
        return ctx;
    }

    function playBeep(freq, endFreq, duration, type, vol) {
        var c = getCtx();
        var osc = c.createOscillator();
        var gain = c.createGain();
        osc.connect(gain);
        gain.connect(c.destination);
        osc.type = type;
        var now = c.currentTime;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq) {
            osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
        }
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        osc.start(now);
        osc.stop(now + duration);
    }

    window.Game = window.Game || {};

    window.Game.Sound = {
        countdown: function () {
            playBeep(440, null, 0.15, 'sine', 0.08);
        },
        go: function () {
            playBeep(880, 1200, 0.2, 'sine', 0.12);
        },
        eat: function () {
            playBeep(600, 900, 0.08, 'square', 0.10);
        },
        bonus: function () {
            playBeep(800, 1200, 0.12, 'sine', 0.10);
        },
        gameOver: function () {
            playBeep(300, 50, 0.6, 'sawtooth', 0.12);
        },
        click: function () {
            playBeep(1000, null, 0.03, 'sine', 0.04);
        }
    };
})();
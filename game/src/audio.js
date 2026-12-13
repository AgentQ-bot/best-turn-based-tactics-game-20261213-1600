// audio.js — every sound is synthesised with WebAudio: no files, no
// network. A soft lute-ish pluck loop under the battle, and short
// cues for selecting, marching, striking, missing and falling.

(function () {
  'use strict';
  var T = window.TACTICS;

  var ctx = null;
  var muted = false;
  var musicTimer = null;
  var step = 0;

  function ensureCtx() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (muted) return;
    var ac = ensureCtx();
    if (!ac) return;
    var osc = ac.createOscillator();
    var g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(gain || 0.12, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(g).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur + 0.02);
  }

  function noise(dur, gain, lowpass) {
    if (muted) return;
    var ac = ensureCtx();
    if (!ac) return;
    var len = Math.floor(ac.sampleRate * dur);
    var buffer = ac.createBuffer(1, len, ac.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ac.createBufferSource();
    src.buffer = buffer;
    var filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 1200;
    var g = ac.createGain();
    g.gain.value = gain || 0.15;
    src.connect(filter).connect(g).connect(ac.destination);
    src.start();
  }

  T.sound = {
    select: function () { tone(660, 0.07, 'triangle', 0.06); },
    move: function () { noise(0.12, 0.05, 700); },
    hit: function () { noise(0.16, 0.22, 2400); tone(180, 0.16, 'square', 0.08, 90); },
    crit: function () { noise(0.28, 0.3, 3200); tone(880, 0.3, 'sawtooth', 0.1, 220); },
    miss: function () { noise(0.18, 0.1, 4000); tone(1200, 0.14, 'sine', 0.04, 500); },
    heal: function () { tone(523, 0.22, 'sine', 0.09); setTimeout(function () { tone(784, 0.3, 'sine', 0.09); }, 110); },
    fall: function () { tone(330, 0.5, 'triangle', 0.14, 82); noise(0.4, 0.12, 600); },
    turn: function () { tone(392, 0.16, 'triangle', 0.1); setTimeout(function () { tone(587, 0.24, 'triangle', 0.1); }, 130); },
    enemyTurn: function () { tone(233, 0.2, 'triangle', 0.11); setTimeout(function () { tone(175, 0.3, 'triangle', 0.11); }, 140); },
    victory: function () {
      [523, 659, 784, 1047].forEach(function (f, i) {
        setTimeout(function () { tone(f, 0.42, 'triangle', 0.13); }, i * 170);
      });
    },
    defeat: function () {
      [392, 330, 262, 196].forEach(function (f, i) {
        setTimeout(function () { tone(f, 0.5, 'triangle', 0.12); }, i * 220);
      });
    },
    toggleMute: function () {
      muted = !muted;
      if (muted) T.sound.stopMusic();
      return muted;
    },
    isMuted: function () { return muted; },
    setMuted: function (m) { muted = !!m; if (muted) T.sound.stopMusic(); },
    // A slow dorian pluck pattern — campfire, not concert hall.
    startMusic: function () {
      if (musicTimer || muted) return;
      var scale = [220, 262, 294, 330, 392, 440, 523, 440, 392, 330, 294, 262];
      musicTimer = setInterval(function () {
        if (muted) return;
        var f = scale[step % scale.length];
        tone(f, 0.9, 'triangle', 0.035);
        if (step % 4 === 0) tone(f / 2, 1.6, 'sine', 0.045);
        step++;
      }, 460);
    },
    stopMusic: function () {
      if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    }
  };
})();

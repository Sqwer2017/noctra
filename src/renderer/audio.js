
(function (global) {
  'use strict';

  class RiffAudioEngine {
    constructor() {
      this.ctx = null;
      this.mediaSource = null;
      this.graphInitialized = false;

      this.stdInput = null;
      this.dryGain = null;
      this.distortionNode = null;
      this.distortionGain = null;
      this.delayNode = null;
      this.delayFeedback = null;
      this.delayGain = null;
      this.convolverNode = null;
      this.reverbGain = null;

      this.hqInput = null;
      this.hqCompressor = null;
      this.hqBass = null;
      this.hqVocal = null;
      this.hqAir = null;
      this.hqSaturation = null;
      this.hqLimiter = null;

      this.eqLow = null;
      this.eqMid = null;
      this.eqHigh = null;
      this.eqBands = [];

      // Karaoke / Vocal Remover nodes
      this.karaokeIn = null;
      this.karaokeOut = null;

      // Tube Warmth nodes
      this.tubeIn = null;
      this.tubeDry = null;
      this.tubeWet = null;
      this.tubeShaper = null;
      this.tubeWarmShelf = null;
      this.tubeOut = null;

      // Stereo Widener (Mid/Side) nodes
      this.wideIn = null;
      this.wideSideGain = null;
      this.wideOut = null;

      // Lo-Fi / Tape & Vinyl nodes
      this.lofiIn = null;
      this.lofiHP = null;
      this.lofiLP = null;
      this.lofiTapeDelay = null;
      this.lofiWowOsc = null;
      this.lofiWowDepth = null;
      this.lofiFlutterOsc = null;
      this.lofiFlutterDepth = null;
      this.lofiOut = null;
      this.vinylBuffer = null;
      this.rainBuffer = null;
      this.vinylSource = null;
      this.rainSource = null;
      this.vinylGain = null;
      this.rainGain = null;
      this.ambientMasterGain = null;

      // Muffled / Club Door ("За стеной") nodes
      this.muffledIn = null;
      this.muffledLP1 = null;
      this.muffledLP2 = null;
      this.muffledBassRes = null;
      this.muffledDry = null;
      this.muffledConv = null;
      this.muffledWet = null;
      this.muffledOut = null;

      // 8D Audio (HRTF orbit) nodes
      this.panner8d = null;
      this._8dTimer = null;
      this._8dAngle = 0;

      // Smart Compressor (Volume Normalization)
      this.smartCompressor = null;
      this.smartCompMakeup = null;
      this.smartCompressorEnabled = false;

      this.fxSum = null;
      this.masterGain = null;
      this.analyserNode = null;
      this.normGain = null;
      this.normLimiter = null;
      this.levelAnalyser = null;
      this.levelBuf = null;
      this.fadeGain = null;
      this.bus = null;
      this._analyserConnected = false;
      this._suspendTimer = null;
      this._attachedElement = null;
      this._routingState = null;

      this.hqEnabled = false;
      this.hqSettings = {
        engine: 'hqmusic-3',
        preset: 'studio',
        vocal: 0,
        air: 0,
        bass: 0
      };
      this.audioSettings = {
        speed: 1.0,
        speedPitch: 1.0,
        pitch: 0,
        reverb: 0,
        distortion: 0,
        volume: 1.0,
        echo: 0,
        audio8d: false,
        audio8dSpeed: 0.18,
        lofi: false,
        lofiCrackle: 25,
        lofiRain: 0,
        muffled: false,
        stereoWidener: 0,
        tubeWarmth: 0,
        karaoke: false,
        eq: { low: 0, mid: 0, high: 0 },
        eqBands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
      };
      this.isMuted = false;
      this.volume = 0.85;
    }

    _createReverbImpulse(ctx, durationSec = 2.4, decayRate = 0.65, darkFactor = 0.0) {
      const rate = ctx.sampleRate;
      const len = Math.floor(rate * durationSec);
      const impulse = ctx.createBuffer(2, len, rate);
      const left = impulse.getChannelData(0);
      const right = impulse.getChannelData(1);
      let lpL = 0;
      let lpR = 0;
      const damp = darkFactor > 0 ? darkFactor : 0.35;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        // Smooth early-reflection swell + natural exponential hall tail
        const env = (i < rate * 0.015 ? i / (rate * 0.015) : 1.0) * Math.exp(-i / (rate * decayRate));
        const whiteL = (Math.random() * 2 - 1);
        const whiteR = (Math.random() * 2 - 1);
        const a = Math.min(0.92, damp + t * 0.45);
        lpL = lpL * a + whiteL * (1 - a);
        lpR = lpR * a + whiteR * (1 - a);
        left[i] = lpL * env * 0.9;
        right[i] = lpR * env * 0.9;
      }
      return impulse;
    }

    _createVinylBuffer(ctx) {
      const rate = ctx.sampleRate;
      const len = Math.floor(rate * 6);
      const buf = ctx.createBuffer(2, len, rate);
      const chL = buf.getChannelData(0);
      const chR = buf.getChannelData(1);
      let hissL = 0, hissR = 0;
      let popEnvL = 0, popEnvR = 0;
      for (let i = 0; i < len; i++) {
        // Warm analog tape hiss
        hissL = hissL * 0.82 + (Math.random() * 2 - 1) * 0.018;
        hissR = hissR * 0.82 + (Math.random() * 2 - 1) * 0.018;
        // Sparse vinyl dust crackles & soft pops
        if (Math.random() < 0.00055) {
          const amp = (0.14 + Math.random() * 0.32) * (Math.random() < 0.5 ? 1 : -1);
          popEnvL += amp;
          popEnvR += amp * (0.4 + Math.random() * 0.6);
        } else if (Math.random() < 0.00055) {
          const amp = (0.12 + Math.random() * 0.28) * (Math.random() < 0.5 ? 1 : -1);
          popEnvR += amp;
          popEnvL += amp * (0.4 + Math.random() * 0.6);
        }
        // Subtle 50Hz/100Hz turntable warmth
        const rumble = Math.sin((2 * Math.PI * 38 * i) / rate) * 0.008;
        chL[i] = Math.max(-0.85, Math.min(0.85, hissL + popEnvL + rumble));
        chR[i] = Math.max(-0.85, Math.min(0.85, hissR + popEnvR + rumble));
        popEnvL *= 0.84;
        popEnvR *= 0.84;
      }
      // Seamless loop crossfade (last 0.1s into start)
      const xf = Math.floor(rate * 0.1);
      for (let i = 0; i < xf; i++) {
        const w = i / xf;
        chL[i] = chL[i] * w + chL[len - xf + i] * (1 - w);
        chR[i] = chR[i] * w + chR[len - xf + i] * (1 - w);
      }
      return buf;
    }

    _createRainBuffer(ctx) {
      const rate = ctx.sampleRate;
      const len = Math.floor(rate * 6);
      const buf = ctx.createBuffer(2, len, rate);
      const chL = buf.getChannelData(0);
      const chR = buf.getChannelData(1);
      // Pink-ish rain noise (Paul Kellet filter) + soft droplets
      let b0L = 0, b1L = 0, b2L = 0, b3L = 0, b4L = 0, b5L = 0, b6L = 0;
      let b0R = 0, b1R = 0, b2R = 0, b3R = 0, b4R = 0, b5R = 0, b6R = 0;
      let dropL = 0, dropR = 0;
      for (let i = 0; i < len; i++) {
        const wL = Math.random() * 2 - 1;
        b0L = 0.99886 * b0L + wL * 0.0555179;
        b1L = 0.99332 * b1L + wL * 0.0750759;
        b2L = 0.96900 * b2L + wL * 0.1538520;
        b3L = 0.86650 * b3L + wL * 0.3104856;
        b4L = 0.55000 * b4L + wL * 0.5329522;
        b5L = -0.7616 * b5L - wL * 0.0168980;
        const pinkL = (b0L + b1L + b2L + b3L + b4L + b5L + b6L + wL * 0.5362) * 0.035;
        b6L = wL * 0.115926;

        const wR = Math.random() * 2 - 1;
        b0R = 0.99886 * b0R + wR * 0.0555179;
        b1R = 0.99332 * b1R + wR * 0.0750759;
        b2R = 0.96900 * b2R + wR * 0.1538520;
        b3R = 0.86650 * b3R + wR * 0.3104856;
        b4R = 0.55000 * b4R + wR * 0.5329522;
        b5R = -0.7616 * b5R - wR * 0.0168980;
        const pinkR = (b0R + b1R + b2R + b3R + b4R + b5R + b6R + wR * 0.5362) * 0.035;
        b6R = wR * 0.115926;

        if (Math.random() < 0.0012) dropL += (Math.random() * 2 - 1) * 0.12;
        if (Math.random() < 0.0012) dropR += (Math.random() * 2 - 1) * 0.12;

        chL[i] = Math.max(-0.85, Math.min(0.85, pinkL + dropL));
        chR[i] = Math.max(-0.85, Math.min(0.85, pinkR + dropR));
        dropL *= 0.92;
        dropR *= 0.92;
      }
      const xf = Math.floor(rate * 0.15);
      for (let i = 0; i < xf; i++) {
        const w = i / xf;
        chL[i] = chL[i] * w + chL[len - xf + i] * (1 - w);
        chR[i] = chR[i] * w + chR[len - xf + i] * (1 - w);
      }
      return buf;
    }

    _makeDistortionCurve(amount = 0) {
      const n = 256;
      const curve = new Float32Array(n);
      const k = amount * 2.5;
      for (let i = 0; i < n; i++) {
        const x = (i * 2) / n - 1;
        if (k <= 0) {
          curve[i] = x;
        } else {
          curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
        }
      }
      return curve;
    }

    _makeHarmonicCurve(amount = 0) {
      const n = 256;
      const curve = new Float32Array(n);
      const k = amount * 0.04;
      for (let i = 0; i < n; i++) {
        const x = (i * 2) / n - 1;
        curve[i] = x - k * Math.pow(x, 3);
      }
      return curve;
    }

    _makeTubeCurve(amount = 0) {
      const n = 1024;
      const curve = new Float32Array(n);
      const drive = 1 + (amount / 100) * 3.8;
      const asym = (amount / 100) * 0.14; // warm even-order 2nd harmonic asymmetry
      const norm = Math.tanh(drive) || 1;
      for (let i = 0; i < n; i++) {
        const x = (i * 2) / (n - 1) - 1;
        const shaped = Math.tanh((x + asym * x * x) * drive) / norm;
        curve[i] = Math.max(-1, Math.min(1, shaped));
      }
      return curve;
    }

    init(audioElement) {
      if (!audioElement) return;

      if (this.ctx) {
        if (!audioElement.paused && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      } else {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC({ latencyHint: 'playback' });
      }

      if (this._attachedElement !== audioElement) {
        this._attachedElement = audioElement;
        audioElement.addEventListener('play', () => {
          this.resumeAudioContext();
          this._syncDynamicEffects();
        });
        audioElement.addEventListener('pause', () => {
          this._stopAmbientNoise(true);
          this._stop8dLoop();
          this.suspendAudioContextDebounced(5000);
        });
        audioElement.addEventListener('ended', () => {
          this._stopAmbientNoise(true);
          this._stop8dLoop();
          this.suspendAudioContextDebounced(5000);
        });
      }

      if (!this.graphInitialized) {
        try {
          this.mediaSource = this.ctx.createMediaElementSource(audioElement);

          this.stdInput = this.ctx.createGain();
          this.hqInput = this.ctx.createGain();

          this.hqCompressor = this.ctx.createDynamicsCompressor();

          this.hqBass = this.ctx.createBiquadFilter();
          this.hqBass.type = 'lowshelf';
          this.hqBass.frequency.value = 90;

          this.hqVocal = this.ctx.createBiquadFilter();
          this.hqVocal.type = 'peaking';
          this.hqVocal.frequency.value = 2600;
          this.hqVocal.Q.value = 1.0;

          this.hqAir = this.ctx.createBiquadFilter();
          this.hqAir.type = 'highshelf';
          this.hqAir.frequency.value = 8500;

          this.hqSaturation = this.ctx.createWaveShaper();
          this.hqSaturation.oversample = '2x';

          this.hqLimiter = this.ctx.createDynamicsCompressor();
          this.hqLimiter.threshold.value = -1.5;
          this.hqLimiter.knee.value = 2;
          this.hqLimiter.ratio.value = 20;
          this.hqLimiter.attack.value = 0.004;
          this.hqLimiter.release.value = 0.06;

          // Permanent internal sub-chains for HQ tone filters
          this.hqBass.connect(this.hqVocal);
          this.hqVocal.connect(this.hqAir);

          // --- EQ Stage ---
          this.eqLow = this.ctx.createBiquadFilter();
          this.eqLow.type = 'lowshelf';
          this.eqLow.frequency.value = 200;
          this.eqMid = this.ctx.createBiquadFilter();
          this.eqMid.type = 'peaking';
          this.eqMid.frequency.value = 1000;
          this.eqMid.Q.value = 0.9;
          this.eqHigh = this.ctx.createBiquadFilter();
          this.eqHigh.type = 'highshelf';
          this.eqHigh.frequency.value = 4000;
          this.eqLow.connect(this.eqMid);
          this.eqMid.connect(this.eqHigh);

          const EQ_BAND_FREQS = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
          this.eqBands = EQ_BAND_FREQS.map(f => {
            const node = this.ctx.createBiquadFilter();
            node.type = 'peaking';
            node.frequency.value = f;
            node.Q.value = 1.1;
            node.gain.value = 0;
            return node;
          });
          this.eqHigh.connect(this.eqBands[0]);
          for (let i = 0; i < this.eqBands.length - 1; i++) {
            this.eqBands[i].connect(this.eqBands[i + 1]);
          }

          // --- Karaoke / Vocal Remover (Center Cancellation + Bass Preservation) ---
          this.karaokeIn = this.ctx.createGain();
          this.karaokeOut = this.ctx.createGain();
          const kSplit = this.ctx.createChannelSplitter(2);
          const kInvR = this.ctx.createGain();
          kInvR.gain.value = -1.0;
          const kSideSum = this.ctx.createGain();
          kSideSum.gain.value = 0.85;
          const kSideHP = this.ctx.createBiquadFilter();
          kSideHP.type = 'highpass';
          kSideHP.frequency.value = 165;
          kSideHP.Q.value = 0.7;

          const kMonoSum = this.ctx.createGain();
          kMonoSum.gain.value = 0.5;
          const kBassLP = this.ctx.createBiquadFilter();
          kBassLP.type = 'lowpass';
          kBassLP.frequency.value = 165;
          kBassLP.Q.value = 0.7;

          const kMerge = this.ctx.createChannelMerger(2);
          this.karaokeIn.connect(kSplit);
          // L - R highpassed (removes centered lead vocal)
          kSplit.connect(kSideSum, 0);
          kSplit.connect(kInvR, 1);
          kInvR.connect(kSideSum);
          kSideSum.connect(kSideHP);
          kSideHP.connect(kMerge, 0, 0);
          kSideHP.connect(kMerge, 0, 1);
          // (L + R)/2 lowpassed (preserves kick & bass punch)
          kSplit.connect(kMonoSum, 0);
          kSplit.connect(kMonoSum, 1);
          kMonoSum.connect(kBassLP);
          kBassLP.connect(kMerge, 0, 0);
          kBassLP.connect(kMerge, 0, 1);
          kMerge.connect(this.karaokeOut);

          // --- Tube Warmth (Asymmetric Even-Harmonic Saturation) ---
          this.tubeIn = this.ctx.createGain();
          this.tubeDry = this.ctx.createGain();
          this.tubeDry.gain.value = 1.0;
          this.tubeWet = this.ctx.createGain();
          this.tubeWet.gain.value = 0.0;
          this.tubeShaper = this.ctx.createWaveShaper();
          this.tubeShaper.oversample = '2x';
          this.tubeShaper.curve = this._makeTubeCurve(0);
          this.tubeWarmShelf = this.ctx.createBiquadFilter();
          this.tubeWarmShelf.type = 'lowshelf';
          this.tubeWarmShelf.frequency.value = 140;
          this.tubeWarmShelf.gain.value = 0;
          this.tubeOut = this.ctx.createGain();

          this.tubeIn.connect(this.tubeDry);
          this.tubeDry.connect(this.tubeOut);
          this.tubeIn.connect(this.tubeWarmShelf);
          this.tubeWarmShelf.connect(this.tubeShaper);
          this.tubeShaper.connect(this.tubeWet);
          this.tubeWet.connect(this.tubeOut);

          // --- Stereo Widener (True Mid/Side Matrix) ---
          this.wideIn = this.ctx.createGain();
          this.wideOut = this.ctx.createGain();
          const wSplit = this.ctx.createChannelSplitter(2);
          const wMerge = this.ctx.createChannelMerger(2);
          const wMidL = this.ctx.createGain(); wMidL.gain.value = 0.5;
          const wMidR = this.ctx.createGain(); wMidR.gain.value = 0.5;
          const wMidBus = this.ctx.createGain(); wMidBus.gain.value = 1.0;
          const wSideL = this.ctx.createGain(); wSideL.gain.value = 0.5;
          const wSideR = this.ctx.createGain(); wSideR.gain.value = -0.5;
          this.wideSideGain = this.ctx.createGain(); this.wideSideGain.gain.value = 1.0;
          const wSideInv = this.ctx.createGain(); wSideInv.gain.value = -1.0;

          this.wideIn.connect(wSplit);
          wSplit.connect(wMidL, 0);
          wSplit.connect(wMidR, 1);
          wMidL.connect(wMidBus);
          wMidR.connect(wMidBus);

          wSplit.connect(wSideL, 0);
          wSplit.connect(wSideR, 1);
          wSideL.connect(this.wideSideGain);
          wSideR.connect(this.wideSideGain);
          this.wideSideGain.connect(wSideInv);

          // L_out = Mid + Side, R_out = Mid - Side
          wMidBus.connect(wMerge, 0, 0);
          this.wideSideGain.connect(wMerge, 0, 0);
          wMidBus.connect(wMerge, 0, 1);
          wSideInv.connect(wMerge, 0, 1);
          wMerge.connect(this.wideOut);

          // --- Lo-Fi / Tape & Vinyl (Bandpass + Wow & Flutter) ---
          this.lofiIn = this.ctx.createGain();
          this.lofiHP = this.ctx.createBiquadFilter();
          this.lofiHP.type = 'highpass';
          this.lofiHP.frequency.value = 180;
          this.lofiHP.Q.value = 0.65;

          this.lofiLP = this.ctx.createBiquadFilter();
          this.lofiLP.type = 'lowpass';
          this.lofiLP.frequency.value = 3400;
          this.lofiLP.Q.value = 0.85;

          this.lofiTapeDelay = this.ctx.createDelay(0.1);
          this.lofiTapeDelay.delayTime.value = 0.012;

          this.lofiWowOsc = this.ctx.createOscillator();
          this.lofiWowOsc.type = 'sine';
          this.lofiWowOsc.frequency.value = 0.55;
          this.lofiWowDepth = this.ctx.createGain();
          this.lofiWowDepth.gain.value = 0.0018;
          this.lofiWowOsc.connect(this.lofiWowDepth);
          this.lofiWowDepth.connect(this.lofiTapeDelay.delayTime);
          this.lofiWowOsc.start();

          this.lofiFlutterOsc = this.ctx.createOscillator();
          this.lofiFlutterOsc.type = 'sine';
          this.lofiFlutterOsc.frequency.value = 4.3;
          this.lofiFlutterDepth = this.ctx.createGain();
          this.lofiFlutterDepth.gain.value = 0.00035;
          this.lofiFlutterOsc.connect(this.lofiFlutterDepth);
          this.lofiFlutterDepth.connect(this.lofiTapeDelay.delayTime);
          this.lofiFlutterOsc.start();

          this.lofiOut = this.ctx.createGain();
          this.lofiIn.connect(this.lofiHP);
          this.lofiHP.connect(this.lofiLP);
          this.lofiLP.connect(this.lofiTapeDelay);
          this.lofiTapeDelay.connect(this.lofiOut);

          // Ambient noise bus (Vinyl Crackle + Rain) -> connected to masterGain
          this.vinylGain = this.ctx.createGain();
          this.vinylGain.gain.value = 0;
          this.rainGain = this.ctx.createGain();
          this.rainGain.gain.value = 0;
          this.ambientMasterGain = this.ctx.createGain();
          this.ambientMasterGain.gain.value = 0;
          this.vinylGain.connect(this.ambientMasterGain);
          this.rainGain.connect(this.ambientMasterGain);

          // --- Muffled / Club Door ("За стеной") ---
          this.muffledIn = this.ctx.createGain();
          this.muffledLP1 = this.ctx.createBiquadFilter();
          this.muffledLP1.type = 'lowpass';
          this.muffledLP1.frequency.value = 480;
          this.muffledLP1.Q.value = 0.75;
          this.muffledLP2 = this.ctx.createBiquadFilter();
          this.muffledLP2.type = 'lowpass';
          this.muffledLP2.frequency.value = 540;
          this.muffledLP2.Q.value = 0.7;
          this.muffledBassRes = this.ctx.createBiquadFilter();
          this.muffledBassRes.type = 'peaking';
          this.muffledBassRes.frequency.value = 95;
          this.muffledBassRes.Q.value = 1.2;
          this.muffledBassRes.gain.value = 3.5;

          this.muffledDry = this.ctx.createGain();
          this.muffledDry.gain.value = 0.82;
          this.muffledConv = this.ctx.createConvolver();
          this.muffledConv.buffer = this._createReverbImpulse(this.ctx, 1.8, 0.55, 0.78);
          this.muffledWet = this.ctx.createGain();
          this.muffledWet.gain.value = 0.55;
          this.muffledOut = this.ctx.createGain();

          this.muffledIn.connect(this.muffledLP1);
          this.muffledLP1.connect(this.muffledLP2);
          this.muffledLP2.connect(this.muffledBassRes);
          this.muffledBassRes.connect(this.muffledDry);
          this.muffledDry.connect(this.muffledOut);
          this.muffledBassRes.connect(this.muffledConv);
          this.muffledConv.connect(this.muffledWet);
          this.muffledWet.connect(this.muffledOut);

          // --- Send/Return FX Stage ---
          this.dryGain = this.ctx.createGain();
          this.dryGain.gain.value = 1.0;

          this.distortionNode = this.ctx.createWaveShaper();
          this.distortionNode.oversample = 'none';
          this.distortionNode.curve = this._makeDistortionCurve(0);
          this.distortionGain = this.ctx.createGain();
          this.distortionGain.gain.value = 0.0;

          this.delayNode = this.ctx.createDelay(1.0);
          this.delayNode.delayTime.value = 0.3;
          this.delayFeedback = this.ctx.createGain();
          this.delayFeedback.gain.value = 0.35;
          this.delayGain = this.ctx.createGain();
          this.delayGain.gain.value = 0.0;
          this.delayNode.connect(this.delayFeedback);
          this.delayFeedback.connect(this.delayNode);
          this.delayNode.connect(this.delayGain);

          this.convolverNode = this.ctx.createConvolver();
          this.convolverNode.buffer = this._createReverbImpulse(this.ctx, 2.4, 0.68, 0.32);
          this.reverbGain = this.ctx.createGain();
          this.reverbGain.gain.value = 0.0;

          this.fxSum = this.ctx.createGain();

          // --- 8D Audio HRTF Panner ---
          this.panner8d = this.ctx.createPanner();
          this.panner8d.panningModel = 'HRTF';
          this.panner8d.distanceModel = 'inverse';
          this.panner8d.refDistance = 1;
          this.panner8d.maxDistance = 10;
          this.panner8d.rolloffFactor = 0.6;
          this.panner8d.coneInnerAngle = 360;
          this.panner8d.coneOuterAngle = 360;
          this.panner8d.positionX.value = 0;
          this.panner8d.positionY.value = 0;
          this.panner8d.positionZ.value = -1.6;

          this.masterGain = this.ctx.createGain();
          this.ambientMasterGain.connect(this.masterGain);

          this.analyserNode = this.ctx.createAnalyser();
          this.analyserNode.fftSize = 128;
          this.analyserNode.smoothingTimeConstant = 0.8;

          // --- Smart Compressor + Normalize ---
          this.normGain = this.ctx.createGain();
          this.smartCompressor = this.ctx.createDynamicsCompressor();
          this.smartCompressor.threshold.value = -20;
          this.smartCompressor.knee.value = 18;
          this.smartCompressor.ratio.value = 4.0;
          this.smartCompressor.attack.value = 0.008;
          this.smartCompressor.release.value = 0.22;
          this.smartCompMakeup = this.ctx.createGain();
          this.smartCompMakeup.gain.value = 1.28; // +2.1 dB gentle makeup for compressed dynamics

          this.normLimiter = this.ctx.createDynamicsCompressor();
          this.normLimiter.threshold.value = -1.5;
          this.normLimiter.knee.value = 1;
          this.normLimiter.ratio.value = 20;
          this.normLimiter.attack.value = 0.003;
          this.normLimiter.release.value = 0.09;

          this.levelAnalyser = this.ctx.createAnalyser();
          this.levelAnalyser.fftSize = 2048;
          this.levelBuf = new Float32Array(this.levelAnalyser.fftSize);

          this.bus = this.ctx.createGain();
          this.fadeGain = this.ctx.createGain();
          this.fadeGain.gain.value = 1.0;

          this.normLimiter.connect(this.analyserNode);
          this.analyserNode.connect(this.fadeGain);
          this.fadeGain.connect(this.ctx.destination);

          // Always measure level from pre-master bus (even when EQ is off!)
          this.bus.connect(this.levelAnalyser);

          this.graphInitialized = true;
          this._updateRouting();
        } catch (e) {
          console.warn('[AudioEngine] Graph initialization notice:', e);
        }
      }

      this.applySettings();
      this._syncDynamicEffects();
      if (audioElement.paused) this.suspendAudioContextDebounced(5000);
    }

    _isEqActive() {
      const s = this.audioSettings;
      if (s.eq && (s.eq.low !== 0 || s.eq.mid !== 0 || s.eq.high !== 0)) return true;
      if (Array.isArray(s.eqBands) && s.eqBands.some(v => v !== 0)) return true;
      return false;
    }

    _isToneShaperActive() {
      const h = this.hqSettings || {};
      return (h.bass || 0) !== 0 || (h.vocal || 0) !== 0 || (h.air || 0) !== 0;
    }

    _updateRouting() {
      if (!this.graphInitialized || !this.mediaSource) return;

      const s = this.audioSettings;
      const isEqOn = this._isEqActive();
      const isReverbOn = (s.reverb || 0) > 0;
      const isEchoOn = (s.echo || 0) > 0;
      const isDistortionOn = (s.distortion || 0) > 0;
      const isHqOn = !!this.hqEnabled;
      const isToneOn = this._isToneShaperActive();
      const isKaraokeOn = !!s.karaoke;
      const isTubeOn = (s.tubeWarmth || 0) > 0;
      const isWideOn = (s.stereoWidener || 0) > 0 && !isKaraokeOn;
      const isLofiOn = !!s.lofi;
      const isMuffledOn = !!s.muffled;
      const is8dOn = !!s.audio8d;
      const isSmartCompOn = !!this.smartCompressorEnabled;

      const stateKey = [
        isHqOn, isToneOn, isEqOn, isKaraokeOn, isTubeOn, isWideOn,
        isLofiOn, isMuffledOn, isReverbOn, isEchoOn, isDistortionOn,
        is8dOn, isSmartCompOn
      ].join('_');

      if (this._routingState === stateKey) {
        this._applyHqParams();
        return;
      }
      this._routingState = stateKey;

      // Disconnect dynamic links cleanly (keep fixed internal sub-chains intact)
      const toDisconnect = [
        this.mediaSource, this.stdInput, this.hqInput, this.hqCompressor,
        this.hqAir, this.hqSaturation, this.hqLimiter,
        this.eqBands && this.eqBands.length ? this.eqBands[this.eqBands.length - 1] : null,
        this.karaokeOut, this.tubeOut, this.wideOut, this.lofiOut, this.muffledOut,
        this.bus, this.dryGain, this.distortionNode, this.distortionGain,
        this.delayGain, this.convolverNode, this.reverbGain,
        this.fxSum, this.panner8d, this.masterGain, this.normGain,
        this.smartCompressor, this.smartCompMakeup
      ];
      for (const n of toDisconnect) {
        if (n) {
          try { n.disconnect(); } catch (_) {}
        }
      }

      // 1. Input -> HQ / Tone Shaper stage
      let tail = null;
      if (isHqOn) {
        this.mediaSource.connect(this.hqInput);
        this.hqInput.connect(this.hqCompressor);
        this.hqCompressor.connect(this.hqBass);
        this.hqAir.connect(this.hqSaturation);
        this.hqSaturation.connect(this.hqLimiter);
        tail = this.hqLimiter;
      } else if (isToneOn) {
        // Even with HQ switch off, Bass Depth / Vocal Clarity / High-End Air still work!
        this.mediaSource.connect(this.stdInput);
        this.stdInput.connect(this.hqBass);
        this.hqAir.connect(this.hqLimiter);
        tail = this.hqLimiter;
      } else {
        this.mediaSource.connect(this.stdInput);
        tail = this.stdInput;
      }

      // 2. EQ stage
      if (isEqOn) {
        tail.connect(this.eqLow);
        tail = this.eqBands[this.eqBands.length - 1];
      }

      // 3. Karaoke / Vocal Remover
      if (isKaraokeOn) {
        tail.connect(this.karaokeIn);
        tail = this.karaokeOut;
      }

      // 4. Tube Warmth
      if (isTubeOn) {
        tail.connect(this.tubeIn);
        tail = this.tubeOut;
      }

      // 5. Stereo Widener
      if (isWideOn) {
        tail.connect(this.wideIn);
        tail = this.wideOut;
      }

      // 6. Lo-Fi / Tape & Vinyl
      if (isLofiOn) {
        tail.connect(this.lofiIn);
        tail = this.lofiOut;
      }

      // 7. Muffled / Club Door ("За стеной")
      if (isMuffledOn) {
        tail.connect(this.muffledIn);
        tail = this.muffledOut;
      }

      // 8. Connect to FX bus + level analyser
      tail.connect(this.bus);
      this.bus.connect(this.levelAnalyser);

      // 9. Parallel Send/Return FX -> fxSum
      this.bus.connect(this.dryGain);
      this.dryGain.connect(this.fxSum);

      if (isDistortionOn) {
        this.bus.connect(this.distortionNode);
        this.distortionNode.connect(this.distortionGain);
        this.distortionGain.connect(this.fxSum);
      }

      if (isEchoOn) {
        this.bus.connect(this.delayNode);
        this.delayGain.connect(this.fxSum);
      }

      if (isReverbOn) {
        this.bus.connect(this.convolverNode);
        this.convolverNode.connect(this.reverbGain);
        this.reverbGain.connect(this.fxSum);
      }

      // 10. 8D Audio Spatial Panner -> masterGain
      if (is8dOn && this.panner8d) {
        this.fxSum.connect(this.panner8d);
        this.panner8d.connect(this.masterGain);
      } else {
        this.fxSum.connect(this.masterGain);
      }

      // 11. Master -> Normalize -> Smart Compressor -> Limiter -> Analyser -> Fade -> Destination
      this.masterGain.connect(this.normGain);
      if (isSmartCompOn && this.smartCompressor && this.smartCompMakeup) {
        this.normGain.connect(this.smartCompressor);
        this.smartCompressor.connect(this.smartCompMakeup);
        this.smartCompMakeup.connect(this.normLimiter);
      } else {
        this.normGain.connect(this.normLimiter);
      }

      this._applyHqParams();
    }

    _syncDynamicEffects() {
      if (!this.graphInitialized || !this.ctx) return;
      const isPlaying = this._attachedElement ? !this._attachedElement.paused : false;
      const s = this.audioSettings;

      // 8D Audio rotation timer
      if (s.audio8d && isPlaying) {
        this._start8dLoop();
      } else {
        this._stop8dLoop();
      }

      // Lo-Fi procedural Vinyl Crackle & Rain ambience
      const wantNoise = !!s.lofi && isPlaying && ((s.lofiCrackle || 0) > 0 || (s.lofiRain || 0) > 0);
      if (wantNoise) {
        this._startAmbientNoise();
      } else {
        this._stopAmbientNoise(true);
      }
    }

    _start8dLoop() {
      if (this._8dTimer || !this.panner8d || !this.ctx) return;
      const tickMs = 33;
      this._8dTimer = setInterval(() => {
        if (!this.ctx || !this.panner8d || !this.audioSettings.audio8d) {
          this._stop8dLoop();
          return;
        }
        if (this._attachedElement && this._attachedElement.paused) {
          this._stop8dLoop();
          return;
        }
        const hz = Math.max(0.05, Math.min(0.8, Number(this.audioSettings.audio8dSpeed) || 0.18));
        this._8dAngle = (this._8dAngle + (2 * Math.PI * hz * (tickMs / 1000))) % (2 * Math.PI);
        const radius = 2.2;
        const x = Math.sin(this._8dAngle) * radius;
        const z = -Math.cos(this._8dAngle) * radius;
        const ct = this.ctx.currentTime;
        try {
          this.panner8d.positionX.setTargetAtTime(x, ct, 0.04);
          this.panner8d.positionZ.setTargetAtTime(z, ct, 0.04);
        } catch (_) {}
      }, tickMs);
    }

    _stop8dLoop() {
      if (this._8dTimer) {
        clearInterval(this._8dTimer);
        this._8dTimer = null;
      }
    }

    _startAmbientNoise() {
      if (!this.ctx || !this.ambientMasterGain) return;
      const s = this.audioSettings;
      const crackleAmt = Math.max(0, Math.min(100, Number(s.lofiCrackle) || 0)) / 100;
      const rainAmt = Math.max(0, Math.min(100, Number(s.lofiRain) || 0)) / 100;
      const ct = this.ctx.currentTime;

      if (crackleAmt > 0 && !this.vinylSource) {
        try {
          if (!this.vinylBuffer) this.vinylBuffer = this._createVinylBuffer(this.ctx);
          const src = this.ctx.createBufferSource();
          src.buffer = this.vinylBuffer;
          src.loop = true;
          src.connect(this.vinylGain);
          src.start(0);
          this.vinylSource = src;
        } catch (_) {}
      } else if (crackleAmt <= 0 && this.vinylSource) {
        try { this.vinylSource.stop(); this.vinylSource.disconnect(); } catch (_) {}
        this.vinylSource = null;
      }

      if (rainAmt > 0 && !this.rainSource) {
        try {
          if (!this.rainBuffer) this.rainBuffer = this._createRainBuffer(this.ctx);
          const src = this.ctx.createBufferSource();
          src.buffer = this.rainBuffer;
          src.loop = true;
          src.connect(this.rainGain);
          src.start(0);
          this.rainSource = src;
        } catch (_) {}
      } else if (rainAmt <= 0 && this.rainSource) {
        try { this.rainSource.stop(); this.rainSource.disconnect(); } catch (_) {}
        this.rainSource = null;
      }

      try {
        this.vinylGain.gain.setTargetAtTime(crackleAmt * 0.45, ct, 0.06);
        this.rainGain.gain.setTargetAtTime(rainAmt * 0.55, ct, 0.06);
        this.ambientMasterGain.gain.setTargetAtTime(1.0, ct, 0.08);
      } catch (_) {}
    }

    _stopAmbientNoise(smooth = false) {
      if (!this.ctx || !this.ambientMasterGain) return;
      const ct = this.ctx.currentTime;
      try {
        if (smooth) {
          this.ambientMasterGain.gain.setTargetAtTime(0, ct, 0.04);
        } else {
          this.ambientMasterGain.gain.setValueAtTime(0, ct);
        }
      } catch (_) {}

      const stopSources = () => {
        if (this.vinylSource) {
          try { this.vinylSource.stop(); this.vinylSource.disconnect(); } catch (_) {}
          this.vinylSource = null;
        }
        if (this.rainSource) {
          try { this.rainSource.stop(); this.rainSource.disconnect(); } catch (_) {}
          this.rainSource = null;
        }
      };

      if (smooth) {
        setTimeout(() => {
          const isPlaying = this._attachedElement ? !this._attachedElement.paused : false;
          const wantNoise = !!this.audioSettings.lofi && isPlaying && ((this.audioSettings.lofiCrackle || 0) > 0 || (this.audioSettings.lofiRain || 0) > 0);
          if (!wantNoise) stopSources();
        }, 160);
      } else {
        stopSources();
      }
    }

    flushEffects() {
      if (!this.graphInitialized || !this.ctx) return;
      try {
        if (this.delayNode) {
          const dt = this.delayNode.delayTime.value;
          const fb = this.delayFeedback ? this.delayFeedback.gain.value : 0.35;
          try {
            this.delayNode.disconnect();
            if (this.delayFeedback) this.delayFeedback.disconnect();
          } catch (e) {}
          this.delayNode = this.ctx.createDelay(1.0);
          this.delayNode.delayTime.value = dt;
          this.delayFeedback = this.ctx.createGain();
          this.delayFeedback.gain.value = fb;
          this.delayNode.connect(this.delayFeedback);
          this.delayFeedback.connect(this.delayNode);
          if (this.delayGain) this.delayNode.connect(this.delayGain);
        }
        if (this.convolverNode) {
          try {
            this.convolverNode.disconnect();
          } catch (e) {}
          this.convolverNode = this.ctx.createConvolver();
          this.convolverNode.buffer = this._createReverbImpulse(this.ctx, 2.4, 0.68, 0.32);
          if (this.reverbGain) this.convolverNode.connect(this.reverbGain);
        }
        this._routingState = null;
        this._updateRouting();
      } catch (e) {}
    }

    setHqEnabled(enabled) {
      this.hqEnabled = !!enabled;
      if (this.graphInitialized) {
        this._updateRouting();
        this._applyHqParams();
      }
    }

    setHqSettings(settings) {
      Object.assign(this.hqSettings, settings);
      if (this.graphInitialized) {
        this._updateRouting();
        this._applyHqParams();
      }
    }

    setSmartCompressorEnabled(enabled) {
      this.smartCompressorEnabled = !!enabled;
      if (this.graphInitialized) {
        this._updateRouting();
      }
    }

    _applyHqParams() {
      if (!this.hqBass || !this.hqVocal || !this.hqAir || !this.ctx) return;
      const ct = this.ctx.currentTime;

      let baseBass = 0, baseVocal = 0, baseAir = 0;
      let satAmount = 0;

      if (this.hqEnabled && this.hqCompressor) {
        this.hqCompressor.threshold.setTargetAtTime(-14, ct, 0.03);
        this.hqCompressor.knee.setTargetAtTime(12, ct, 0.03);
        this.hqCompressor.ratio.setTargetAtTime(1.8, ct, 0.03);
        this.hqCompressor.attack.setTargetAtTime(0.01, ct, 0.03);
        this.hqCompressor.release.setTargetAtTime(0.12, ct, 0.03);

        switch (this.hqSettings.engine) {
          case 'hqmusic-3':
            satAmount = 0.7;
            baseBass = 1.0;
            baseAir = 1.0;
            break;
          case 'glyphs-7B':
            satAmount = 0.35;
            baseAir = 3.5;
            this.hqAir.frequency.setTargetAtTime(8500, ct, 0.03);
            break;
          case 'fyro1.1':
            satAmount = 0.45;
            baseBass = 4.0;
            this.hqBass.frequency.setTargetAtTime(85, ct, 0.03);
            this.hqCompressor.ratio.setTargetAtTime(2.4, ct, 0.03);
            break;
        }
        if (this.hqSaturation) {
          this.hqSaturation.curve = this._makeHarmonicCurve(satAmount);
        }
      }

      // Slider range is -50..+50 -> map to a clear, musical ±11 dB range (0.22 dB per %)
      const bassGain = Math.max(-12, Math.min(12, baseBass + ((Number(this.hqSettings.bass) || 0) * 0.22)));
      const vocalGain = Math.max(-12, Math.min(12, baseVocal + ((Number(this.hqSettings.vocal) || 0) * 0.22)));
      const airGain = Math.max(-12, Math.min(12, baseAir + ((Number(this.hqSettings.air) || 0) * 0.22)));

      this.hqBass.gain.setTargetAtTime(bassGain, ct, 0.025);
      this.hqVocal.gain.setTargetAtTime(vocalGain, ct, 0.025);
      this.hqAir.gain.setTargetAtTime(airGain, ct, 0.025);
    }

    setAudioSettings(settings) {
      Object.assign(this.audioSettings, settings);
      this.applySettings();
    }

    setEq(eq) {
      if (!eq) return;
      if (!this.audioSettings.eq) this.audioSettings.eq = { low: 0, mid: 0, high: 0 };
      const clamp = v => Math.max(-12, Math.min(12, typeof v === 'number' ? v : 0));
      if (eq.low !== undefined) this.audioSettings.eq.low = clamp(eq.low);
      if (eq.mid !== undefined) this.audioSettings.eq.mid = clamp(eq.mid);
      if (eq.high !== undefined) this.audioSettings.eq.high = clamp(eq.high);
      const ct = this.ctx ? this.ctx.currentTime : 0;
      if (this.eqLow) this.eqLow.gain.setTargetAtTime(this.audioSettings.eq.low, ct, 0.02);
      if (this.eqMid) this.eqMid.gain.setTargetAtTime(this.audioSettings.eq.mid, ct, 0.02);
      if (this.eqHigh) this.eqHigh.gain.setTargetAtTime(this.audioSettings.eq.high, ct, 0.02);
      if (this.graphInitialized) this._updateRouting();
    }

    setEqBands(gains) {
      if (!Array.isArray(gains)) return;
      if (!Array.isArray(this.audioSettings.eqBands)) {
        this.audioSettings.eqBands = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      }
      const clamp = v => Math.max(-12, Math.min(12, typeof v === 'number' ? v : 0));
      for (let i = 0; i < 10; i++) {
        const val = clamp(gains[i]);
        this.audioSettings.eqBands[i] = val;
        if (this.eqBands && this.eqBands[i]) {
          if (this.ctx && this.eqBands[i].gain.setTargetAtTime) {
            this.eqBands[i].gain.setTargetAtTime(val, this.ctx.currentTime, 0.02);
          } else {
            this.eqBands[i].gain.value = val;
          }
        }
      }
      if (this.graphInitialized) this._updateRouting();
    }

    setVolume(volume, isMuted) {
      this.volume = volume;
      this.isMuted = isMuted;
      this._applyMasterVolume();
    }

    applySettings(audioElement) {
      const s = this.audioSettings;
      const targetEl = audioElement || this._attachedElement;

      if (targetEl) {
        if (s.speedPitch !== 1.0 || s.pitch !== 0) {
          targetEl.preservesPitch = false;
          targetEl.webkitPreservesPitch = false;
          targetEl.mozPreservesPitch = false;
          const pitchMultiplier = Math.pow(2, (s.pitch || 0) / 12);
          targetEl.playbackRate = Math.max(0.25, Math.min(4.0, (s.speedPitch || 1.0) * pitchMultiplier));
        } else {
          targetEl.preservesPitch = true;
          targetEl.webkitPreservesPitch = true;
          targetEl.mozPreservesPitch = true;
          targetEl.playbackRate = Math.max(0.25, Math.min(4.0, s.speed || 1.0));
        }
      }

      if (s.eq) this.setEq(s.eq);
      if (s.eqBands) this.setEqBands(s.eqBands);

      const ct = this.ctx ? this.ctx.currentTime : 0;

      if (this.reverbGain) {
        const revAmt = Math.max(0, Math.min(100, Number(s.reverb) || 0)) / 100;
        this.reverbGain.gain.setTargetAtTime(revAmt * 0.95, ct, 0.03);
      }

      if (this.delayGain) {
        const echoAmt = Math.max(0, Math.min(100, Number(s.echo) || 0)) / 100;
        this.delayGain.gain.setTargetAtTime(echoAmt * 0.85, ct, 0.03);
      }

      if (this.distortionNode && this.distortionGain) {
        const dist = Math.max(0, Math.min(100, Number(s.distortion) || 0));
        if (dist > 0) {
          this.distortionNode.curve = this._makeDistortionCurve(dist);
          this.distortionGain.gain.setTargetAtTime((dist / 100) * 0.75, ct, 0.03);
          if (this.dryGain) this.dryGain.gain.setTargetAtTime(1.0 - (dist / 100) * 0.4, ct, 0.03);
        } else {
          this.distortionGain.gain.setTargetAtTime(0.0, ct, 0.03);
          const revAmt = Math.max(0, Math.min(100, Number(s.reverb) || 0)) / 100;
          if (this.dryGain) this.dryGain.gain.setTargetAtTime(1.0 - revAmt * 0.28, ct, 0.03);
        }
      }

      // Tube Warmth parameters
      if (this.tubeShaper && this.tubeDry && this.tubeWet && this.tubeWarmShelf) {
        const tube = Math.max(0, Math.min(100, Number(s.tubeWarmth) || 0));
        const wetRatio = (tube / 100) * 0.85;
        this.tubeShaper.curve = this._makeTubeCurve(tube);
        this.tubeWarmShelf.gain.setTargetAtTime((tube / 100) * 3.8, ct, 0.03);
        this.tubeWet.gain.setTargetAtTime(wetRatio * 0.88, ct, 0.03);
        this.tubeDry.gain.setTargetAtTime(1.0 - wetRatio * 0.55, ct, 0.03);
      }

      // Stereo Widener parameters (Side gain: 1.0 at 0%, up to 2.4 at 100%)
      if (this.wideSideGain) {
        const wide = Math.max(0, Math.min(100, Number(s.stereoWidener) || 0));
        const sideFactor = 1.0 + (wide / 100) * 1.4;
        this.wideSideGain.gain.setTargetAtTime(sideFactor, ct, 0.03);
      }

      if (this.graphInitialized) {
        this._updateRouting();
        this._syncDynamicEffects();
      }
      this._applyMasterVolume();
    }

    _applyMasterVolume() {
      const raw = this.isMuted ? 0 : Math.max(0, Math.min(1, Number.isFinite(this.volume) ? this.volume : 0.85));
      const vol = raw * raw;
      this.appliedElementVolume = vol;
      if (this._attachedElement) {
        try {
          this._attachedElement.volume = vol;
          this._attachedElement.muted = this.graphInitialized ? false : !!this.isMuted;
        } catch (_) {}
      }
      if (this.masterGain) {
        const target = this.isMuted ? 0 : (Number.isFinite(this.audioSettings.volume) ? this.audioSettings.volume : 1.0);
        if (this.ctx) {
          this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.015);
        } else {
          this.masterGain.gain.value = target;
        }
      }
    }

    isModified() {
      const s = this.audioSettings;
      const eqMod = s.eq ? (s.eq.low !== 0 || s.eq.mid !== 0 || s.eq.high !== 0) : false;
      const eqBandsMod = Array.isArray(s.eqBands) ? s.eqBands.some(v => v !== 0) : false;
      const hqMod = this.hqEnabled || this._isToneShaperActive();
      return s.speed !== 1.0 || s.speedPitch !== 1.0 || s.pitch !== 0 ||
        s.reverb !== 0 || s.distortion !== 0 || s.volume !== 1.0 || s.echo !== 0 ||
        !!s.audio8d || !!s.lofi || !!s.muffled || (s.stereoWidener || 0) > 0 ||
        (s.tubeWarmth || 0) > 0 || !!s.karaoke || eqMod || eqBandsMod || hqMod;
    }

    fadeOut(durationSec = 0.2) {
      if (this.fadeGain && this.ctx) {
        const ct = this.ctx.currentTime;
        const current = Math.max(0.0001, this.fadeGain.gain.value);
        this.fadeGain.gain.cancelScheduledValues(ct);
        this.fadeGain.gain.setValueAtTime(current, ct);
        this.fadeGain.gain.linearRampToValueAtTime(0.0001, ct + Math.max(0.02, durationSec));
      }
    }

    fadeIn(durationSec = 0.14) {
      if (this.fadeGain && this.ctx) {
        const ct = this.ctx.currentTime;
        this.fadeGain.gain.cancelScheduledValues(ct);
        this.fadeGain.gain.setValueAtTime(0.0001, ct);
        this.fadeGain.gain.linearRampToValueAtTime(1.0, ct + Math.max(0.02, durationSec));
      }
    }

    getAnalyserNode() {
      return this.analyserNode;
    }

    setAnalyserEnabled(enabled) {
      this._analyserConnected = !!enabled;
    }

    suspendAudioContextDebounced(delayMs = 5000) {
      if (this._suspendTimer) clearTimeout(this._suspendTimer);
      this._suspendTimer = setTimeout(() => {
        this._suspendTimer = null;
        if (this.ctx && this.ctx.state === 'running') {
          this.ctx.suspend().catch(() => {});
        }
      }, delayMs);
    }

    resumeAudioContext() {
      if (this._suspendTimer) {
        clearTimeout(this._suspendTimer);
        this._suspendTimer = null;
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        return this.ctx.resume().catch(() => {});
      }
    }

    setHidden(hidden) {
      if (this.analyserNode) {
        this.analyserNode.fftSize = hidden ? 32 : 128;
      }
      if (hidden) this.setAnalyserEnabled(false);
    }

    getFrequencyData(buffer) {
      if (!this._analyserConnected) this.setAnalyserEnabled(true);
      if (this.analyserNode) this.analyserNode.getByteFrequencyData(buffer);
    }

    getTimeDomainData(buffer) {
      if (!this._analyserConnected) this.setAnalyserEnabled(true);
      if (this.analyserNode) this.analyserNode.getByteTimeDomainData(buffer);
    }

    getLevelDb() {
      if (!this.levelAnalyser) return -120;
      this.levelAnalyser.getFloatTimeDomainData(this.levelBuf);
      let sum = 0;
      for (let i = 0; i < this.levelBuf.length; i++) sum += this.levelBuf[i] * this.levelBuf[i];
      const rms = Math.sqrt(sum / this.levelBuf.length);
      return rms > 0 ? 20 * Math.log10(rms) : -120;
    }

    setNormalizeGainDb(db) {
      if (!this.normGain || !this.ctx) return;
      this.normGain.gain.setTargetAtTime(Math.pow(10, db / 20), this.ctx.currentTime, 0.65);
    }

    isLiveStream(audioElement) {
      if (!audioElement) return false;
      const dur = audioElement.duration;
      return !isFinite(dur) || isNaN(dur);
    }

    async renderOffline(sourceBuffer, settingsOverride, hqOverride) {
      const s = settingsOverride || { ...this.audioSettings };
      const hq = hqOverride || { ...this.hqSettings };
      const useHq = this.hqEnabled;

      const speedFactor = (s.speedPitch !== 1.0 || s.pitch !== 0)
        ? s.speedPitch * Math.pow(2, s.pitch / 12)
        : s.speed;
      const outputLength = Math.ceil(sourceBuffer.length / Math.max(0.1, speedFactor));

      const offline = new OfflineAudioContext(
        sourceBuffer.numberOfChannels,
        outputLength,
        sourceBuffer.sampleRate
      );

      const src = offline.createBufferSource();
      src.buffer = sourceBuffer;
      src.playbackRate.value = speedFactor;

      const eqL = offline.createBiquadFilter(); eqL.type = 'lowshelf'; eqL.frequency.value = 200; eqL.gain.value = Math.max(-12, Math.min(12, s.eq?.low || 0));
      const eqM = offline.createBiquadFilter(); eqM.type = 'peaking'; eqM.frequency.value = 1000; eqM.Q.value = 0.9; eqM.gain.value = Math.max(-12, Math.min(12, s.eq?.mid || 0));
      const eqH = offline.createBiquadFilter(); eqH.type = 'highshelf'; eqH.frequency.value = 4000; eqH.gain.value = Math.max(-12, Math.min(12, s.eq?.high || 0));
      eqL.connect(eqM); eqM.connect(eqH);

      let offlineEqTail = eqH;
      if (Array.isArray(s.eqBands)) {
        const freqs = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
        const bands = freqs.map((f, i) => {
          const filter = offline.createBiquadFilter();
          filter.type = 'peaking';
          filter.frequency.value = f;
          filter.Q.value = 1.1;
          filter.gain.value = Math.max(-12, Math.min(12, s.eqBands[i] || 0));
          return filter;
        });
        offlineEqTail.connect(bands[0]);
        for (let i = 0; i < bands.length - 1; i++) {
          bands[i].connect(bands[i + 1]);
        }
        offlineEqTail = bands[bands.length - 1];
      }

      if (useHq) {
        const comp = offline.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 12;
        comp.ratio.value = hq.engine === 'fyro1.1' ? 2.4 : 1.8;
        comp.attack.value = 0.01;
        comp.release.value = 0.12;

        const bass = offline.createBiquadFilter();
        bass.type = 'lowshelf';
        bass.frequency.value = 90;
        const baseBass = hq.engine === 'fyro1.1' ? 4.0 : (hq.engine === 'hqmusic-3' ? 1.0 : 0);
        bass.gain.value = Math.max(-12, Math.min(12, baseBass + ((hq.bass || 0) * 0.22)));

        const vocal = offline.createBiquadFilter();
        vocal.type = 'peaking';
        vocal.frequency.value = 2600;
        vocal.Q.value = 1.0;
        vocal.gain.value = Math.max(-12, Math.min(12, (hq.vocal || 0) * 0.22));

        const air = offline.createBiquadFilter();
        air.type = 'highshelf';
        air.frequency.value = 8500;
        const baseAir = hq.engine === 'glyphs-7B' ? 3.5 : (hq.engine === 'hqmusic-3' ? 1.0 : 0);
        air.gain.value = Math.max(-12, Math.min(12, baseAir + ((hq.air || 0) * 0.22)));

        const sat = offline.createWaveShaper();
        sat.oversample = '4x';
        const satAmount = hq.engine === 'hqmusic-3' ? 0.7 : 0.35;
        sat.curve = this._makeHarmonicCurve(satAmount);

        const limiter = offline.createDynamicsCompressor();
        limiter.threshold.value = -1.5;
        limiter.knee.value = 2;
        limiter.ratio.value = 20;
        limiter.attack.value = 0.004;
        limiter.release.value = 0.06;

        const master = offline.createGain();
        master.gain.value = s.volume;

        src.connect(comp);
        comp.connect(bass);
        bass.connect(vocal);
        vocal.connect(air);
        air.connect(sat);
        sat.connect(limiter);
        limiter.connect(eqL);
        offlineEqTail.connect(master);
        master.connect(offline.destination);

      } else {
        const dry = offline.createGain();
        const distNode = offline.createWaveShaper();
        distNode.oversample = 'none';
        const distGain = offline.createGain();
        const delay = offline.createDelay(1.0);
        delay.delayTime.value = 0.3;
        const feedback = offline.createGain();
        feedback.gain.value = 0.35;
        const echoGain = offline.createGain();
        const conv = offline.createConvolver();
        conv.buffer = this._createReverbImpulse(offline, 2.4, 0.68, 0.32);
        const revGain = offline.createGain();
        const master = offline.createGain();

        revGain.gain.value = (s.reverb || 0) / 100 * 0.95;
        echoGain.gain.value = (s.echo || 0) / 100 * 0.85;

        if (s.distortion > 0) {
          distNode.curve = this._makeDistortionCurve(s.distortion);
          distGain.gain.value = (s.distortion / 100) * 0.75;
          dry.gain.value = 1.0 - (s.distortion / 100) * 0.4;
        } else {
          distNode.curve = this._makeDistortionCurve(0);
          distGain.gain.value = 0.0;
          dry.gain.value = 1.0;
        }

        master.gain.value = s.volume;

        src.connect(eqL);

        delay.connect(feedback);
        feedback.connect(delay);

        offlineEqTail.connect(dry);
        dry.connect(master);

        offlineEqTail.connect(distNode);
        distNode.connect(distGain);
        distGain.connect(master);

        offlineEqTail.connect(delay);
        delay.connect(echoGain);
        echoGain.connect(master);

        offlineEqTail.connect(conv);
        conv.connect(revGain);
        revGain.connect(master);

        master.connect(offline.destination);
      }

      src.start(0);
      return offline.startRendering();
    }

    audioBufferToWav(buffer) {
      const numChannels = buffer.numberOfChannels;
      const sampleRate = buffer.sampleRate;
      const bitDepth = 16;

      const channels = [];
      for (let i = 0; i < numChannels; i++) {
        channels.push(buffer.getChannelData(i));
      }

      const length = channels[0].length;
      const bytesPerSample = bitDepth / 8;
      const blockAlign = numChannels * bytesPerSample;
      const dataSize = length * blockAlign;
      const headerSize = 44;
      const totalSize = headerSize + dataSize;

      const arrayBuffer = new ArrayBuffer(totalSize);
      const view = new DataView(arrayBuffer);

      const writeString = (offset, str) => {
        for (let i = 0; i < str.length; i++) {
          view.setUint8(offset + i, str.charCodeAt(i));
        }
      };

      writeString(0, 'RIFF');
      view.setUint32(4, totalSize - 8, true);
      writeString(8, 'WAVE');

      writeString(12, 'fmt ');
      view.setUint32(16, 16, true);
      view.setUint16(20, 1, true);
      view.setUint16(22, numChannels, true);
      view.setUint32(24, sampleRate, true);
      view.setUint32(28, sampleRate * blockAlign, true);
      view.setUint16(32, blockAlign, true);
      view.setUint16(34, bitDepth, true);

      writeString(36, 'data');
      view.setUint32(40, dataSize, true);

      let offset = 44;
      for (let i = 0; i < length; i++) {
        for (let ch = 0; ch < numChannels; ch++) {
          const sample = Math.max(-1, Math.min(1, channels[ch][i]));
          view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
          offset += 2;
        }
      }

      return new Blob([arrayBuffer], { type: 'audio/wav' });
    }
  }

  global.RiffAudioEngine = RiffAudioEngine;

})(typeof window !== 'undefined' ? window : globalThis);

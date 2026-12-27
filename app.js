const BOT_OR_UNKNOWN = new Set(["meta ai", "unknown"]);
const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const AVATAR_COLORS = ["#FFD400", "#12B5FF", "#FF4F9A", "#00B884", "#FF7A00", "#C9B3FF"];

/* =========================================================
   SLIDE ORDER — every slide has a theme, a transition word and a transition style
   ========================================================= */
const SLIDE_META = [
  { id: "cover",    bg: "#FFD400", p2: "#FFE659", pat: "rays",   word: "2026!",        fx: "wipe" },
  { id: "cast",     bg: "#7A35FF", p2: "#9357FF", pat: "stripe", word: "THE CAST!",    fx: "boom" },
  { id: "castMsgs", bg: "#12B5FF", p2: "#47C6FF", pat: "rays",   word: "QUOTES!",      fx: "shutter" },
  { id: "numbers",  bg: "#2B4BFF", p2: "#4463FF", pat: "rays",   word: "NUMBERS!",     fx: "glitch" },
  { id: "streak",   bg: "#FF7A00", p2: "#FF942E", pat: "rays",   word: "STREAK!",      fx: "shutter" },
  { id: "rhythm",   bg: "#FF2D3F", p2: "#FF4B58", pat: "rays",   word: "RHYTHM!",      fx: "wipe" },
  { id: "silence",  bg: "#00B884", p2: "#16CE9A", pat: "rays",   word: "SHHH...",      fx: "iris" },
  { id: "night",    bg: "#1B2A8F", p2: "#24359F", pat: "stars",  word: "NIGHT OWL!",   fx: "iris" },
  { id: "early",    bg: "#FF7A00", p2: "#FFA033", pat: "rays",   word: "WAKE UP!",     fx: "boom" },
  { id: "speed",    bg: "#12B5FF", p2: "#47C6FF", pat: "stripe", word: "ZOOM!",        fx: "glitch" },
  { id: "word",     bg: "#FF4F9A", p2: "#FF74B0", pat: "stripe", word: "THE WORD!",    fx: "boom" },
  { id: "sig",      bg: "#00B884", p2: "#1BD19E", pat: "rays",   word: "CATCHPHRASE!", fx: "shutter" },
  { id: "topics",   bg: "#2B4BFF", p2: "#4A67FF", pat: "rays",   word: "TOPICS!",      fx: "wipe" },
  { id: "girls",    bg: "#FF4F9A", p2: "#FF74B0", pat: "rays",   word: "THE GIRLS 💅", fx: "boom" },
  { id: "lover",    bg: "#FF2D3F", p2: "#FF5262", pat: "stripe", word: "LOVER BOY ❤", fx: "iris" },
  { id: "comedian", bg: "#FFD400", p2: "#FFE659", pat: "rays",   word: "HAHAHA!",      fx: "glitch" },
  { id: "vibes",    bg: "#00B884", p2: "#1BD19E", pat: "rays",   word: "PURE VIBES!",  fx: "boom" },
  { id: "fame",     bg: "#12B5FF", p2: "#47C6FF", pat: "rays",   word: "HALL OF FAME", fx: "shutter" },
  { id: "shame",    bg: "#0D0A14", p2: "#2A2238", pat: "stripe", word: "SHAME!!",      fx: "boom" },
  { id: "novelist", bg: "#7A35FF", p2: "#965CFF", pat: "rays",   word: "ESSAYS!",      fx: "wipe" },
  { id: "ignored",  bg: "#00B884", p2: "#1BD19E", pat: "stripe", word: "SEEN ✓✓",      fx: "iris" },
  { id: "money",    bg: "#00B884", p2: "#16CE9A", pat: "rays",   word: "CASH!",        fx: "glitch" },
  { id: "beggar",   bg: "#FFD400", p2: "#FFE659", pat: "stripe", word: "SEND MOMO!",   fx: "boom" },
  { id: "advisor",  bg: "#2B4BFF", p2: "#4A67FF", pat: "rays",   word: "WISDOM!",      fx: "shutter" },
  { id: "threats",  bg: "#FF2D3F", p2: "#FF5262", pat: "rays",   word: "DANGER!",      fx: "boom", shake: true },
  { id: "alleg",    bg: "#7A35FF", p2: "#FF4F9A", pat: "stripe", word: "PAUSE?! 🤨",   fx: "glitch" },
  { id: "duo",      bg: "#FF4F9A", p2: "#FF74B0", pat: "stripe", word: "THE DUO!",     fx: "wipe" },
  { id: "wanted",   bg: "#FF7A00", p2: "#FFA033", pat: "stripe", word: "WANTED!",      fx: "glitch" },
  { id: "finale",   bg: "#FFD400", p2: "#FFE659", pat: "rays",   word: "FINALE!",      fx: "boom", shake: true },
];

/* =========================================================
   AUDIO ENGINE — 124 BPM AMAPIANO / AFRO-BOUNCE LOG-DRUM BEAT
   (Always on after first tap — or drop any `beat.mp3` in folder!)
   ========================================================= */
class HipBeatEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.isPlaying = false;
    this.timer = null;
    this.step = 0;
    this.bpm = 124;
    this.noiseBuffer = null;
    this.mp3Audio = null;
    this.usingMp3 = false;
  }

  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.72;
      this.master.connect(this.ctx.destination);

      const bufferSize = this.ctx.sampleRate * 0.5;
      this.noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
  }

  kick(t) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(135, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.08);
    g.gain.setValueAtTime(0.85, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.24);
    document.body.classList.add("beat-pulse");
    setTimeout(() => document.body.classList.remove("beat-pulse"), 90);
  }

  logDrum(t, freq) {
    const carrier = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    const gain = this.ctx.createGain();
    carrier.type = "sine";
    carrier.frequency.setValueAtTime(freq * 1.9, t);
    carrier.frequency.exponentialRampToValueAtTime(freq, t + 0.045);
    mod.type = "sine";
    mod.frequency.setValueAtTime(freq * 2, t);
    modGain.gain.setValueAtTime(freq * 2.2, t);
    modGain.gain.exponentialRampToValueAtTime(1, t + 0.06);
    gain.gain.setValueAtTime(0.65, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    mod.connect(modGain).connect(carrier.frequency);
    carrier.connect(gain).connect(this.master);
    carrier.start(t);
    mod.start(t);
    carrier.stop(t + 0.28);
    mod.stop(t + 0.28);
  }

  rim(t, vol = 0.32) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(480, t);
    osc.frequency.exponentialRampToValueAtTime(190, t + 0.035);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.06);
  }

  shaker(t, accent = false) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(6800, t);
    bp.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(accent ? 0.14 : 0.06, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    src.connect(bp).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + 0.05);
  }

  epChord(t, freqs) {
    freqs.forEach((f) => {
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, t);
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(1400, t);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(lp).connect(g).connect(this.master);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  playTick() {
    const t = this.ctx.currentTime + 0.015;
    const s = this.step % 16;
    const bar = Math.floor(this.step / 16) % 4;

    if (s % 4 === 0) this.kick(t);
    if (s === 3 || s === 6 || s === 11 || s === 14) this.rim(t);
    this.shaker(t, s % 4 === 2);

    const logPatterns = [
      { 0: 73.42, 3: 73.42, 6: 98.0, 10: 87.31, 13: 73.42, 15: 110.0 },
      { 0: 65.41, 3: 65.41, 6: 87.31, 10: 98.0, 14: 87.31 },
      { 0: 58.27, 3: 73.42, 6: 87.31, 10: 73.42, 12: 65.41, 15: 73.42 },
      { 0: 65.41, 3: 73.42, 6: 98.0, 9: 110.0, 11: 98.0, 14: 87.31 },
    ];
    const logNote = logPatterns[bar][s];
    if (logNote) this.logDrum(t, logNote);

    const chords = [
      [293.66, 349.23, 440.0, 523.25],
      [261.63, 329.63, 392.0, 493.88],
      [233.08, 293.66, 349.23, 440.0],
      [261.63, 329.63, 392.0, 440.0],
    ];
    if (s === 0 || s === 10) this.epChord(t, chords[bar]);

    this.step++;
  }

  start() {
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.init();
    const stepMs = (60 / this.bpm / 4) * 1000;
    this.playTick();
    this.timer = setInterval(() => this.playTick(), stepMs);
  }

  ready() {
    return this.isPlaying && this.ctx;
  }

  sfxPop() {
    if (!this.ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(880, t + 0.06);
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  sfxTick(pitch = 1) {
    if (!this.ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(1300 * pitch, t);
    g.gain.setValueAtTime(0.045, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.025);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.03);
  }

  sfxMessage() {
    if (!this.ready()) return;
    const t = this.ctx.currentTime;
    [880, 1320].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, t + i * 0.07);
      g.gain.setValueAtTime(0.07, t + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.12);
      osc.connect(g).connect(this.master);
      osc.start(t + i * 0.07);
      osc.stop(t + i * 0.07 + 0.13);
    });
  }

  sfxWhoosh() {
    if (!this.ready()) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 0.9;
    bp.frequency.setValueAtTime(400, t);
    bp.frequency.exponentialRampToValueAtTime(5000, t + 0.3);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
    src.connect(bp).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + 0.36);
  }

  sfxBoom() {
    if (!this.ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(170, t);
    osc.frequency.exponentialRampToValueAtTime(36, t + 0.22);
    g.gain.setValueAtTime(0.45, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.32);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(2400, t);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.25, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    src.connect(lp).connect(ng).connect(this.master);
    src.start(t);
    src.stop(t + 0.22);
  }

  sfxWhoop() {
    this.init();
    const t = this.ctx.currentTime;
    // Rising hype siren/whoop sweep + punchy sub drop
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(170, t);
    osc.frequency.exponentialRampToValueAtTime(980, t + 0.34);
    osc.frequency.exponentialRampToValueAtTime(260, t + 0.44);
    g.gain.setValueAtTime(0.01, t);
    g.gain.linearRampToValueAtTime(0.32, t + 0.14);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.46);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.48);
  }

  sfxFanfare() {
    if (!this.ctx) this.init();
    const t = this.ctx.currentTime;
    [293.66, 369.99, 440.0, 587.33, 739.99].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t + idx * 0.07);
      g.gain.setValueAtTime(0.15, t + idx * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.07 + 0.6);
      osc.connect(g).connect(this.master);
      osc.start(t + idx * 0.07);
      osc.stop(t + idx * 0.07 + 0.65);
    });
  }
}

const beat = new HipBeatEngine();
function ensureBeatStarted() {
  beat.start();
  document.removeEventListener("pointerdown", ensureBeatStarted);
  document.removeEventListener("keydown", ensureBeatStarted);
}
document.addEventListener("pointerdown", ensureBeatStarted);
document.addEventListener("keydown", ensureBeatStarted);

/* =========================================================
   ANIMATED COMIC SVG MASCOTS
   ========================================================= */
const svgWrap = (inner) => `<div class="cartoon-stage"><svg class="cartoon-svg" viewBox="0 0 120 120" fill="none">${inner}</svg></div>`;

const CARTOONS = {
  boombox: svgWrap(`
    <g class="c-note" fill="#0D0A14" font-size="20" font-weight="900"><text x="12" y="28">♪</text><text x="92" y="24">♫</text></g>
    <g class="c-bounce">
      <path d="M36 42V30C36 25 40 22 45 22H75C80 22 84 25 84 30V42" stroke="#0D0A14" stroke-width="7" stroke-linecap="round"/>
      <rect x="14" y="40" width="92" height="54" rx="10" fill="#FF2D3F" stroke="#0D0A14" stroke-width="5"/>
      <circle cx="38" cy="67" r="16" fill="#0D0A14" stroke="#FFF" stroke-width="3.5"/><circle cx="38" cy="67" r="6" fill="#FFD400" class="c-pulse"/>
      <circle cx="82" cy="67" r="16" fill="#0D0A14" stroke="#FFF" stroke-width="3.5"/><circle cx="82" cy="67" r="6" fill="#12B5FF" class="c-pulse"/>
      <rect x="52" y="49" width="16" height="9" fill="#FFD400" stroke="#0D0A14" stroke-width="2.5"/>
    </g>`),
  sleeping: svgWrap(`
    <text x="74" y="34" fill="#0D0A14" font-family="Dela Gothic One" font-size="16" class="c-zzz-1">Z</text>
    <text x="88" y="22" fill="#0D0A14" font-family="Dela Gothic One" font-size="12" class="c-zzz-2">z</text>
    <text x="97" y="14" fill="#0D0A14" font-family="Dela Gothic One" font-size="10" class="c-zzz-3">z</text>
    <g class="c-float">
      <path d="M30 88C30 52 40 34 60 34C80 34 90 52 90 88L80 80L70 88L60 80L50 88L40 80L30 88Z" fill="#FFFFFF" stroke="#0D0A14" stroke-width="5"/>
      <path d="M44 58Q49 63 54 58" stroke="#0D0A14" stroke-width="4" stroke-linecap="round"/>
      <path d="M66 58Q71 63 76 58" stroke="#0D0A14" stroke-width="4" stroke-linecap="round"/>
      <circle cx="60" cy="70" r="4.5" fill="#FF2D3F"/>
    </g>`),
  owl: svgWrap(`
    <path d="M94 38A14 14 0 1 1 80 24A10 10 0 1 0 94 38Z" fill="#FFD400" stroke="#0D0A14" stroke-width="3"/>
    <g class="c-float">
      <ellipse cx="60" cy="68" rx="30" ry="34" fill="#7A35FF" stroke="#0D0A14" stroke-width="5"/>
      <ellipse cx="60" cy="77" rx="18" ry="18" fill="#FFF7DC"/>
      <g class="c-blink">
        <circle cx="48" cy="58" r="11" fill="#fff" stroke="#0D0A14" stroke-width="3.5"/><circle cx="72" cy="58" r="11" fill="#fff" stroke="#0D0A14" stroke-width="3.5"/>
        <circle cx="49" cy="58" r="5" fill="#0D0A14"/><circle cx="71" cy="58" r="5" fill="#0D0A14"/>
      </g>
      <polygon points="60,64 53,73 67,73" fill="#FFD400" stroke="#0D0A14" stroke-width="3"/>
    </g>`),
  sunrise: svgWrap(`
    <g class="c-spin" stroke="#0D0A14" stroke-width="6" stroke-linecap="round">
      <line x1="60" y1="8" x2="60" y2="20"/><line x1="60" y1="100" x2="60" y2="112"/><line x1="8" y1="60" x2="20" y2="60"/><line x1="100" y1="60" x2="112" y2="60"/>
      <line x1="23" y1="23" x2="32" y2="32"/><line x1="88" y1="88" x2="97" y2="97"/><line x1="97" y1="23" x2="88" y2="32"/><line x1="32" y1="88" x2="23" y2="97"/>
    </g>
    <g class="c-bounce">
      <circle cx="60" cy="60" r="28" fill="#FFD400" stroke="#0D0A14" stroke-width="5"/>
      <rect x="40" y="50" width="16" height="10" fill="#0D0A14"/><rect x="64" y="50" width="16" height="10" fill="#0D0A14"/>
      <line x1="56" y1="54" x2="64" y2="54" stroke="#0D0A14" stroke-width="3.5"/>
      <path d="M50 69Q60 78 70 69" stroke="#0D0A14" stroke-width="4" stroke-linecap="round"/>
    </g>`),
  bolt: svgWrap(`
    <g class="c-shake">
      <polygon points="66,6 26,66 54,66 44,114 94,46 64,46 78,6" fill="#FFD400" stroke="#0D0A14" stroke-width="5" stroke-linejoin="round"/>
    </g>
    <g stroke="#0D0A14" stroke-width="4" stroke-linecap="round" class="c-pulse">
      <line x1="10" y1="40" x2="22" y2="40"/><line x1="6" y1="56" x2="20" y2="56"/><line x1="100" y1="78" x2="114" y2="78"/><line x1="98" y1="94" x2="110" y2="94"/>
    </g>`),
  typing: svgWrap(`
    <g class="c-note">
      <rect x="74" y="12" width="34" height="20" rx="8" fill="#FFD400" stroke="#0D0A14" stroke-width="3.5"/>
      <circle cx="84" cy="22" r="2.3" fill="#0D0A14"/><circle cx="91" cy="22" r="2.3" fill="#0D0A14"/><circle cx="98" cy="22" r="2.3" fill="#0D0A14"/>
    </g>
    <g class="c-bounce">
      <rect x="34" y="24" width="52" height="80" rx="10" fill="#FFF" stroke="#0D0A14" stroke-width="5"/>
      <rect x="42" y="34" width="36" height="54" fill="#0D0A14"/>
      <rect x="46" y="42" width="26" height="6" fill="#FFD400"/><rect x="46" y="52" width="28" height="6" fill="#12B5FF"/>
      <rect x="46" y="62" width="22" height="6" fill="#FF2D3F"/><rect x="46" y="72" width="28" height="6" fill="#00B884"/>
    </g>`),
  seen: svgWrap(`
    <g class="c-float">
      <rect x="14" y="30" width="92" height="54" rx="14" fill="#FFF" stroke="#0D0A14" stroke-width="5"/>
      <path d="M35 57L45 67L63 47" stroke="#12B5FF" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M53 57L63 67L81 47" stroke="#12B5FF" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
    </g>`),
  advisor: svgWrap(`
    <g class="c-pulse">
      <circle cx="60" cy="48" r="26" fill="#FFD400" stroke="#0D0A14" stroke-width="5"/>
      <path d="M49 72H71L67 88H53L49 72Z" fill="#FFF" stroke="#0D0A14" stroke-width="4.5"/>
      <line x1="53" y1="95" x2="67" y2="95" stroke="#0D0A14" stroke-width="5" stroke-linecap="round"/>
      <path d="M51 48Q60 36 69 48" stroke="#0D0A14" stroke-width="4" stroke-linecap="round"/>
    </g>`),
  menace: svgWrap(`
    <g class="c-shake">
      <polygon points="60,8 72,30 96,22 86,46 110,58 86,70 96,94 72,86 60,110 48,86 24,94 34,70 10,58 34,46 24,22 48,30" fill="#FFD400" stroke="#0D0A14" stroke-width="5"/>
      <circle cx="60" cy="59" r="24" fill="#FFF" stroke="#0D0A14" stroke-width="4.5"/>
      <line x1="46" y1="49" x2="56" y2="55" stroke="#0D0A14" stroke-width="4.5" stroke-linecap="round"/>
      <line x1="74" y1="49" x2="64" y2="55" stroke="#0D0A14" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="51" cy="59" r="3.5" fill="#0D0A14"/><circle cx="69" cy="59" r="3.5" fill="#0D0A14"/>
      <path d="M49 72Q60 64 71 72" stroke="#FF2D3F" stroke-width="4.5" stroke-linecap="round"/>
    </g>`),
  heart: svgWrap(`
    <g class="c-pulse">
      <path d="M60 104C60 104 14 76 14 44C14 28 26 18 40 18C50 18 57 24 60 32C63 24 70 18 80 18C94 18 106 28 106 44C106 76 60 104 60 104Z" fill="#FF2D3F" stroke="#0D0A14" stroke-width="5"/>
      <path d="M34 40Q36 30 46 30" stroke="#FFF" stroke-width="5" stroke-linecap="round"/>
    </g>
    <g class="c-note" fill="#FF4F9A" stroke="#0D0A14" stroke-width="2"><path d="M98 14C98 14 88 8 88 2C88-1 90-3 93-3C95-3 97-1 98 1C99-1 101-3 103-3C106-3 108-1 108 2C108 8 98 14 98 14Z" transform="translate(0 14)"/></g>`),
  heartEyes: svgWrap(`
    <g class="c-bounce">
      <circle cx="60" cy="62" r="40" fill="#FFD400" stroke="#0D0A14" stroke-width="5"/>
      <path d="M44 56C44 56 32 48 32 40C32 36 35 33 38 33C41 33 43 35 44 37C45 35 47 33 50 33C53 33 56 36 56 40C56 48 44 56 44 56Z" fill="#FF2D3F" stroke="#0D0A14" stroke-width="2.5" class="c-pulse"/>
      <path d="M76 56C76 56 64 48 64 40C64 36 67 33 70 33C73 33 75 35 76 37C77 35 79 33 82 33C85 33 88 36 88 40C88 48 76 56 76 56Z" fill="#FF2D3F" stroke="#0D0A14" stroke-width="2.5" class="c-pulse"/>
      <path d="M40 72Q60 94 80 72Z" fill="#0D0A14"/>
    </g>`),
  laugh: svgWrap(`
    <g class="c-shake">
      <circle cx="60" cy="60" r="42" fill="#FFD400" stroke="#0D0A14" stroke-width="5"/>
      <path d="M36 48L48 54L36 58" stroke="#0D0A14" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M84 48L72 54L84 58" stroke="#0D0A14" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M34 68Q60 104 86 68Z" fill="#0D0A14"/><path d="M46 84Q60 92 74 84" stroke="#FF2D3F" stroke-width="6" stroke-linecap="round"/>
      <path d="M24 58Q16 70 22 80" stroke="#12B5FF" stroke-width="6" stroke-linecap="round"/>
      <path d="M96 58Q104 70 98 80" stroke="#12B5FF" stroke-width="6" stroke-linecap="round"/>
    </g>`),
  trophy: svgWrap(`
    <g class="c-bounce">
      <path d="M36 20H84V44C84 60 74 70 60 70C46 70 36 60 36 44V20Z" fill="#FFD400" stroke="#0D0A14" stroke-width="5"/>
      <path d="M36 28H20C20 44 28 50 38 50" stroke="#0D0A14" stroke-width="5"/><path d="M84 28H100C100 44 92 50 82 50" stroke="#0D0A14" stroke-width="5"/>
      <rect x="52" y="70" width="16" height="16" fill="#FFD400" stroke="#0D0A14" stroke-width="4"/>
      <rect x="36" y="86" width="48" height="14" fill="#FF2D3F" stroke="#0D0A14" stroke-width="5"/>
      <text x="60" y="52" text-anchor="middle" font-family="Dela Gothic One" font-size="22" fill="#0D0A14">1</text>
    </g>`),
  shame: svgWrap(`
    <g class="c-float">
      <circle cx="60" cy="60" r="40" fill="#FFB3BA" stroke="#0D0A14" stroke-width="5"/>
      <ellipse cx="40" cy="70" rx="9" ry="5" fill="#FF2D3F" opacity="0.7"/><ellipse cx="80" cy="70" rx="9" ry="5" fill="#FF2D3F" opacity="0.7"/>
      <path d="M44 54Q48 50 52 54" stroke="#0D0A14" stroke-width="4" stroke-linecap="round"/>
      <path d="M68 54Q72 50 76 54" stroke="#0D0A14" stroke-width="4" stroke-linecap="round"/>
      <path d="M50 80Q60 74 70 80" stroke="#0D0A14" stroke-width="4" stroke-linecap="round"/>
      <path d="M18 74C18 60 28 54 36 60L40 92C30 96 18 88 18 74Z" fill="#FFF" stroke="#0D0A14" stroke-width="4" class="c-shake"/>
      <path d="M102 74C102 60 92 54 84 60L80 92C90 96 102 88 102 74Z" fill="#FFF" stroke="#0D0A14" stroke-width="4" class="c-shake"/>
    </g>
    <text x="96" y="26" font-family="Dela Gothic One" font-size="18" fill="#FFFFFF" stroke="#0D0A14" stroke-width="1" class="c-zzz-1">!!</text>`),
  money: svgWrap(`
    <g class="c-bounce">
      <path d="M44 30L38 16H82L76 30" fill="#00B884" stroke="#0D0A14" stroke-width="5" stroke-linejoin="round"/>
      <path d="M44 30C22 44 16 66 20 82C24 98 40 106 60 106C80 106 96 98 100 82C104 66 98 44 76 30Z" fill="#00B884" stroke="#0D0A14" stroke-width="5"/>
      <text x="60" y="84" text-anchor="middle" font-family="Dela Gothic One" font-size="36" fill="#FFD400" stroke="#0D0A14" stroke-width="2">₵</text>
    </g>
    <g class="c-note"><rect x="88" y="8" width="26" height="14" fill="#7CF29A" stroke="#0D0A14" stroke-width="3" transform="rotate(14 100 15)"/></g>`),
  crown: svgWrap(`
    <g class="c-bounce">
      <polygon points="18,84 26,38 48,60 60,26 72,60 94,38 102,84" fill="#FFF" stroke="#0D0A14" stroke-width="5" stroke-linejoin="round"/>
      <rect x="18" y="84" width="84" height="15" fill="#FF2D3F" stroke="#0D0A14" stroke-width="5"/>
      <circle cx="60" cy="24" r="6.5" fill="#FF2D3F" stroke="#0D0A14" stroke-width="3.5"/>
      <circle cx="26" cy="36" r="5.5" fill="#12B5FF" stroke="#0D0A14" stroke-width="3.5"/>
      <circle cx="94" cy="36" r="5.5" fill="#00B884" stroke="#0D0A14" stroke-width="3.5"/>
    </g>`),
};

/* =========================================================
   STATE & DOM
   ========================================================= */
let stats = null;
let slides = [];
let currentSlide = 0;
let finaleRevealed = false;
let selectedQuoteMember = "ALL";
let spinToken = 0;
let transitioning = false;

const stageEl = document.getElementById("stage");
const slideBgEl = document.getElementById("slideBg");
const wipeEl = document.getElementById("wipe");
const shutterEl = document.getElementById("shutter");
const fxBurstEl = document.getElementById("fxBurst");
const burstWordEl = document.getElementById("burstWord");
const burstShardsEl = document.getElementById("burstShards");
const irisEl = document.getElementById("iris");
const glitchEl = document.getElementById("glitch");
const glitchWordEl = document.getElementById("glitchWord");
const viewport = document.getElementById("slidesViewport");
const progressTrack = document.getElementById("progressTrack");
const slideCounter = document.getElementById("slideCounter");
const tapLeftEl = document.getElementById("tapLeft");
const tapRightEl = document.getElementById("tapRight");
const toastEl = document.getElementById("toast");

/* =========================================================
   HELPERS
   ========================================================= */
const fmt = (n) => Number(n || 0).toLocaleString();
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function bounceWords(text) {
  const dirs = [[-46, -18, -14], [48, -14, 12], [-34, 32, -10], [38, 28, 10], [0, -40, 8]];
  return String(text)
    .split(" ")
    .map((w, i) => {
      const [wx, wy, wr] = dirs[i % dirs.length];
      return `<span class="kw-word" style="--wi:${i};--wx:${wx}px;--wy:${wy}px;--wr:${wr}deg">${esc(w)}</span>`;
    })
    .join("");
}

function fmtHour(h) {
  const period = h >= 12 ? "PM" : "AM";
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr}:00 ${period}`;
}

function fmtDate(iso) {
  const [y, m, d] = iso.split("T")[0].split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function fmtSecs(s) {
  if (s == null) return "—";
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${s % 60}s`;
}

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  setTimeout(() => toastEl.classList.remove("show"), 2300);
}

function getHumans(data) {
  return data.leaderboard.filter((m) => !BOT_OR_UNKNOWN.has(m.name.toLowerCase()));
}

const perK = (m, key) => (m[key] / Math.max(1, m.messages)) * 1000;

function getInitials(name) {
  const clean = name.replace(/[^a-zA-Z0-9\s]/g, "").trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (clean.slice(0, 2) || name.slice(0, 2)).toUpperCase();
}

function rankBars(items, valueFn, labelFn, barCls = "") {
  const maxVal = Math.max(...items.map(valueFn), 0.0001);
  const medals = ["👑", "🥈", "🥉"];
  return items
    .map((item, i) => {
      const pct = Math.max(10, Math.round((valueFn(item) / maxVal) * 100));
      return `
        <div class="rank-row ${i === 0 ? "first" : ""}">
          <div class="rank-top">
            <span class="rank-name">${medals[i] || `#${i + 1}`} ${esc(item.name)}</span>
            <span class="rank-val">${labelFn(item)}</span>
          </div>
          <div class="bar-track"><div class="bar-fill ${barCls}" data-width="${pct}%"></div></div>
        </div>`;
    })
    .join("");
}

/** Slot-machine name shuffle that lands on the winner */
function roulette(winner, pool, label = "SHUFFLING THE SQUAD...", dur = 2100) {
  const names = [...new Set(pool)];
  return `
    <div class="roulette pop" style="--d:1" data-winner="${esc(winner)}" data-pool="${esc(JSON.stringify(names))}" data-dur="${dur}">
      <div class="speed-lines"></div>
      <div class="roulette-label">${esc(label)}</div>
      <div class="roulette-window">
        <span class="roulette-arrow l"></span><span class="roulette-arrow r"></span>
        <div class="roulette-name">???</div>
      </div>
      <div class="roulette-hint">tap to skip</div>
    </div>`;
}

function chatThread(quotes, cls = "") {
  return `
    <div class="chat-thread ${cls}">
      ${quotes
        .map(
          (q) => `
        <div class="chat-msg">
          <div class="dots"><b></b><b></b><b></b></div>
          <div class="who">${esc(q.sender)}</div>
          <div class="txt">${esc(q.text)}</div>
          <div class="meta"><span>${fmtDate(q.date)}</span><span>✓✓</span></div>
          ${q.laughs ? `<span class="laugh-badge">😂 ×${q.laughs}</span>` : ""}
        </div>`
        )
        .join("")}
    </div>`;
}

function getCastRole(m, humans) {
  const top = (fn) => [...humans].sort((a, b) => fn(b) - fn(a))[0].name;
  if (m.name === top((x) => perK(x, "loveScore"))) return "Lover Boy ❤️";
  if (m.name === top((x) => perK(x, "laughsCaused"))) return "The Comedian 🤡";
  if (m.name === top((x) => x.threatScore)) return "Menace 🚨";
  if (m.name === top((x) => perK(x, "moneyScore"))) return "Money Talker 💸";
  if (m.name === top((x) => perK(x, "laughsSent"))) return "Laugh Track 😂";
  if (m.name === top((x) => x.nightOwl)) return "Night Owl 🦉";
  return "Core Legend 🔥";
}

/* =========================================================
   EFFECTS: shake, confetti, mini bursts
   ========================================================= */
function triggerShake() {
  stageEl.classList.remove("shake");
  void stageEl.offsetWidth;
  stageEl.classList.add("shake");
}

function fireConfetti(originX, originY, count = 150) {
  const canvas = document.getElementById("confettiCanvas");
  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const ox = originX ?? canvas.width / 2;
  const oy = originY ?? canvas.height * 0.45;
  const colors = ["#FFD400", "#FF2D3F", "#12B5FF", "#00B884", "#7A35FF", "#FF4F9A"];
  const pieces = Array.from({ length: count }, () => ({
    x: ox + (Math.random() - 0.5) * 60,
    y: oy,
    vx: (Math.random() - 0.5) * 16,
    vy: -Math.random() * 15 - 4,
    size: Math.random() * 9 + 5,
    color: colors[Math.floor(Math.random() * colors.length)],
    rot: Math.random() * 360,
    vrot: (Math.random() - 0.5) * 15,
    life: 1,
  }));
  function frame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    for (const p of pieces) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.34; p.rot += p.vrot; p.life -= 0.012;
      if (p.life > 0) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = "#0D0A14";
        ctx.lineWidth = 1.5;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.strokeRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.restore();
      }
    }
    if (alive) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  requestAnimationFrame(frame);
}

function miniBurst(el) {
  const colors = ["#FFD400", "#FF2D3F", "#12B5FF", "#00B884", "#FFFFFF", "#FF4F9A"];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const d = 70 + Math.random() * 70;
    const s = document.createElement("span");
    s.className = "mini-shard";
    s.style.background = colors[i % colors.length];
    s.style.setProperty("--sx", `${Math.round(Math.cos(a) * d * 1.6)}px`);
    s.style.setProperty("--sy", `${Math.round(Math.sin(a) * d)}px`);
    s.style.setProperty("--sr", `${Math.round((Math.random() - 0.5) * 400)}deg`);
    el.appendChild(s);
    setTimeout(() => s.remove(), 700);
  }
  const r = el.getBoundingClientRect();
  fireConfetti(r.left + r.width / 2, r.top + r.height / 2, 60);
}

/* =========================================================
   TRANSITIONS: wipe, shutter, explosion, iris, glitch
   ========================================================= */
function replay(el) {
  el.classList.remove("go");
  void el.offsetWidth;
  el.classList.add("go");
}

function fxWipe(mid) { replay(wipeEl); beat.sfxWhoosh(); setTimeout(mid, 200); }
function fxShutter(mid) { replay(shutterEl); beat.sfxWhoosh(); setTimeout(() => { beat.sfxBoom(); mid(); }, 230); }
function fxIris(mid) { replay(irisEl); beat.sfxWhoosh(); setTimeout(mid, 300); setTimeout(() => irisEl.classList.remove("go"), 650); }
function fxGlitch(label, mid) {
  glitchWordEl.textContent = label;
  replay(glitchEl);
  for (let i = 0; i < 5; i++) setTimeout(() => beat.sfxTick(0.6 + Math.random()), i * 60);
  setTimeout(mid, 260);
  setTimeout(() => glitchEl.classList.remove("go"), 640);
}

function fxBoom(label, mid) {
  burstWordEl.innerHTML = [...label]
    .map((ch, i) => {
      const angle = (i / Math.max(1, label.length)) * Math.PI * 2 + 0.6;
      const dist = 95 + (i % 3) * 35;
      const bx = Math.round(Math.cos(angle) * dist);
      const by = Math.round(Math.sin(angle) * dist);
      const br = Math.round((i % 2 === 0 ? -1 : 1) * (18 + ((i * 7) % 25)));
      return `<span class="bl" style="--bi:${i};--bx:${bx}px;--by:${by}px;--br:${br}deg">${ch === " " ? "&nbsp;" : esc(ch)}</span>`;
    })
    .join("");
  const colors = ["#FFD400", "#FF2D3F", "#12B5FF", "#00B884", "#FFFFFF", "#FF4F9A"];
  burstShardsEl.innerHTML = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    const d = 140 + Math.random() * 140;
    return `<span class="shard" style="--sx:${Math.round(Math.cos(a) * d)}px;--sy:${Math.round(Math.sin(a) * d)}px;--sr:${Math.round((Math.random() - 0.5) * 380)}deg;background:${colors[i % colors.length]};"></span>`;
  }).join("");
  replay(fxBurstEl);
  beat.sfxBoom();
  triggerShake();
  setTimeout(mid, 230);
  setTimeout(() => fxBurstEl.classList.remove("go"), 680);
}

function runTransition(targetIdx, mid) {
  const meta = SLIDE_META[targetIdx];
  const label = meta?.word || "NEXT!";
  switch (meta?.fx) {
    case "boom": return fxBoom(label, mid);
    case "shutter": return fxShutter(mid);
    case "iris": return fxIris(mid);
    case "glitch": return fxGlitch(label, mid);
    default: return fxWipe(mid);
  }
}

/* =========================================================
   POST-RENDER: roulette spin -> reveal -> bars & chat
   ========================================================= */
function runRoulette(slideEl) {
  const r = slideEl.querySelector(".roulette");
  if (!r) {
    slideEl.classList.add("revealed");
    onRevealed(slideEl);
    return;
  }
  const token = ++spinToken;
  const pool = JSON.parse(r.dataset.pool);
  const winner = r.dataset.winner;
  const dur = Number(r.dataset.dur) || 2100;
  const nameEl = r.querySelector(".roulette-name");
  let elapsed = 0;
  let delay = 45;
  let idx = Math.floor(Math.random() * pool.length);
  let done = false;

  const land = () => {
    if (done || token !== spinToken) return;
    done = true;
    nameEl.classList.remove("flip", "nearmiss");
    nameEl.textContent = winner;
    r.classList.add("landed");
    beat.sfxBoom();
    triggerShake();
    miniBurst(r);
    slideEl.classList.add("revealed");
    onRevealed(slideEl);
  };

  const nearMiss = () => {
    if (done || token !== spinToken) return;
    const decoys = pool.filter((n) => n !== winner);
    if (!decoys.length) return land();
    nameEl.textContent = decoys[Math.floor(Math.random() * decoys.length)];
    nameEl.classList.remove("flip");
    void nameEl.offsetWidth;
    nameEl.classList.add("nearmiss");
    beat.sfxTick(0.5);
    setTimeout(land, 520);
  };

  const tick = () => {
    if (done || token !== spinToken) return;
    elapsed += delay;
    if (elapsed >= dur) return nearMiss();
    idx = (idx + 1) % pool.length;
    nameEl.textContent = pool[idx];
    nameEl.classList.remove("flip");
    void nameEl.offsetWidth;
    nameEl.classList.add("flip");
    beat.sfxTick(0.8 + (idx % 3) * 0.15);
    delay = Math.min(300, delay * 1.11);
    setTimeout(tick, delay);
  };

  r.addEventListener("click", () => land());
  setTimeout(tick, 420);
}

function onRevealed(slideEl) {
  setTimeout(() => {
    slideEl.querySelectorAll(".bar-fill[data-width]").forEach((b) => (b.style.width = b.dataset.width));
    slideEl.querySelectorAll(".m-bar[data-height]").forEach((b) => (b.style.height = b.dataset.height));
    slideEl.querySelectorAll(".pod-block[data-height]").forEach((b) => (b.style.height = b.dataset.height));
  }, 160);
  playChat(slideEl);
  animateCounts(slideEl);
}

function playChat(slideEl) {
  const msgs = [...slideEl.querySelectorAll(".chat-msg")];
  if (!msgs.length) return;
  const token = spinToken;
  let t = 450;
  msgs.forEach((m) => {
    setTimeout(() => {
      if (token !== spinToken) return;
      m.classList.add("typing");
    }, t);
    t += 750;
    setTimeout(() => {
      if (token !== spinToken) return;
      m.classList.remove("typing");
      m.classList.add("sent");
      beat.sfxMessage();
    }, t);
    t += 350;
  });
}

function animateCounts(scope) {
  scope.querySelectorAll("[data-count]").forEach((el) => {
    if (el.dataset.counted) return;
    el.dataset.counted = "1";
    const target = Number(el.dataset.count);
    const start = performance.now();
    const duration = 1000;
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      el.textContent = fmt(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

/* =========================================================
   SLIDES
   ========================================================= */
function buildSlides(data) {
  const ov = data.overview;
  const humans = getHumans(data);
  const names = humans.map((h) => h.name);
  const metaAi = data.leaderboard.find((m) => m.name.toLowerCase() === "meta ai");
  const sortBy = (fn) => [...humans].sort((a, b) => fn(b) - fn(a));

  const byNight = sortBy((m) => m.nightOwl);
  const byEarly = sortBy((m) => m.earlyBird);
  const bySpeed = [...humans].filter((m) => m.replyCount >= 200 && m.avgReplySecs).sort((a, b) => a.avgReplySecs - b.avgReplySecs);
  const byLongestAvg = sortBy((m) => m.avgWords);
  const byLongestSingle = sortBy((m) => m.maxMsgWords);
  const byIgnored = sortBy((m) => m.ignored);
  const byAdvisor = sortBy((m) => m.advisorScore);
  const byThreat = sortBy((m) => m.threatScore);
  const byLove = sortBy((m) => perK(m, "loveScore"));
  const byComedy = sortBy((m) => perK(m, "laughsCaused"));
  const byLaughTrack = sortBy((m) => perK(m, "laughsSent"));
  const byMoney = sortBy((m) => perK(m, "moneyScore"));

  const peakMonth = [...data.timeline.byMonth].sort((a, b) => b.count - a.count)[0];
  const peakHour = [...data.timeline.byHour].sort((a, b) => b.count - a.count)[0];
  const peakDow = [...data.timeline.byDayOfWeek].sort((a, b) => b.count - a.count)[0];
  const maxMonthCount = Math.max(...data.timeline.byMonth.map((m) => m.count), 1);
  const novelCount = (ov.totalWords / 70000).toFixed(1);
  const wordOfYear = data.topWords[0];
  const girls = data.girls || [];
  const duo = data.topDuos?.[0];
  const wanted = (data.topMentions || []).filter((m) => names.includes(m.name))[0];

  const S = {
    cover: () => `
      <div class="slide light-bg cover-slide">
        <span class="kick red pop" style="--d:0"><span>OFFICIAL 2026 WRAPPED</span></span>
        ${CARTOONS.boombox}
        <h1 class="ol cover-name">${bounceWords(data.groupName.toUpperCase())}</h1>
        <div class="ol ol-r cover-year slam" style="--d:3">2026</div>
        <div class="card tilt-l rise" style="--d:4">
          <strong>${fmt(ov.totalMessages)} messages</strong> • ${humans.length} legends • Zero chill<br/>
          <small style="color:#54506A;">${fmtDate(data.dateRange.start)} – ${fmtDate(data.dateRange.end)}</small>
        </div>
        <button class="cta-btn pop" style="--d:5" id="startWrapBtn"><span>LET'S UNWRAP 2026 →</span></button>
      </div>`,

    cast: () => {
      const cast = [...humans].sort((a, b) => a.name.localeCompare(b.name));
      const topName = humans[0].name;
      return `
        <div class="slide">
          <span class="kick"><span>🎬 STARRING</span></span>
          <h2 class="ol slide-title">${bounceWords("The cast & their yap count.")}</h2>
          <div class="cast-grid">
            ${cast
              .map(
                (m, i) => `
              <div class="cast-card pop" style="--d:${i + 2}">
                <div class="cast-avatar" style="background:${AVATAR_COLORS[i % AVATAR_COLORS.length]}">${esc(getInitials(m.name))}</div>
                <div class="cast-name">${esc(m.name)}</div>
                ${
                  m.name === topName
                    ? `<div class="cast-count mystery">??? msgs</div>`
                    : `<div class="cast-count" data-count="${m.messages}">0</div>`
                }
                <div class="cast-tag">${getCastRole(m, humans)}</div>
              </div>`
              )
              .join("")}
          </div>
          <div class="plate">One count is hidden 👀 — <strong>revealed at the very end.</strong></div>
          ${metaAi ? `<div class="card cream tilt-r" style="font-size:0.78rem;">Special cameo: <strong>Meta AI</strong> 🤖 (${metaAi.messages} msgs — y'all really asked the AI for help)</div>` : ""}
        </div>`;
    },

    castMsgs: () => {
      const cq = data.castQuotes || {};
      const cast = [...humans].sort((a, b) => a.name.localeCompare(b.name));
      const picked =
        selectedQuoteMember === "ALL"
          ? cast.map((m) => cq[m.name]?.[0]).filter(Boolean)
          : (cq[selectedQuoteMember] || []).slice(0, 3);
      return `
        <div class="slide light-bg">
          <span class="kick"><span>💬 IN THEIR OWN WORDS</span></span>
          <h2 class="ol slide-title">${bounceWords("The cast & their iconic texts.")}</h2>
          <div class="cast-pills">
            <button class="cast-pill ${selectedQuoteMember === "ALL" ? "active" : ""}" data-qmember="ALL">ALL 6</button>
            ${cast
              .map(
                (m) =>
                  `<button class="cast-pill ${selectedQuoteMember === m.name ? "active" : ""}" data-qmember="${esc(m.name)}">${esc(m.name)}</button>`
              )
              .join("")}
          </div>
          ${chatThread(picked)}
          <div class="plate">Tap any name above to see <strong>more of their 2026 texts</strong>!</div>
        </div>`;
    },

    numbers: () => `
      <div class="slide">
        <span class="kick"><span>📊 BY THE NUMBERS</span></span>
        <h2 class="ol slide-title">${bounceWords("Y'all never put the phone down.")}</h2>
        <div class="ol ol-y hero-num slam" style="--d:2" data-count="${ov.totalMessages}">0</div>
        <div class="plate pop" style="--d:3">TOTAL MESSAGES SENT IN <strong>2026</strong></div>
        <div class="stat-grid">
          <div class="stat-card rise" style="--d:4"><div class="val" data-count="${ov.totalWords}">0</div><div class="lbl">Words (~${novelCount} novels)</div></div>
          <div class="stat-card rise" style="--d:5"><div class="val" data-count="${ov.totalMedia}">0</div><div class="lbl">Media & stickers</div></div>
          <div class="stat-card rise" style="--d:6"><div class="val">${ov.avgMessagesPerDay}</div><div class="lbl">Avg msgs / day</div></div>
          <div class="stat-card rise" style="--d:7"><div class="val">${data.dateRange.activeDays}/${data.dateRange.totalDays}</div><div class="lbl">Active days</div></div>
        </div>
        <div class="plate">Plus <strong>${fmt(ov.totalDeleted)}</strong> deleted messages we definitely noticed 👀</div>
      </div>`,

    streak: () => `
      <div class="slide">
        <span class="kick"><span>🔥 UNSTOPPABLE</span></span>
        <h2 class="ol slide-title">${bounceWords("The streak that refused to die.")}</h2>
        <div class="ol ol-y hero-num slam" style="--d:2"><span data-count="${data.streak.longest}">0</span> DAYS</div>
        <div class="card tilt-l rise" style="--d:3">
          Non-stop daily yapping from <strong>${fmtDate(data.streak.start)}</strong> to <strong>${fmtDate(data.streak.end)}</strong>.
        </div>
        <div class="bubble pop" style="--d:4">
          <span class="bubble-tag">BUSIEST DAY</span>
          <div class="ol ol-r" style="font-size:1.45rem;margin-top:4px;">${fmtDate(data.busiestDay.date)}</div>
          <div style="margin-top:4px;"><strong>${fmt(data.busiestDay.messages)} messages</strong> in 24h • MVP: <strong>${esc(data.busiestDay.topSender)}</strong></div>
        </div>
      </div>`,

    rhythm: () => {
      const pm = MONTH_LABELS[Number(peakMonth.month.split("-")[1]) - 1];
      const cols = data.timeline.byMonth
        .map((item) => {
          const mi = Number(item.month.split("-")[1]) - 1;
          const h = Math.max(10, Math.round((item.count / maxMonthCount) * 100));
          return `
            <div class="m-col" title="${MONTH_LABELS[mi]}: ${fmt(item.count)} msgs">
              <div class="m-bar-wrap"><div class="m-bar ${item.month === peakMonth.month ? "peak" : ""}" data-height="${h}%"></div></div>
              <span class="m-lbl">${MONTH_LABELS[mi][0]}</span>
            </div>`;
        })
        .join("");
      return `
        <div class="slide">
          <span class="kick"><span>⏰ GROUP RHYTHM</span></span>
          <h2 class="ol slide-title">${bounceWords(`${pm} was pure madness.`)}</h2>
          <div class="month-chart pop" style="--d:2">${cols}</div>
          <div class="stat-grid">
            <div class="stat-card rise" style="--d:3"><div class="val">${fmtHour(peakHour.hour)}</div><div class="lbl">Peak hour (${fmt(peakHour.count)})</div></div>
            <div class="stat-card rise" style="--d:4"><div class="val">${peakDow.day}</div><div class="lbl">Busiest weekday (${fmt(peakDow.count)})</div></div>
          </div>
          <div class="plate"><strong>${pm}</strong> exploded with <strong>${fmt(peakMonth.count)} messages</strong>!</div>
        </div>`;
    },

    silence: () => {
      const ls = data.longestSilence;
      return `
        <div class="slide light-bg">
          <span class="kick"><span>🦗 LONGEST SILENCE</span></span>
          <h2 class="ol slide-title">${bounceWords("The day the chat flatlined.")}</h2>
          ${CARTOONS.sleeping}
          <div class="ol ol-y hero-num slam" style="--d:2">${ls.days} DAYS</div>
          <div class="bubble pop" style="--d:3">
            <span class="bubble-tag">${ls.hours} HOURS DEAD</span>
            Last words by <strong>${esc(ls.lastSender)}</strong> (${fmtDate(ls.start)})<br/>
            Resuscitated by <strong>${esc(ls.brokenBy)}</strong> (${fmtDate(ls.end)}) ⚡
          </div>
          <div class="plate">Everybody touched grass for <strong>${ls.hours} straight hours</strong>.</div>
        </div>`;
    },

    night: () => `
      <div class="slide">
        <span class="kick"><span>🦉 NIGHT OWL</span></span>
        <h2 class="ol slide-title">${bounceWords("Who refuses to go to sleep?")}</h2>
        ${CARTOONS.owl}
        ${roulette(byNight[0].name, names, "WHO'S UP AT 3AM?")}
        <div class="reveal-after">
          <div class="plate"><strong>${fmt(byNight[0].nightOwl)} messages</strong> between 12 AM & 5 AM 💀</div>
          <div class="rank-list">${rankBars(byNight.slice(0, 3), (m) => m.nightOwl, (m) => `${fmt(m.nightOwl)} msgs`, "v")}</div>
        </div>
      </div>`,

    early: () => `
      <div class="slide light-bg">
        <span class="kick"><span>☀️ EARLY BIRD</span></span>
        <h2 class="ol slide-title">${bounceWords("Up before the sun, already texting.")}</h2>
        ${CARTOONS.sunrise}
        ${roulette(byEarly[0].name, names, "WHO WAKES UP YAPPING?")}
        <div class="reveal-after">
          <div class="plate"><strong>${fmt(byEarly[0].earlyBird)} messages</strong> between 5 AM & 9 AM</div>
          <div class="rank-list">${rankBars(byEarly.slice(0, 3), (m) => m.earlyBird, (m) => `${fmt(m.earlyBird)} msgs`, "o")}</div>
        </div>
      </div>`,

    speed: () => {
      const w = bySpeed[0] || humans[0];
      return `
        <div class="slide light-bg">
          <span class="kick"><span>⚡ SPEED DEMON</span></span>
          <h2 class="ol slide-title">${bounceWords("Replies faster than WiFi.")}</h2>
          ${CARTOONS.bolt}
          ${roulette(w.name, names, "FASTEST FINGERS IN THE CHAT...")}
          <div class="reveal-after">
            <div class="plate">Average reply time: <strong>${fmtSecs(w.avgReplySecs)}</strong> across <strong>${fmt(w.replyCount)}</strong> replies</div>
            <div class="rank-list">${rankBars(bySpeed.slice(0, 4), (m) => 1 / m.avgReplySecs, (m) => fmtSecs(m.avgReplySecs), "b")}</div>
          </div>
        </div>`;
    },

    word: () => `
      <div class="slide">
        <span class="kick"><span>🗣️ WORD OF THE YEAR</span></span>
        <h2 class="ol slide-title">${bounceWords("Official group catchphrase:")}</h2>
        <div class="ol ol-y hero-num slam" style="--d:2">"${esc(wordOfYear.word.toUpperCase())}"</div>
        <div class="plate">SAID <strong>${fmt(wordOfYear.count)} TIMES</strong> IN 2026</div>
        <div class="word-wall rise" style="--d:4">
          ${data.topWords.slice(1, 14).map((w, i) => `<span class="word-pill ${i < 4 ? "top" : ""}">${esc(w.word)} <small>${fmt(w.count)}</small></span>`).join("")}
        </div>
      </div>`,

    sig: () => `
      <div class="slide light-bg">
        <span class="kick"><span>🎤 SIGNATURE WORDS</span></span>
        <h2 class="ol slide-title">${bounceWords("You can't say it without them.")}</h2>
        <div class="sig-grid">
          ${humans
            .map(
              (m, i) => `
            <div class="sig-card" style="--d:${i}">
              <div class="sig-name">${esc(m.name)}</div>
              <div class="sig-word">"${esc(m.signatureWords?.[0]?.word || "...")}"</div>
              <div class="sig-more">${(m.signatureWords || []).slice(1).map((s) => esc(s.word)).join(" • ") || "&nbsp;"}</div>
            </div>`
            )
            .join("")}
        </div>
        <div class="plate">Words each person says <strong>way more</strong> than everybody else.</div>
      </div>`,

    topics: () => {
      const tt = data.topics.slice(0, 5);
      const maxT = Math.max(...tt.map((t) => t.messages), 1);
      return `
        <div class="slide">
          <span class="kick"><span>🧠 TOPICS OF THE YEAR</span></span>
          <h2 class="ol slide-title">${bounceWords("What stayed on your minds.")}</h2>
          <div class="rank-list">
            ${tt
              .map(
                (t, i) => `
              <div class="rank-row ${i === 0 ? "first" : ""} rise" style="--d:${i + 2}">
                <div class="rank-top"><span class="rank-name">${t.emoji} ${esc(t.name)}</span><span class="rank-val">${fmt(t.messages)}</span></div>
                <div class="bar-track"><div class="bar-fill b" data-width="${Math.max(12, Math.round((t.messages / maxT) * 100))}%"></div></div>
                <div class="topic-sub">${t.topWords.map(esc).join(" • ")}</div>
              </div>`
              )
              .join("")}
          </div>
        </div>`;
    },

    girls: () => {
      if (!girls.length) return `<div class="slide"><h2 class="ol slide-title">No girls detected 💀</h2></div>`;
      const [g1, g2, g3] = girls;
      const max = g1.mentions;
      const pod = (g, cls, rank) =>
        g
          ? `<div class="pod ${cls}"><div class="pod-name">${esc(g.name)}</div>
               <div class="pod-block" data-height="${Math.max(30, Math.round((g.mentions / max) * 100))}%"><span class="rank">${rank}</span><span class="cnt">${fmt(g.mentions)}×</span></div></div>`
          : `<div class="pod"></div>`;
      return `
        <div class="slide">
          <span class="kick white"><span>💅 MOST TALKED-ABOUT GIRLS</span></span>
          <h2 class="ol slide-title">${bounceWords("The names y'all couldn't stop saying.")}</h2>
          ${roulette(g1.name, girls.map((g) => g.name), "WHO LIVED IN THE CHAT RENT-FREE?")}
          <div class="reveal-after">
            <div class="podium">${pod(g2, "p2", 2)}${pod(g1, "p1", 1)}${pod(g3, "p3", 3)}</div>
            <div class="plate">Biggest fan of <strong>${esc(g1.name)}</strong>: ${esc(g1.topFan)} (<strong>${fmt(g1.topFanCount)}</strong> mentions 😭)</div>
            <div class="word-wall">${girls.slice(3).map((g) => `<span class="word-pill">${esc(g.name)} <small>${fmt(g.mentions)}× • fan: ${esc(g.topFan)}</small></span>`).join("")}</div>
          </div>
        </div>`;
    },

    lover: () => {
      const w = byLove[0];
      const quotes = data.loverQuotes || [];
      return `
        <div class="slide">
          <span class="kick white"><span>❤️ LOVER BOY OF 2026</span></span>
          <h2 class="ol slide-title">${bounceWords("Always talking about the girls.")}</h2>
          ${CARTOONS.heartEyes}
          ${roulette(w.name, names, "WHO'S THE BIGGEST LOVER BOY?")}
          <div class="reveal-after">
            <div class="plate">Love & girl talk in <strong>${perK(w, "loveScore").toFixed(0)}</strong> of every 1,000 messages 💘</div>
            ${quotes.length ? `<div style="font-family:var(--font-display);font-size:0.75rem;color:#fff;-webkit-text-stroke:2px #0D0A14;paint-order:stroke fill;">EXHIBIT A:</div>${chatThread(quotes)}` : ""}
          </div>
        </div>`;
    },

    comedian: () => {
      const w = byComedy[0];
      const lt = byLaughTrack[0];
      return `
        <div class="slide light-bg">
          <span class="kick"><span>🤡 THE COMEDIAN</span></span>
          <h2 class="ol slide-title">${bounceWords("Made the whole chat go 😂😂😂")}</h2>
          ${CARTOONS.laugh}
          ${roulette(w.name, names, "WHO'S THE FUNNIEST?")}
          <div class="reveal-after">
            <div class="plate">Caused <strong>${fmt(w.laughsCaused)}</strong> laugh reactions this year</div>
            <div class="rank-list">${rankBars(byComedy.slice(0, 3), (m) => perK(m, "laughsCaused"), (m) => `${fmt(m.laughsCaused)} 😂`, "y")}</div>
            <div class="card tilt-r" style="font-size:0.8rem;">🎙️ <strong>Laugh Track Award:</strong> ${esc(lt.name)} — laughs at everything (${fmt(lt.laughsSent)} 😂 messages)</div>
          </div>
        </div>`;
    },

    vibes: () => {
      const w = byLaughTrack[0]; // Ohms! #1 laugh rate (21.0%) & #1 media ratio (41.3%)
      const laughPct = ((w.laughsSent / Math.max(1, w.messages)) * 100).toFixed(1);
      const mediaPct = ((w.media / Math.max(1, w.messages)) * 100).toFixed(1);
      return `
        <div class="slide light-bg">
          <span class="kick"><span>🎧 PURE VIBES & LAUGH TRACK MVP</span></span>
          <h2 class="ol slide-title">${bounceWords("No stress. Just laughs & memes.")}</h2>
          ${CARTOONS.boombox}
          ${roulette(w.name, names, "WHO BRINGS THE PUREST VIBES?")}
          <div class="reveal-after">
            <div class="plate"><strong>${laughPct}%</strong> of all texts are pure laughter 😂 • <strong>${mediaPct}%</strong> are media drops 🎬 (#1 in both!)</div>
            <div class="rank-list">${rankBars(byLaughTrack.slice(0, 3), (m) => (m.laughsSent / Math.max(1, m.messages)) * 100, (m) => `${((m.laughsSent / Math.max(1, m.messages)) * 100).toFixed(1)}% 😂`, "g")}</div>
          </div>
        </div>`;
    },

    fame: () => `
      <div class="slide">
        <span class="kick"><span>🏆 HALL OF FAME</span></span>
        <h2 class="ol slide-title">${bounceWords("The funniest messages of 2026.")}</h2>
        ${CARTOONS.trophy}
        ${chatThread((data.funniest || []).slice(0, 5))}
      </div>`,

    shame: () => `
      <div class="slide">
        <span class="kick red"><span>🙈 HALL OF SHAME</span></span>
        <h2 class="ol slide-title">${bounceWords("Messages y'all wish you could unsend.")}</h2>
        ${CARTOONS.shame}
        ${chatThread((data.shame || []).slice(0, 5), "shame")}
        <div class="plate">Screenshots are forever. <strong>No deleting allowed.</strong></div>
      </div>`,

    novelist: () => `
      <div class="slide">
        <span class="kick"><span>📖 LONGEST MESSAGES</span></span>
        <h2 class="ol slide-title">${bounceWords("Writes full novels, not texts.")}</h2>
        ${CARTOONS.typing}
        ${roulette(byLongestAvg[0].name, names, "WHO WRITES ESSAYS?")}
        <div class="reveal-after">
          <div class="plate">Avg <strong>${byLongestAvg[0].avgWords} words</strong>/msg • Longest single essay: <strong>${esc(byLongestSingle[0].name)} (${byLongestSingle[0].maxMsgWords} words!)</strong></div>
          <div class="rank-list">${rankBars(byLongestAvg.slice(0, 3), (m) => m.avgWords, (m) => `${m.avgWords} w/msg`, "y")}</div>
        </div>
      </div>`,

    ignored: () => `
      <div class="slide light-bg">
        <span class="kick red"><span>🫥 MOST IGNORED</span></span>
        <h2 class="ol slide-title">${bounceWords("Speaking straight into the void...")}</h2>
        ${CARTOONS.seen}
        ${roulette(byIgnored[0].name, names, "WHO GETS LEFT ON READ?")}
        <div class="reveal-after">
          <div class="plate">Left hanging for 4+ hours <strong>${fmt(byIgnored[0].ignored)} times</strong> 💀</div>
          <div class="rank-list">${rankBars(byIgnored.slice(0, 3), (m) => m.ignored, (m) => `${fmt(m.ignored)}× seen`, "g")}</div>
        </div>
      </div>`,

    money: () => {
      const w = byMoney[0];
      return `
        <div class="slide light-bg">
          <span class="kick"><span>💸 MONEY TALKER</span></span>
          <h2 class="ol slide-title">${bounceWords("Always on about money (or the lack of it).")}</h2>
          ${CARTOONS.money}
          ${roulette(w.name, names, "WHO'S ALWAYS TALKING CASH?")}
          <div class="reveal-after">
            <div class="plate">Money, momo, cedis & "send me" in <strong>${fmt(w.moneyScore)}</strong> messages</div>
            <div class="rank-list">${rankBars(byMoney.slice(0, 3), (m) => perK(m, "moneyScore"), (m) => `${fmt(m.moneyScore)} 💸`, "g")}</div>
          </div>
        </div>`;
    },

    beggar: () => {
      const md = data.moneyDrama || { beggars: [], owners: [] };
      const topBeg = md.beggars[0] || { name: names[0], count: 0 };
      const topOwn = md.owners[0];
      const deedQuotes = topOwn?.quotes?.length ? topOwn.quotes.slice(0, 2) : topOwn?.quote ? [topOwn.quote] : [];
      return `
        <div class="slide light-bg">
          <span class="kick red"><span>🙏 MOMO BEGGAR & OWNERSHIP DEED</span></span>
          <h2 class="ol slide-title">${bounceWords("Who begged the most — & who sold their life?")}</h2>
          ${CARTOONS.money}
          ${roulette(topBeg.name, names, "CHIEF MOMO BEGGAR OF 2026...")}
          <div class="reveal-after">
            <div class="plate">Begged for cash/momo <strong>${fmt(topBeg.count)} times</strong> (${topBeg.quote ? `"${esc(topBeg.quote.text)}"` : "😭"})</div>
            ${
              topOwn
                ? `<div class="card cream tilt-r" style="font-size:0.82rem;">
                    📜 <strong>LEGAL OWNERSHIP DEED:</strong> <strong>${esc(topOwn.owner)}</strong> officially owns <strong>${esc(topOwn.owned)}</strong> — sent money in exchange for his life! 💀
                   </div>
                   ${deedQuotes.length ? chatThread(deedQuotes, "shame") : ""}`
                : ""
            }
            <div class="rank-list">${rankBars(md.beggars.slice(0, 3), (m) => m.count, (m) => `${fmt(m.count)}× begged`, "o")}</div>
          </div>
        </div>`;
    },

    advisor: () => `
      <div class="slide">
        <span class="kick"><span>💡 CHIEF ADVISOR</span></span>
        <h2 class="ol slide-title">${bounceWords("The voice of reason (mostly).")}</h2>
        ${CARTOONS.advisor}
        ${roulette(byAdvisor[0].name, names, "WHO GIVES THE BEST ADVICE?")}
        <div class="reveal-after">
          <div class="plate">Advisor Score: <strong>${fmt(byAdvisor[0].advisorScore)}</strong> — dropping wisdom all year</div>
          <div class="rank-list">${rankBars(byAdvisor.slice(0, 3), (m) => m.advisorScore, (m) => `${fmt(m.advisorScore)} pts`, "y")}</div>
        </div>
      </div>`,

    threats: () => `
      <div class="slide">
        <span class="kick white"><span>🚨 STRONGEST THREATS</span></span>
        <h2 class="ol slide-title">${bounceWords("Handle with extreme caution.")}</h2>
        ${CARTOONS.menace}
        ${roulette(byThreat[0].name, names, "WHO WOKE UP CHOOSING VIOLENCE?")}
        <div class="reveal-after">
          <div class="plate">Menace Score: <strong>${fmt(byThreat[0].threatScore)}</strong> — threats, roasts & "wagyimi"s</div>
          <div class="rank-list">${rankBars(byThreat.slice(0, 3), (m) => m.threatScore, (m) => `${fmt(m.threatScore)} pts`, "y")}</div>
        </div>
      </div>`,

    alleg: () => {
      const gb = data.gayBanter || { accusers: [], targets: [], receipts: [] };
      const topTarget = gb.targets[0] || { name: names[0], count: 0 };
      const topAccuser = gb.accusers[0] || { name: names[0], count: 0 };
      const r = gb.receipts?.[1] || gb.receipts?.[0];
      const receiptMsgs = r
        ? [
            { sender: r.sender, text: r.text, date: r.date },
            { sender: r.replySender, text: r.replyText, date: r.date },
          ]
        : [];
      return `
        <div class="slide">
          <span class="kick red"><span>🤨 THE ALLEGATIONS</span></span>
          <h2 class="ol slide-title">${bounceWords("Who caught the most gay allegations?")}</h2>
          ${roulette(topTarget.name, names, "MOST CALLED GAY / SUS...")}
          <div class="reveal-after">
            <div class="plate">Called gay/sus <strong>${fmt(topTarget.count)} times</strong> in 2026 🌈</div>
            <div class="card cream tilt-l" style="font-size:0.82rem;">
              👉 <strong>#1 Accuser:</strong> <strong>${esc(topAccuser.name)}</strong> — called somebody gay/sus <strong>${fmt(topAccuser.count)} times</strong>!
            </div>
            ${receiptMsgs.length ? `<div style="font-family:var(--font-display);font-size:0.72rem;color:#fff;-webkit-text-stroke:2px #0D0A14;paint-order:stroke fill;">CAUGHT IN 4K 📸:</div>${chatThread(receiptMsgs, "shame")}` : ""}
            <div class="rank-list">${rankBars(gb.targets.slice(0, 3), (m) => m.count, (m) => `${fmt(m.count)}× targeted`, "y")}</div>
          </div>
        </div>`;
    },

    duo: () =>
      duo
        ? `
      <div class="slide light-bg">
        <span class="kick"><span>🤝 RIDE OR DIE DUO</span></span>
        <h2 class="ol slide-title">${bounceWords("Inseparable. Unbearable. Iconic.")}</h2>
        <div class="duo-arena">
          <div class="duo-card left">${esc(duo.pair[0])}</div>
          <div class="duo-heart">💞</div>
          <div class="duo-card right">${esc(duo.pair[1])}</div>
        </div>
        <div class="plate rise" style="--d:10"><strong>${fmt(duo.interactions)}</strong> rapid-fire back-and-forth replies</div>
        <div class="rank-list rise" style="--d:12">
          ${data.topDuos.slice(1, 4).map((d) => `<div class="rank-row"><div class="rank-top"><span class="rank-name">${esc(d.pair[0])} × ${esc(d.pair[1])}</span><span class="rank-val">${fmt(d.interactions)}</span></div></div>`).join("")}
        </div>
      </div>`
        : `<div class="slide"></div>`,

    wanted: () =>
      wanted
        ? `
      <div class="slide light-bg">
        <span class="kick red"><span>📢 MOST WANTED</span></span>
        <h2 class="ol slide-title">${bounceWords("Everybody kept @-ing this person.")}</h2>
        <div class="wanted">
          <div class="wanted-title">WANTED</div>
          <div class="wanted-sub">FOR BEING @MENTIONED NONSTOP</div>
          ${roulette(wanted.name, names, "SUSPECT", 1800)}
          <div class="wanted-reward reveal-after">REWARD: ${fmt(wanted.count)} @MENTIONS</div>
        </div>
      </div>`
        : `<div class="slide"></div>`,

    finale: () => {
      if (!finaleRevealed) {
        return `
          <div class="slide light-bg cover-slide">
            <div class="reveal-stage">
              <span class="kick red"><span>🥁 GRAND FINALE</span></span>
              ${CARTOONS.crown}
              <h2 class="ol slide-title">${bounceWords(`Out of ${fmt(ov.totalMessages)} messages...`)}</h2>
              <div class="card tilt-r rise" style="--d:5">Who carried <strong>${esc(data.groupName)}</strong> on their back all year?</div>
              <button class="cta-btn pop" style="--d:6" id="revealBtn"><span>👑 TAP TO REVEAL #1</span></button>
            </div>
          </div>`;
      }
      const w = humans[0];
      return `
        <div class="slide light-bg">
          <span class="kick red"><span>👑 MOST TALKATIVE 2026</span></span>
          ${roulette(w.name, names, "THE #1 YAPPER IS...", 3600)}
          <div class="reveal-after">
            <div class="ol ol-w hero-num" data-count="${w.messages}">0</div>
            <div class="plate"><strong>${w.share}%</strong> OF THE ENTIRE GROUP CHAT!</div>
            <div class="rank-list">${rankBars(humans, (m) => m.messages, (m) => `${fmt(m.messages)} (${m.share}%)`)}</div>
            <div class="poster-actions">
              <button id="replayBtn">↺ REPLAY</button>
              <button class="primary" id="shareBtn">📋 COPY SUMMARY</button>
            </div>
          </div>
        </div>`;
    },
  };

  return SLIDE_META.map((m) => S[m.id]);
}

/* =========================================================
   RENDER & NAVIGATION
   ========================================================= */
function renderProgress() {
  progressTrack.innerHTML = slides
    .map((_, i) => `<button class="progress-seg ${i < currentSlide ? "done" : ""} ${i === currentSlide ? "active" : ""}" data-slide="${i}" aria-label="Slide ${i + 1}"><span class="fill"></span></button>`)
    .join("");
  progressTrack.querySelectorAll(".progress-seg").forEach((btn) => btn.addEventListener("click", () => goToSlide(Number(btn.dataset.slide))));
}

function applyTheme() {
  const th = SLIDE_META[currentSlide];
  document.documentElement.style.setProperty("--bg", th.bg);
  document.documentElement.style.setProperty("--p2", th.p2);
  slideBgEl.className = `slide-bg ${th.pat}`;
  if (th.shake) triggerShake();
}

function bindSlideEvents() {
  const startBtn = document.getElementById("startWrapBtn");
  if (startBtn) startBtn.addEventListener("click", () => { beat.start(); goToSlide(1); });

  viewport.querySelectorAll("[data-qmember]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      selectedQuoteMember = btn.dataset.qmember;
      beat.sfxPop();
      renderSlide();
    });
  });

  const revealBtn = document.getElementById("revealBtn");
  if (revealBtn) {
    revealBtn.addEventListener("click", () => {
      finaleRevealed = true;
      beat.sfxBoom();
      triggerShake();
      renderSlide();
    });
  }

  const replayBtn = document.getElementById("replayBtn");
  if (replayBtn) replayBtn.addEventListener("click", () => { finaleRevealed = false; goToSlide(0); });

  const shareBtn = document.getElementById("shareBtn");
  if (shareBtn) {
    shareBtn.addEventListener("click", async () => {
      const humans = getHumans(stats);
      const top = (fn) => [...humans].sort((a, b) => fn(b) - fn(a))[0];
      const text = [
        `🔥 ${stats.groupName} — WRAPPED 2026 🔥`,
        `💬 ${fmt(stats.overview.totalMessages)} messages (${stats.streak.longest}-day streak!)`,
        `👑 Most Talkative: ${humans[0].name} (${fmt(humans[0].messages)} msgs)`,
        `❤️ Lover Boy: ${top((m) => perK(m, "loveScore")).name}`,
        `🤡 Comedian: ${top((m) => perK(m, "laughsCaused")).name}`,
        `🦉 Night Owl: ${top((m) => m.nightOwl).name}`,
        `💸 Money Talker: ${top((m) => perK(m, "moneyScore")).name}`,
        `🚨 Strongest Threats: ${top((m) => m.threatScore).name}`,
        stats.girls?.[0] ? `💅 Most talked-about girl: ${stats.girls[0].name}` : "",
        `🗣️ Word of the Year: "${stats.topWords[0].word}" (${fmt(stats.topWords[0].count)}×)`,
      ].filter(Boolean).join("\n");
      try {
        await navigator.clipboard.writeText(text);
        showToast("SUMMARY COPIED! DROP IT IN THE CHAT!");
      } catch {
        showToast("SCREENSHOT THE FINALE TO SHARE!");
      }
    });
  }
}

function renderSlide() {
  spinToken++;
  applyTheme();
  viewport.innerHTML = slides[currentSlide]();
  slideCounter.textContent = `${currentSlide + 1} / ${slides.length}`;
  renderProgress();
  bindSlideEvents();

  const slideEl = viewport.querySelector(".slide");
  if (slideEl) {
    runRoulette(slideEl);
    if (SLIDE_META[currentSlide].id === "finale" && finaleRevealed) {
      const obs = new MutationObserver(() => {
        if (slideEl.classList.contains("revealed")) {
          obs.disconnect();
          beat.sfxFanfare();
          fireConfetti();
          setTimeout(() => fireConfetti(window.innerWidth * 0.2, window.innerHeight * 0.6, 90), 350);
          setTimeout(() => fireConfetti(window.innerWidth * 0.8, window.innerHeight * 0.6, 90), 650);
        }
      });
      obs.observe(slideEl, { attributes: true, attributeFilter: ["class"] });
    }
  }
}

function goToSlide(idx) {
  if (transitioning || idx < 0 || idx >= slides.length || idx === currentSlide) return;
  transitioning = true;
  spinToken++;
  runTransition(idx, () => {
    currentSlide = idx;
    renderSlide();
    setTimeout(() => (transitioning = false), 250);
  });
}

function flashEdge(el) {
  el.classList.remove("go");
  void el.offsetWidth;
  el.classList.add("go");
}

// Tap left 35% of stage to go back, right 65% to go forward (Instagram/Spotify Stories style)
let ptrStartX = 0;
let ptrStartY = 0;
viewport.addEventListener("pointerdown", (e) => {
  ptrStartX = e.clientX;
  ptrStartY = e.clientY;
});

viewport.addEventListener("click", (e) => {
  // Don't hijack clicks on buttons, links, or interactive roulette boxes
  if (e.target.closest("button, a, .roulette")) return;
  // Ignore swipes or scrolls
  if (Math.hypot(e.clientX - ptrStartX, e.clientY - ptrStartY) > 14) return;

  const rect = stageEl.getBoundingClientRect();
  const relX = (e.clientX - rect.left) / rect.width;
  if (relX < 0.35) {
    if (currentSlide > 0) {
      flashEdge(tapLeftEl);
      goToSlide(currentSlide - 1);
    }
  } else {
    if (currentSlide < slides.length - 1) {
      flashEdge(tapRightEl);
      goToSlide(currentSlide + 1);
    }
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight" || e.key === " ") {
    e.preventDefault();
    goToSlide(currentSlide + 1);
  } else if (e.key === "ArrowLeft") {
    goToSlide(currentSlide - 1);
  }
});

let touchStartX = 0;
viewport.addEventListener("touchstart", (e) => { touchStartX = e.changedTouches[0].screenX; }, { passive: true });
viewport.addEventListener("touchend", (e) => {
  const dx = e.changedTouches[0].screenX - touchStartX;
  if (Math.abs(dx) > 48) goToSlide(currentSlide + (dx < 0 ? 1 : -1));
}, { passive: true });

function playOpeningWhoop() {
  const splash = document.getElementById("introSplash");
  const playBtn = document.getElementById("introPlayBtn");
  const whoopWord = document.getElementById("whoopWord");
  if (!splash || !playBtn) return;

  playBtn.addEventListener("click", () => {
    splash.classList.add("whooping");
    // Start sound & Amapiano beat right from the whooping animation!
    beat.sfxWhoop();
    beat.start();
    triggerShake();

    const seq = ["WHOOP!!", "THE BLACK", "NEGROS", "2026!!"];
    seq.forEach((word, i) => {
      setTimeout(() => {
        whoopWord.textContent = word;
        whoopWord.style.animation = "none";
        void whoopWord.offsetWidth;
        whoopWord.style.animation = "";
        if (i === seq.length - 1) {
          beat.sfxBoom();
          triggerShake();
          fireConfetti(window.innerWidth / 2, window.innerHeight / 2, 130);
        } else if (i > 0) {
          beat.sfxWhoop();
        }
      }, i * 380);
    });

    setTimeout(() => {
      splash.classList.add("done");
      renderSlide();
      setTimeout(() => splash.remove(), 420);
    }, seq.length * 380 + 260);
  });
}

async function init() {
  try {
    const res = await fetch("data/stats.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    stats = await res.json();
    slides = buildSlides(stats);
    renderSlide();
    playOpeningWhoop();
  } catch (err) {
    viewport.innerHTML = `
      <div class="slide light-bg cover-slide">
        <h2 class="ol slide-title">Couldn't load stats.json</h2>
        <div class="card">Run <code>python -m http.server 8000</code> and open <code>http://localhost:8000</code>.</div>
      </div>`;
    console.error(err);
  }
}

init();

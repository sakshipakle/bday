/**
 * =====================================================================
 * SINGLE CONFIGURATION OBJECT — Edit everything right here!
 * ---------------------------------------------------------------------
 * All 6 photos are referenced via lowercase root-relative paths
 * (`/photos/photo1.jpg` ... `/photos/photo6.jpg`) so they work reliably
 * on Vercel (Linux case-sensitive hosting). Store the actual files in:
 *   public/photos/photo1.jpg ... public/photos/photo6.jpg
 * (Never put `/public/` inside the src paths — `vercel.json` maps
 *  `/photos/*` directly to `/public/photos/*` for static hosting.)
 * =====================================================================
 */
const CONFIG = {
  passcode: "2112", // 4-digit secret passcode (sessionStorage 'bday_unlocked')
  name: "Shrushti Ji",
  senderName: "Your Bestie",
  cardMessage:
    "Wishing you endless laughter, cozy days, extra cake, and all the sweetest surprises today! You truly make every day brighter.",
  cakeWishText:
    "Close your eyes, tap the cake to blow out the candles, and make the biggest wish!",
  // PHOTO 1 -> Gift 1A Birthday Card (stored in public/photos/photo1.jpg)
  photo1: "/photos/photo1.jpg",
  // PHOTO 2 – PHOTO 6 -> Gift 2 Memories Wall (lowercase paths for Vercel/Linux)
  memoryPhotos: [
    {
      src: "/photos/photo2.jpg",
      caption: "Pretty with a flower 🌸",
    },
    {
      src: "/photos/photo3.jpg",
      caption: "Effortlessly graceful ✨",
    },
    {
      src: "/photos/photo4.jpg",
      caption: "Pure party vibes 💫",
    },
    {
      src: "/photos/photo5.jpg",
      caption: "Chilling in sunshine ☀️",
    },
    {
      src: "/photos/photo6.jpg",
      caption: "Always shining bright 🌿",
    },
  ],
  letterText: [
    "Thank you for turning ordinary days into inside jokes, late-night talks, and memories I never want to forget.",
    "You bring so much warmth, laughter, and playful chaos into every room. I’m genuinely so lucky to have you in my corner.",
    "Today is all about celebrating you, Shrushti Ji — so eat the extra slice of cake, laugh loudly, and smile knowing how deeply you’re appreciated.",
  ],
  finalWishText: [
    "You know, some people just have this beautiful presence that makes the world feel a little more special, and honestly, you're one of them.",
    "I don't know if I say it enough, but there's something genuinely beautiful about you. Your smile, your little quirks, the way you are, and even those moments when you don't realise how special you are to someone.",
    "On your special day, I wish I could gift you all the happiness in the world, take away every little worry that troubles your heart, and give you a thousand reasons to smile.",
    "I hope life becomes kinder to you, your dreams find their way to reality, and your heart always finds the peace it deserves.",
    "And a little selfish wish from my side: I hope I get to see that beautiful smile of yours more often, because there's something about it that makes my day a little better. ❤️",
    "May you always feel loved, cherished and appreciated, not just today but every single day.",
    "Happy Birthday, Shrushti Ji. Keep being the beautiful person you are. You deserve a love as beautiful as your heart. ❤️✨",
  ],
  audioUrl: "", // Disabled by default — uses built-in Web Audio API birthday chime (zero external MP3 needed)
  giftTitles: [
    { title: "Gift 1", subtitle: "Card & Cake" },
    { title: "Gift 2", subtitle: "Memories" },
    { title: "Gift 3", subtitle: "A Letter" },
  ],
};

/* -------------------------------------------------------------------------- */
/* Built-in Web Audio API Melody Loop + Optional MP3 Override + SFX           */
/* -------------------------------------------------------------------------- */
const AudioEngine = (() => {
  let ctx = null;
  let enabled = true;
  let musicRunning = false;
  let hasInteracted = false;
  let mp3Failed = false;
  let mp3ListenerAttached = false;
  let melodyTimer = null;
  let noteStep = 0;
  let onStateChange = null;

  // Full cheerful "Happy Birthday" music-box chime melody (C major)
  // f = note Hz (0 = rest), d = duration in seconds, b = optional soft bass chord root
  const melody = [
    // Happy birthday to you
    { f: 392.0, d: 0.34, b: 196.0 },
    { f: 392.0, d: 0.22 },
    { f: 440.0, d: 0.48, b: 130.81 },
    { f: 392.0, d: 0.48 },
    { f: 523.25, d: 0.48, b: 130.81 },
    { f: 493.88, d: 0.86, b: 196.0 },
    { f: 0, d: 0.22 },
    // Happy birthday to you
    { f: 392.0, d: 0.34, b: 196.0 },
    { f: 392.0, d: 0.22 },
    { f: 440.0, d: 0.48, b: 196.0 },
    { f: 392.0, d: 0.48 },
    { f: 587.33, d: 0.48, b: 196.0 },
    { f: 523.25, d: 0.86, b: 130.81 },
    { f: 0, d: 0.22 },
    // Happy birthday dear Shrushti Ji
    { f: 392.0, d: 0.34, b: 130.81 },
    { f: 392.0, d: 0.22 },
    { f: 783.99, d: 0.48, b: 130.81 },
    { f: 659.25, d: 0.48, b: 130.81 },
    { f: 523.25, d: 0.46, b: 174.61 },
    { f: 493.88, d: 0.46 },
    { f: 440.0, d: 0.68, b: 174.61 },
    { f: 0, d: 0.2 },
    // Happy birthday to you!
    { f: 698.46, d: 0.34, b: 174.61 },
    { f: 698.46, d: 0.22 },
    { f: 659.25, d: 0.48, b: 130.81 },
    { f: 523.25, d: 0.48, b: 196.0 },
    { f: 587.33, d: 0.48, b: 196.0 },
    { f: 523.25, d: 1.05, b: 130.81 },
    { f: 0, d: 0.55 },
  ];

  const notify = () => {
    if (typeof onStateChange === "function") {
      onStateChange({ enabled, running: musicRunning });
    }
  };

  const mp3El = () => document.getElementById("bg-audio");
  const getAudioUrl = () => (CONFIG.audioUrl || "").trim();
  const shouldUseMp3 = () => Boolean(getAudioUrl()) && !mp3Failed;

  const ensureContext = async () => {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch (err) {
        console.warn("[Audio] Could not resume AudioContext yet:", err);
      }
    }
    return ctx;
  };

  const playTone = (freq, startOffset, duration, type = "sine", volume = 0.08, slideTo = null) => {
    if (!enabled) return;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  };

  const stopMelodyLoop = () => {
    if (melodyTimer) {
      clearTimeout(melodyTimer);
      melodyTimer = null;
    }
    musicRunning = false;
    const el = mp3El();
    if (el && !el.paused) el.pause();
    notify();
  };

  const startChimeLoop = async () => {
    if (!enabled || melodyTimer) return;
    const audio = await ensureContext();
    if (!enabled || !audio) return;
    if (audio.state !== "running") {
      musicRunning = false;
      notify();
      return;
    }
    musicRunning = true;
    notify();

    const runNextNote = () => {
      if (!enabled || shouldUseMp3()) {
        melodyTimer = null;
        return;
      }
      const item = melody[noteStep % melody.length];
      noteStep += 1;
      if (item.f > 0) {
        // Clear, warm music-box birthday chime + gentle harmonic + soft bass root
        playTone(item.f, 0, item.d * 1.25, "sine", 0.095);
        playTone(item.f * 2, 0, item.d * 0.72, "triangle", 0.028);
        if (item.b) {
          playTone(item.b, 0, item.d * 1.8, "sine", 0.04);
        }
      }
      melodyTimer = setTimeout(runNextNote, Math.round(item.d * 1000));
    };

    runNextNote();
  };

  const fallbackToChimes = async (reason) => {
    if (mp3Failed) return;
    mp3Failed = true;
    console.warn(
      `[Audio] MP3 "${getAudioUrl()}" returned 404 or failed to decode — falling back to built-in Web Audio melody loop.`,
      reason || ""
    );
    const el = mp3El();
    if (el && !el.paused) el.pause();
    if (enabled && hasInteracted) {
      await startChimeLoop();
    } else {
      musicRunning = false;
      notify();
    }
  };

  const attachMp3Listeners = () => {
    const el = mp3El();
    if (mp3ListenerAttached || !el) return;
    mp3ListenerAttached = true;
    el.addEventListener("error", () => {
      if (getAudioUrl()) fallbackToChimes("Audio element error event");
    });
    const targetSrc = getAudioUrl();
    if (targetSrc && el.getAttribute("src") !== targetSrc) {
      el.setAttribute("src", targetSrc);
    }
  };

  const startMusic = async () => {
    if (!enabled) return;
    attachMp3Listeners();
    if (shouldUseMp3()) {
      const el = mp3El();
      if (el) {
        el.volume = 0.42;
        el.loop = true;
        if (el.paused) {
          try {
            await el.play();
            musicRunning = true;
            notify();
            return;
          } catch (err) {
            if (err && err.name === "NotAllowedError") {
              musicRunning = false;
              notify();
              return;
            }
            await fallbackToChimes(err);
            return;
          }
        }
        musicRunning = true;
        notify();
        return;
      }
    }
    await startChimeLoop();
  };

  return {
    setListener: (fn) => {
      onStateChange = fn;
      notify();
    },
    isEnabled: () => enabled,
    isRunning: () => musicRunning,
    initAutoplayAttempt: async () => {
      attachMp3Listeners();
      // Gently attempt autoplay; if blocked, UI shows floating "Tap for Music" pill
      if (!enabled) return;
      await startMusic();
    },
    unlock: async () => {
      hasInteracted = true;
      if (!enabled) return;
      await ensureContext();
      await startMusic();
    },
    toggle: async () => {
      hasInteracted = true;
      enabled = !enabled;
      if (enabled) {
        await ensureContext();
        playTone(587.33, 0, 0.14, "triangle", 0.07);
        await startMusic();
      } else {
        stopMelodyLoop();
      }
      return enabled;
    },
    pop: () => playTone(460, 0, 0.11, "triangle", 0.075, 660),
    boing: () => {
      playTone(280, 0, 0.18, "sawtooth", 0.048, 160);
      playTone(215, 0.12, 0.22, "triangle", 0.068, 125);
    },
    sparkle: () => {
      [523.25, 659.25, 783.99, 1046.5].forEach((n, i) =>
        playTone(n, i * 0.06, 0.24, "sine", 0.06)
      );
    },
    unwrap: () => {
      playTone(392, 0, 0.15, "triangle", 0.07, 523.25);
      playTone(587.33, 0.08, 0.2, "sine", 0.065);
      playTone(783.99, 0.17, 0.28, "sine", 0.06);
    },
    blowOut: () => {
      if (!enabled) return;
      const audio = ensureContext();
      if (!audio) return;
      const bufferSize = Math.floor(audio.sampleRate * 0.3);
      const buffer = audio.createBuffer(1, bufferSize, audio.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }
      const noise = audio.createBufferSource();
      noise.buffer = buffer;
      const filter = audio.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(920, audio.currentTime);
      filter.frequency.exponentialRampToValueAtTime(260, audio.currentTime + 0.3);
      const gain = audio.createGain();
      gain.gain.setValueAtTime(0.001, audio.currentTime);
      gain.gain.linearRampToValueAtTime(0.11, audio.currentTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.3);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(audio.destination);
      noise.start();
      [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((n, i) =>
        playTone(n, 0.22 + i * 0.07, 0.36, "triangle", 0.06)
      );
    },
    relight: () => playTone(440, 0, 0.16, "sine", 0.065, 720),
  };
})();

/* -------------------------------------------------------------------------- */
/* Consistent 2D Anime Crayon Shin-chan-Style SVG Character System            */
/* Palette: Red tee (#E11D2A), Yellow shorts (#FACC15), White socks (#FFFFFF) */
/*          Yellow/Blue shoes (#FACC15 + #2563EB), Skin (#FDE2C8), Ink #231A17*/
/* -------------------------------------------------------------------------- */
const shinHead = ({
  brows = `<path d="M72 52 Q84 44 95 52" fill="none" stroke="#1E1614" stroke-width="7.5" stroke-linecap="round"/><path d="M106 52 Q117 44 128 52" fill="none" stroke="#1E1614" stroke-width="7.5" stroke-linecap="round"/>`,
  eyes = `<ellipse cx="84" cy="69" rx="6.5" ry="7.8" fill="#1E1614"/><ellipse cx="116" cy="69" rx="6.5" ry="7.8" fill="#1E1614"/><circle cx="86" cy="66" r="2.2" fill="#FFF"/><circle cx="118" cy="66" r="2.2" fill="#FFF"/>`,
  mouth = `<path d="M88 86 Q102 103 116 86 Z" fill="#C81E3A" stroke="#231A17" stroke-width="2.6" stroke-linejoin="round"/><path d="M94 94 Q102 89 110 94 Q102 99 94 94 Z" fill="#FB7185"/>`,
  blushOpacity = 0.7,
} = {}) => `
  <!-- Iconic asymmetric chubby-cheek Shin-chan head -->
  <path d="M56 68 C50 40 72 24 102 24 C132 24 148 44 144 70 C148 92 134 108 100 108 C62 108 46 95 56 68 Z" fill="#FDE2C8" stroke="#231A17" stroke-width="3.2" stroke-linejoin="round"/>
  <!-- Close-cropped black hair cap -->
  <path d="M56 58 C53 34 76 20 106 21 C129 22 143 35 144 54 C133 44 117 39 98 41 C79 43 65 49 56 58 Z" fill="#1E1614"/>
  <!-- Iconic right ear -->
  <circle cx="144" cy="70" r="9.5" fill="#FDE2C8" stroke="#231A17" stroke-width="3"/>
  <!-- Expressive thick eyebrows -->
  ${brows}
  <!-- Eyes -->
  ${eyes}
  <!-- Rosy blush cheeks -->
  <ellipse cx="64" cy="83" rx="10.5" ry="6" fill="#F472B6" opacity="${blushOpacity}"/>
  <ellipse cx="131" cy="83" rx="9.5" ry="5.5" fill="#F472B6" opacity="${blushOpacity}"/>
  <!-- Mouth -->
  ${mouth}
`;

const shinLegsAndShoes = ({ leftRot = 0, rightRot = 0, liftRight = 0 } = {}) => `
  <!-- Left leg + white sock + yellow/blue shoe -->
  <g transform="rotate(${leftRot} 84 156)">
    <rect x="78" y="148" width="13" height="22" rx="5" fill="#FDE2C8" stroke="#231A17" stroke-width="2.8"/>
    <rect x="77" y="160" width="15" height="12" rx="2" fill="#FFFFFF" stroke="#231A17" stroke-width="2.6"/>
    <path d="M68 175 Q68 167 84 167 L94 167 Q98 175 94 179 L72 179 Q68 179 68 175 Z" fill="#FACC15" stroke="#231A17" stroke-width="2.8"/>
    <path d="M68 176 L95 176 L94 179 L70 179 Z" fill="#2563EB"/>
  </g>
  <!-- Right leg + white sock + yellow/blue shoe -->
  <g transform="translate(0 ${-liftRight}) rotate(${rightRot} 116 156)">
    <rect x="109" y="148" width="13" height="22" rx="5" fill="#FDE2C8" stroke="#231A17" stroke-width="2.8"/>
    <rect x="108" y="160" width="15" height="12" rx="2" fill="#FFFFFF" stroke="#231A17" stroke-width="2.6"/>
    <path d="M106 167 L116 167 Q132 167 132 175 Q132 179 128 179 L106 179 Q102 175 106 167 Z" fill="#FACC15" stroke="#231A17" stroke-width="2.8"/>
    <path d="M105 176 L132 176 L130 179 L106 179 Z" fill="#2563EB"/>
  </g>
`;

const shinTorso = () => `
  <!-- Iconic bright yellow shorts -->
  <path d="M67 134 L133 134 L137 156 L104 156 L100 146 L96 156 L63 156 Z" fill="#FACC15" stroke="#231A17" stroke-width="3" stroke-linejoin="round"/>
  <!-- Iconic bright red t-shirt -->
  <path d="M63 106 C63 97 137 97 137 106 L139 136 L61 136 Z" fill="#E11D2A" stroke="#231A17" stroke-width="3" stroke-linejoin="round"/>
  <path d="M88 101 Q100 109 112 101" fill="none" stroke="#991B1B" stroke-width="2.4" stroke-linecap="round"/>
`;

const SVGs = {
  /** Delicate red ribbon doodle for corners */
  ribbonDoodle: () => `
    <svg viewBox="0 0 84 84" xmlns="http://www.w3.org/2000/svg">
      <path d="M10 18 Q28 4 44 26 Q32 42 10 18 Z" fill="none" stroke="#B91C1C" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M44 26 Q66 6 72 28 Q58 40 44 26 Z" fill="none" stroke="#B91C1C" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M42 28 Q30 48 18 70" fill="none" stroke="#DC2626" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M46 28 Q56 46 48 68" fill="none" stroke="#DC2626" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="44" cy="27" r="4.5" fill="#DC2626"/>
    </svg>
  `,

  /** Top bar peeking Shin-chan */
  shinTopPeek: () => `
    <svg viewBox="0 0 110 100" xmlns="http://www.w3.org/2000/svg">
      <g transform="translate(-45, 2)">
        ${shinHead({
          mouth: `<path d="M90 88 Q102 98 113 88" fill="none" stroke="#231A17" stroke-width="3" stroke-linecap="round"/>`,
          blushOpacity: 0.72,
        })}
      </g>
      <circle cx="24" cy="84" r="8" fill="#FDE2C8" stroke="#231A17" stroke-width="2.8"/>
      <circle cx="88" cy="84" r="8" fill="#FDE2C8" stroke="#231A17" stroke-width="2.8"/>
    </svg>
  `,

  /** 1. Welcome Gate: Enthusiastic waving Shin-chan with huge cheerful smile */
  shinWave: () => `
    <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="100" cy="183" rx="52" ry="8" fill="rgba(120,30,28,0.16)"/>
      <path d="M28 42 L31 50 L39 53 L31 56 L28 64 L25 56 L17 53 L25 50 Z" fill="#FACC15" stroke="#A16207" stroke-width="1"/>
      <circle cx="166" cy="52" r="5" fill="#DC2626"/>
      ${shinLegsAndShoes()}
      ${shinTorso()}
      <!-- Waving left arm -->
      <g class="wave-arm">
        <path d="M64 114 L38 78" fill="none" stroke="#E11D2A" stroke-width="15" stroke-linecap="round"/>
        <path d="M64 114 L38 78" fill="none" stroke="#FDE2C8" stroke-width="10" stroke-linecap="round"/>
        <path d="M64 114 L38 78" fill="none" stroke="#231A17" stroke-width="2.8" stroke-linecap="round"/>
        <circle cx="35" cy="73" r="8.5" fill="#FDE2C8" stroke="#231A17" stroke-width="2.8"/>
      </g>
      <!-- Cheerful right arm -->
      <path d="M136 114 L158 134" fill="none" stroke="#FDE2C8" stroke-width="11" stroke-linecap="round"/>
      <path d="M136 114 L158 134" fill="none" stroke="#231A17" stroke-width="2.8" stroke-linecap="round"/>
      <circle cx="160" cy="137" r="7.5" fill="#FDE2C8" stroke="#231A17" stroke-width="2.8"/>
      ${shinHead({ blushOpacity: 0.78 })}
    </svg>
  `,

  /** 2. "HOW DARE YOU!!": Hands-on-hips teasing pose, tongue out & mischievous wink */
  shinTease: () => `
    <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="100" cy="183" rx="54" ry="8" fill="rgba(120,30,28,0.16)"/>
      <!-- Cheeky comic pop -->
      <g transform="translate(150, 26)">
        <path d="M6 0 L8 10 L18 12 M22 0 L19 10 L29 13 M18 28 L19 18 L29 16 M6 27 L8 18 L-1 16" fill="none" stroke="#DC2626" stroke-width="3.2" stroke-linecap="round"/>
      </g>
      <path d="M32 142 Q24 150 32 158" fill="none" stroke="#DC2626" stroke-width="3" stroke-linecap="round"/>
      <path d="M168 142 Q176 150 168 158" fill="none" stroke="#DC2626" stroke-width="3" stroke-linecap="round"/>
      ${shinLegsAndShoes({ leftRot: 6, rightRot: -6 })}
      ${shinTorso()}
      <!-- Hands-on-hips -->
      <path d="M63 114 L42 128 L61 142" fill="none" stroke="#FDE2C8" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M63 114 L42 128 L61 142" fill="none" stroke="#231A17" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M137 114 L158 128 L139 142" fill="none" stroke="#FDE2C8" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M137 114 L158 128 L139 142" fill="none" stroke="#231A17" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      ${shinHead({
        brows: `<path d="M70 54 L94 46" fill="none" stroke="#1E1614" stroke-width="7.5" stroke-linecap="round"/><path d="M107 48 L130 58" fill="none" stroke="#1E1614" stroke-width="7.5" stroke-linecap="round"/>`,
        eyes: `<path d="M76 70 Q84 62 92 70" fill="none" stroke="#1E1614" stroke-width="4" stroke-linecap="round"/><ellipse cx="116" cy="69" rx="6.8" ry="8" fill="#1E1614"/><circle cx="118" cy="66" r="2.2" fill="#FFF"/>`,
        mouth: `<path d="M90 86 Q102 90 114 86" fill="none" stroke="#231A17" stroke-width="3" stroke-linecap="round"/><path d="M95 88 L95 97 Q102 104 109 97 L109 88 Z" fill="#FB7185" stroke="#231A17" stroke-width="2.4"/><line x1="102" y1="89" x2="102" y2="96" stroke="#BE123C" stroke-width="1.6"/>`,
        blushOpacity: 0.78,
      })}
    </svg>
  `,

  /** 3. "Are you really excited?": Covering mouth with both hands, blushing & giggling */
  shinGiggle: () => `
    <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="100" cy="183" rx="48" ry="8" fill="rgba(120,30,28,0.14)"/>
      <path d="M34 42 C34 35 24 35 24 42 C24 49 34 55 34 55 C34 55 44 49 44 42 C44 35 34 35 34 42 Z" fill="#DC2626"/>
      <path d="M168 42 C168 36 160 36 160 42 C160 48 168 53 168 53 C168 53 176 48 176 42 C176 36 168 36 168 42 Z" fill="#F43F5E"/>
      <path d="M158 84 L161 91 L168 94 L161 97 L158 104 L155 97 L148 94 L155 91 Z" fill="#FACC15" stroke="#A16207" stroke-width="1"/>
      ${shinLegsAndShoes()}
      ${shinTorso()}
      ${shinHead({
        brows: `<path d="M72 49 Q84 41 95 49" fill="none" stroke="#1E1614" stroke-width="7.5" stroke-linecap="round"/><path d="M106 49 Q117 41 128 49" fill="none" stroke="#1E1614" stroke-width="7.5" stroke-linecap="round"/>`,
        eyes: `<path d="M76 68 Q84 60 92 68" fill="none" stroke="#1E1614" stroke-width="4" stroke-linecap="round"/><path d="M108 68 Q116 60 124 68" fill="none" stroke="#1E1614" stroke-width="4" stroke-linecap="round"/>`,
        mouth: ``,
        blushOpacity: 0.9,
      })}
      <!-- Both hands covering mouth giggling -->
      <path d="M63 114 Q74 96 92 94" fill="none" stroke="#FDE2C8" stroke-width="11" stroke-linecap="round"/>
      <path d="M63 114 Q74 96 92 94" fill="none" stroke="#231A17" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M137 114 Q126 96 108 94" fill="none" stroke="#FDE2C8" stroke-width="11" stroke-linecap="round"/>
      <path d="M137 114 Q126 96 108 94" fill="none" stroke="#231A17" stroke-width="2.8" stroke-linecap="round"/>
      <ellipse cx="92" cy="92" rx="10" ry="9" fill="#FDE2C8" stroke="#231A17" stroke-width="2.8"/>
      <ellipse cx="108" cy="92" rx="10" ry="9" fill="#FDE2C8" stroke="#231A17" stroke-width="2.8"/>
    </svg>
  `,

  /** 4. Gift Hub & Final: Dancing joyfully with both arms up, music notes & sparkles */
  shinDance: () => `
    <svg viewBox="0 0 210 210" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="105" cy="188" rx="48" ry="8" fill="rgba(120,30,28,0.13)"/>
      <!-- Musical notes & sparkles -->
      <text x="20" y="54" font-size="28" fill="#B91C1C" font-weight="bold">♪</text>
      <text x="166" y="48" font-size="30" fill="#F43F5E" font-weight="bold">♫</text>
      <path d="M40 94 L43 102 L51 105 L43 108 L40 116 L37 108 L29 105 L37 102 Z" fill="#FACC15" stroke="#A16207" stroke-width="1"/>
      <path d="M172 98 L175 104 L181 106 L175 108 L172 114 L169 108 L163 106 L169 104 Z" fill="#FACC15" stroke="#A16207" stroke-width="1"/>
      <g transform="translate(5, 0)">
        ${shinLegsAndShoes({ leftRot: 14, rightRot: -14, liftRight: 8 })}
        ${shinTorso()}
        <!-- Both arms raised joyfully -->
        <path d="M63 108 L36 72" fill="none" stroke="#FDE2C8" stroke-width="12" stroke-linecap="round"/>
        <path d="M63 108 L36 72" fill="none" stroke="#231A17" stroke-width="3" stroke-linecap="round"/>
        <circle cx="34" cy="68" r="8" fill="#FDE2C8" stroke="#231A17" stroke-width="2.8"/>
        <path d="M137 108 L164 72" fill="none" stroke="#FDE2C8" stroke-width="12" stroke-linecap="round"/>
        <path d="M137 108 L164 72" fill="none" stroke="#231A17" stroke-width="3" stroke-linecap="round"/>
        <circle cx="166" cy="68" r="8" fill="#FDE2C8" stroke="#231A17" stroke-width="2.8"/>
        ${shinHead({ blushOpacity: 0.85 })}
      </g>
    </svg>
  `,

  /** 5A. Mini peeking sticker for Gift 1A card */
  shinSticker: () => `
    <svg viewBox="0 0 110 110" xmlns="http://www.w3.org/2000/svg">
      <circle cx="55" cy="56" r="46" fill="#FFFFFF" stroke="#B91C1C" stroke-width="2.4" stroke-dasharray="5 3"/>
      <polygon points="55,6 39,34 71,34" fill="#E11D2A" stroke="#231A17" stroke-width="2.6" stroke-linejoin="round"/>
      <circle cx="55" cy="6" r="5" fill="#FACC15" stroke="#231A17" stroke-width="2"/>
      <g transform="translate(-14, 11) scale(0.68)">
        ${shinHead({
          eyes: `<path d="M76 70 Q84 62 92 70" fill="none" stroke="#1E1614" stroke-width="4.4" stroke-linecap="round"/><ellipse cx="116" cy="69" rx="6.8" ry="8" fill="#1E1614"/><circle cx="118" cy="66" r="2.2" fill="#FFF"/>`,
          blushOpacity: 0.85,
        })}
      </g>
    </svg>
  `,

  /** 5B. Gift 1B: Shin-chan poking his cheek playfully beside multi-tiered cake on table */
  shinCakeScene: () => `
    <svg viewBox="0 0 560 280" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="cGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FDE047" stop-opacity="0.9"/>
          <stop offset="100%" stop-color="#FDE047" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="creamGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="100%" stop-color="#FCE7E7"/>
        </linearGradient>
      </defs>

      <!-- Wish sparkles (bloom after blowing candles) -->
      <path class="wish-sparkle sp1" d="M236 52 L240 62 L250 66 L240 70 L236 80 L232 70 L222 66 L232 62 Z" fill="#FACC15" stroke="#A16207" stroke-width="1"/>
      <path class="wish-sparkle sp2" d="M446 46 L450 56 L460 60 L450 64 L446 74 L442 64 L432 60 L442 56 Z" fill="#F43F5E"/>
      <path class="wish-sparkle sp3" d="M342 14 L345 22 L353 25 L345 28 L342 36 L339 28 L331 25 L339 22 Z" fill="#FACC15" stroke="#A16207" stroke-width="1"/>
      <path class="wish-sparkle sp4" d="M276 28 L278 33 L283 35 L278 37 L276 42 L274 37 L269 35 L274 33 Z" fill="#DC2626"/>

      <!-- Left side: Shin-chan standing & playfully poking his cheek while leaning on cake table -->
      <g transform="translate(22, 66) scale(1.06)">
        <ellipse cx="100" cy="184" rx="48" ry="8" fill="rgba(120,30,28,0.14)"/>
        ${shinLegsAndShoes({ leftRot: 4, rightRot: -4 })}
        ${shinTorso()}
        <!-- Left arm reaching up poking his chubby cheek! -->
        <path d="M64 114 Q42 98 62 84" fill="none" stroke="#FDE2C8" stroke-width="11" stroke-linecap="round"/>
        <path d="M64 114 Q42 98 62 84" fill="none" stroke="#231A17" stroke-width="2.8" stroke-linecap="round"/>
        <!-- Right arm leaning playfully on cake table -->
        <path d="M136 116 Q164 128 194 126" fill="none" stroke="#FDE2C8" stroke-width="11" stroke-linecap="round"/>
        <path d="M136 116 Q164 128 194 126" fill="none" stroke="#231A17" stroke-width="2.8" stroke-linecap="round"/>
        <circle cx="196" cy="126" r="8" fill="#FDE2C8" stroke="#231A17" stroke-width="2.6"/>
        ${shinHead({
          mouth: `<path d="M90 88 Q102 99 114 86" fill="none" stroke="#231A17" stroke-width="3" stroke-linecap="round"/>`,
          blushOpacity: 0.85,
        })}
        <!-- Cute index finger poke circle on chubby left cheek -->
        <circle cx="64" cy="83" r="6.5" fill="#FDE2C8" stroke="#231A17" stroke-width="2.6"/>
      </g>

      <!-- Cake table with gingham tablecloth edge -->
      <g transform="translate(208, 198)">
        <rect x="0" y="0" width="290" height="26" rx="8" fill="#DC2626" stroke="#231A17" stroke-width="3"/>
        <path d="M0 24 Q24 44 48 24 Q72 44 96 24 Q120 44 144 24 Q168 44 192 24 Q216 44 240 24 Q264 44 290 24 L290 12 L0 12 Z" fill="#FFFFFF" stroke="#8B1E1E" stroke-width="2.2" opacity="0.92"/>
        <rect x="24" y="34" width="18" height="44" rx="4" fill="#92400E" stroke="#231A17" stroke-width="2.6"/>
        <rect x="248" y="34" width="18" height="44" rx="4" fill="#92400E" stroke="#231A17" stroke-width="2.6"/>
      </g>

      <!-- Multi-tiered Birthday Cake -->
      <g transform="translate(230, 12)">
        <!-- Plate -->
        <ellipse cx="122" cy="186" rx="108" ry="14" fill="#FFFDF9" stroke="#8B1E1E" stroke-width="2.8"/>
        <!-- Bottom Tier -->
        <rect x="28" y="128" width="188" height="58" rx="14" fill="#F9C6C9" stroke="#231A17" stroke-width="3"/>
        <path d="M30 158 Q74 166 122 158 T214 158 L214 168 Q170 176 122 168 T30 168 Z" fill="#E11D2A" opacity="0.86"/>
        <path d="M26 132 C26 118 42 114 56 114 L188 114 C202 114 218 118 218 132 L218 140 Q208 152 198 140 Q188 132 178 143 Q166 156 154 141 Q142 132 130 143 Q116 155 104 141 Q92 132 80 143 Q66 154 54 140 Q42 132 26 140 Z" fill="url(#creamGrad)" stroke="#231A17" stroke-width="3" stroke-linejoin="round"/>
        <!-- Top Tier -->
        <rect x="62" y="82" width="120" height="40" rx="10" fill="#FDE68A" stroke="#231A17" stroke-width="2.8"/>
        <path d="M60 86 C60 74 74 72 86 72 L158 72 C170 72 184 74 184 86 L184 94 Q174 104 164 94 Q154 88 144 96 Q132 106 122 94 Q112 88 102 96 Q90 105 80 94 Q70 88 60 94 Z" fill="url(#creamGrad)" stroke="#231A17" stroke-width="2.8" stroke-linejoin="round"/>
        <!-- Strawberries -->
        <circle cx="72" cy="115" r="7" fill="#DC2626" stroke="#231A17" stroke-width="1.6"/>
        <circle cx="172" cy="115" r="7" fill="#DC2626" stroke="#231A17" stroke-width="1.6"/>
        <!-- Sprinkles -->
        <rect x="86" y="132" width="8" height="3.5" rx="1.7" fill="#FACC15" transform="rotate(-16 90 134)"/>
        <rect x="122" y="136" width="8" height="3.5" rx="1.7" fill="#DC2626" transform="rotate(20 126 138)"/>
        <rect x="156" y="132" width="8" height="3.5" rx="1.7" fill="#2563EB" transform="rotate(-14 160 134)"/>
        <!-- 3 Burning Candles -->
        ${[
          { x: 90, h: 32, y: 44, cls: "f2", sCls: "s2" },
          { x: 122, h: 38, y: 38, cls: "f1", sCls: "s1" },
          { x: 154, h: 32, y: 44, cls: "f3", sCls: "s3" },
        ]
          .map(
            (c) => `
          <g>
            <rect x="${c.x - 5.5}" y="${c.y}" width="11" height="${c.h}" rx="3" fill="#FFFDF9" stroke="#231A17" stroke-width="2.2"/>
            <path d="M${c.x - 5.5} ${c.y + 9} L${c.x + 5.5} ${c.y + 4} L${c.x + 5.5} ${c.y + 9} L${c.x - 5.5} ${c.y + 14} Z" fill="#E11D2A"/>
            <line x1="${c.x}" y1="${c.y - 5}" x2="${c.x}" y2="${c.y}" stroke="#231A17" stroke-width="2.4" stroke-linecap="round"/>
            <circle class="candle-glow" cx="${c.x}" cy="${c.y - 14}" r="20" fill="url(#cGlow)"/>
            <g class="candle-flame ${c.cls}">
              <path d="M${c.x} ${c.y - 28} C${c.x + 8} ${c.y - 17} ${c.x + 7} ${c.y - 8} ${c.x} ${c.y - 5} C${c.x - 7} ${c.y - 8} ${c.x - 8} ${c.y - 17} ${c.x} ${c.y - 28} Z" fill="#F59E0B" stroke="#B91C1C" stroke-width="1"/>
              <path d="M${c.x} ${c.y - 21} C${c.x + 4} ${c.y - 15} ${c.x + 4} ${c.y - 9} ${c.x} ${c.y - 7} C${c.x - 4} ${c.y - 9} ${c.x - 4} ${c.y - 15} ${c.x} ${c.y - 21} Z" fill="#FEF3C7"/>
            </g>
            <circle class="smoke-puff ${c.sCls}" cx="${c.x}" cy="${c.y - 10}" r="5.5" fill="rgba(160,145,140,0.55)"/>
          </g>
        `
          )
          .join("")}
      </g>
    </svg>
  `,

  /** 6. Gift 2 Memories corner: Happy cheering jig Shin-chan */
  shinJig: () => `
    <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="100" cy="183" rx="46" ry="8" fill="rgba(120,30,28,0.14)"/>
      <text x="150" y="54" font-size="24" fill="#DC2626" font-weight="bold">♪</text>
      <path d="M36 52 L39 59 L46 62 L39 65 L36 72 L33 65 L26 62 L33 59 Z" fill="#FACC15" stroke="#A16207" stroke-width="1"/>
      ${shinLegsAndShoes({ leftRot: 18, rightRot: -18, liftRight: 10 })}
      ${shinTorso()}
      <!-- Cheering bent arms -->
      <path d="M63 114 L42 100 L52 80" fill="none" stroke="#FDE2C8" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M63 114 L42 100 L52 80" fill="none" stroke="#231A17" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M137 114 L158 100 L148 80" fill="none" stroke="#FDE2C8" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M137 114 L158 100 L148 80" fill="none" stroke="#231A17" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      ${shinHead({
        eyes: `<path d="M76 69 Q84 61 92 69" fill="none" stroke="#1E1614" stroke-width="4" stroke-linecap="round"/><path d="M108 69 Q116 61 124 69" fill="none" stroke="#1E1614" stroke-width="4" stroke-linecap="round"/>`,
        blushOpacity: 0.85,
      })}
    </svg>
  `,

  /** 7. Gift 3 Letter: Shin-chan peeking warmly holding a tiny love letter with red heart */
  shinLetter: () => `
    <svg viewBox="0 0 210 210" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="105" cy="188" rx="48" ry="8" fill="rgba(120,30,28,0.14)"/>
      <path d="M158 46 C158 38 148 38 148 46 C148 54 158 60 158 60 C158 60 168 54 168 46 C168 38 158 38 158 46 Z" fill="#F43F5E"/>
      <g transform="translate(5, 6)">
        ${shinLegsAndShoes()}
        ${shinTorso()}
        ${shinHead({
          mouth: `<path d="M90 88 Q102 99 114 88" fill="none" stroke="#231A17" stroke-width="3" stroke-linecap="round"/>`,
          blushOpacity: 0.82,
        })}
        <!-- Hands holding tiny love letter envelope in front -->
        <g transform="translate(66, 114) rotate(-6)">
          <rect x="0" y="0" width="68" height="44" rx="6" fill="#FFFDF9" stroke="#231A17" stroke-width="2.8"/>
          <path d="M2 2 L34 25 L66 2" fill="none" stroke="#B91C1C" stroke-width="2.4" stroke-linejoin="round"/>
          <!-- Red heart wax seal -->
          <path d="M34 22 C34 17 27 17 27 22 C27 27 34 32 34 32 C34 32 41 27 41 22 C41 17 34 17 34 22 Z" fill="#DC2626"/>
        </g>
        <circle cx="66" cy="134" r="8" fill="#FDE2C8" stroke="#231A17" stroke-width="2.6"/>
        <circle cx="134" cy="128" r="8" fill="#FDE2C8" stroke="#231A17" stroke-width="2.6"/>
      </g>
    </svg>
  `,

  /** Red-and-white gingham bow for card & Memories clothesline */
  ginghamBow: (idSuffix = "a") => `
    <svg viewBox="0 0 80 48" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="gbow-${idSuffix}" width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill="#FFFFFF"/>
          <rect width="4" height="8" fill="#DC2626" opacity="0.58"/>
          <rect width="8" height="4" fill="#DC2626" opacity="0.58"/>
        </pattern>
      </defs>
      <path d="M36 24 L20 44 L29 41 L32 46 L40 28 Z" fill="url(#gbow-${idSuffix})" stroke="#8B1E1E" stroke-width="2" stroke-linejoin="round"/>
      <path d="M44 24 L60 44 L51 41 L48 46 L40 28 Z" fill="url(#gbow-${idSuffix})" stroke="#8B1E1E" stroke-width="2" stroke-linejoin="round"/>
      <path d="M38 22 C16 4 4 16 14 28 C21 36 33 29 38 24 Z" fill="url(#gbow-${idSuffix})" stroke="#8B1E1E" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M42 22 C64 4 76 16 66 28 C59 36 47 29 42 24 Z" fill="url(#gbow-${idSuffix})" stroke="#8B1E1E" stroke-width="2.2" stroke-linejoin="round"/>
      <rect x="33" y="15" width="14" height="14" rx="5" fill="#B91C1C" stroke="#8B1E1E" stroke-width="2"/>
    </svg>
  `,

  /** 3D Pink-Red Gift Boxes */
  giftBox: (variant = 0) => {
    const themes = [
      { body: "#F43F5E", side: "#BE123C", lid: "#FB7185", ribbon: "#FEF08A", ribbonDark: "#CA8A04" },
      { body: "#E11D48", side: "#9F1239", lid: "#F43F5E", ribbon: "#FFFFFF", ribbonDark: "#FBCFE8" },
      { body: "#EC4899", side: "#BE185D", lid: "#F472B6", ribbon: "#FDE047", ribbonDark: "#B91C1C" },
    ];
    const t = themes[variant % themes.length];
    return `
      <svg viewBox="0 0 110 110" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="55" cy="97" rx="34" ry="7" fill="rgba(120,20,50,0.18)"/>
        <path d="M20 48 L55 62 L55 95 L20 80 Z" fill="${t.body}" stroke="#231A17" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M90 48 L55 62 L55 95 L90 80 Z" fill="${t.side}" stroke="#231A17" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M33 53 L42 57 L42 89 L33 85 Z" fill="${t.ribbon}"/>
        <path d="M68 57 L77 53 L77 85 L68 89 Z" fill="${t.ribbonDark}"/>
        <path d="M55 24 L95 39 L55 55 L15 39 Z" fill="${t.lid}" stroke="#231A17" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M15 39 L55 55 L55 66 L15 50 Z" fill="${t.body}" stroke="#231A17" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M95 39 L55 55 L55 66 L95 50 Z" fill="${t.side}" stroke="#231A17" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M30 33 L41 29 L80 45 L69 49 Z" fill="${t.ribbon}"/>
        <path d="M69 29 L80 33 L41 49 L30 45 Z" fill="${t.ribbonDark}"/>
        <path d="M31 46 L41 50 L41 60 L31 56 Z" fill="${t.ribbon}"/>
        <path d="M69 50 L79 46 L79 56 L69 60 Z" fill="${t.ribbonDark}"/>
        <path d="M53 33 C36 16 26 24 38 34 C43 38 50 36 53 33 Z" fill="${t.ribbon}" stroke="#231A17" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M57 33 C74 16 84 24 72 34 C67 38 60 36 57 33 Z" fill="${t.ribbon}" stroke="#231A17" stroke-width="2.4" stroke-linejoin="round"/>
        <circle cx="55" cy="34" r="6" fill="${t.ribbonDark}" stroke="#231A17" stroke-width="2.4"/>
        <ellipse cx="48" cy="30" rx="5" ry="2" fill="#FFFFFF" opacity="0.45" transform="rotate(-15 48 30)"/>
      </svg>
    `;
  },

  /** Shin-chan peeking & holding a tiny golden key for the Passcode Lock card */
  shinKeyGuard: () => `
    <svg viewBox="0 0 210 210" xmlns="http://www.w3.org/2000/svg">
      <!-- Sparkles around the golden key -->
      <path d="M168 62 L171 69 L178 72 L171 75 L168 82 L165 75 L158 72 L165 69 Z" fill="#FACC15" stroke="#A16207" stroke-width="1"/>
      <circle cx="40" cy="48" r="4.5" fill="#F43F5E"/>
      <g transform="translate(0, 6)">
        ${shinLegsAndShoes({ leftRot: 6, rightRot: -6 })}
        ${shinTorso()}
        <!-- Left arm resting playfully on card edge -->
        <path d="M63 116 Q44 128 54 142" fill="none" stroke="#FDE2C8" stroke-width="11" stroke-linecap="round"/>
        <path d="M63 116 Q44 128 54 142" fill="none" stroke="#231A17" stroke-width="2.8" stroke-linecap="round"/>
        <circle cx="55" cy="144" r="8" fill="#FDE2C8" stroke="#231A17" stroke-width="2.8"/>
        <!-- Right arm raised holding a shiny tiny golden key -->
        <path d="M137 114 L158 96" fill="none" stroke="#FDE2C8" stroke-width="11" stroke-linecap="round"/>
        <path d="M137 114 L158 96" fill="none" stroke="#231A17" stroke-width="2.8" stroke-linecap="round"/>
        <!-- Tiny golden key -->
        <g transform="translate(158, 92) rotate(-28)">
          <circle cx="0" cy="-16" r="10" fill="#FACC15" stroke="#92400E" stroke-width="2.6"/>
          <circle cx="0" cy="-16" r="4" fill="#FAF5EE" stroke="#92400E" stroke-width="2"/>
          <rect x="-3" y="-6" width="6" height="24" rx="2" fill="#FACC15" stroke="#92400E" stroke-width="2.2"/>
          <rect x="3" y="8" width="7" height="4" rx="1" fill="#FACC15" stroke="#92400E" stroke-width="1.8"/>
          <rect x="3" y="14" width="5" height="3.5" rx="1" fill="#FACC15" stroke="#92400E" stroke-width="1.8"/>
        </g>
        <circle cx="158" cy="96" r="8" fill="#FDE2C8" stroke="#231A17" stroke-width="2.8"/>
        ${shinHead({
          mouth: `<path d="M88 87 Q102 100 116 86" fill="none" stroke="#231A17" stroke-width="3.2" stroke-linecap="round"/>`,
          blushOpacity: 0.85,
        })}
      </g>
    </svg>
  `,

  /** Fallback placeholder if a photo path fails to load */
  photoFallback: (label = "PHOTO") => `
    <svg viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg">
      <rect width="240" height="240" fill="#FDE8D7"/>
      <text x="120" y="126" text-anchor="middle" fill="#8B1E1E" font-size="20" font-weight="800" font-family="Trebuchet MS, sans-serif">${label}</text>
    </svg>
  `,
};

/* -------------------------------------------------------------------------- */
/* App State & Helpers                                                        */
/* -------------------------------------------------------------------------- */
const state = {
  currentScreen: "gate",
  history: [],
  openedGifts: new Set(),
  candlesBlown: false,
  gateSafeUntil: 0,
};

const fxLayer = document.getElementById("fx-layer");

const populatePhoto = (container, src, alt, fallbackLabel) => {
  container.innerHTML = "";
  const trimmed = (src || "").trim();
  if (!trimmed) {
    container.innerHTML = SVGs.photoFallback(fallbackLabel);
    return;
  }
  const isFileProtocol = window.location.protocol === "file:";
  const primarySrc =
    isFileProtocol && trimmed.startsWith("/photos/")
      ? `public${trimmed}`
      : trimmed;
  let triedPublicFallback = primarySrc !== trimmed;

  const img = document.createElement("img");
  img.src = primarySrc;
  img.alt = alt;
  img.loading = "lazy";
  img.onerror = () => {
    if (!triedPublicFallback && trimmed.startsWith("/photos/")) {
      triedPublicFallback = true;
      img.src = `public${trimmed}`;
      return;
    }
    container.innerHTML = SVGs.photoFallback(fallbackLabel);
  };
  container.appendChild(img);
};

const spawnHearts = (count = 14) => {
  const symbols = ["♡", "♥", "✦", "♪"];
  const colors = ["#B91C1C", "#F43F5E", "#FACC15", "#FB7185"];
  for (let i = 0; i < count; i++) {
    const el = document.createElement("span");
    el.className = "fx-particle";
    el.textContent = symbols[i % symbols.length];
    el.style.left = `${12 + Math.random() * 76}%`;
    el.style.bottom = `${10 + Math.random() * 24}%`;
    el.style.fontSize = `${16 + Math.random() * 16}px`;
    el.style.color = colors[i % colors.length];
    el.style.setProperty("--dx", `${(Math.random() - 0.5) * 140}px`);
    el.style.setProperty("--dy", `${-(180 + Math.random() * 240)}px`);
    el.style.setProperty("--rot", `${(Math.random() - 0.5) * 60}deg`);
    el.style.setProperty("--dur", `${1.6 + Math.random() * 1.1}s`);
    el.style.animationDelay = `${Math.random() * 0.25}s`;
    fxLayer.appendChild(el);
    el.addEventListener("animationend", () => el.remove());
  }
};

const spawnConfetti = (count = 42) => {
  const colors = ["#E11D2A", "#FACC15", "#F43F5E", "#FFFFFF", "#FB7185", "#2563EB"];
  for (let i = 0; i < count; i++) {
    const el = document.createElement("span");
    el.className = "fx-confetti";
    const isCircle = i % 4 === 0;
    el.style.left = `${8 + Math.random() * 84}%`;
    el.style.top = "-14px";
    el.style.width = `${isCircle ? 9 : 7 + Math.random() * 6}px`;
    el.style.height = `${isCircle ? 9 : 12 + Math.random() * 8}px`;
    el.style.borderRadius = isCircle ? "50%" : "2px";
    el.style.backgroundColor = colors[i % colors.length];
    el.style.setProperty("--dx", `${(Math.random() - 0.5) * 180}px`);
    el.style.setProperty("--dy", `${520 + Math.random() * 320}px`);
    el.style.setProperty("--rot", `${(Math.random() > 0.5 ? 1 : -1) * (300 + Math.random() * 380)}deg`);
    el.style.setProperty("--dur", `${1.8 + Math.random() * 1.2}s`);
    el.style.animationDelay = `${Math.random() * 0.35}s`;
    fxLayer.appendChild(el);
    el.addEventListener("animationend", () => el.remove());
  }
};

/* -------------------------------------------------------------------------- */
/* Render Content & Consistent Shin-chan Poses                                */
/* -------------------------------------------------------------------------- */
const renderStatic = () => {
  // Corner ribbon doodles
  ["doodle-tl", "doodle-tr", "doodle-bl", "doodle-br"].forEach((id) => {
    document.getElementById(id).innerHTML = SVGs.ribbonDoodle();
  });

  // Consistent Shin-chan pose on every screen
  document.getElementById("shin-top-peek").innerHTML = SVGs.shinTopPeek();
  document.getElementById("shin-gate").innerHTML = SVGs.shinWave();
  document.getElementById("shin-dare").innerHTML = SVGs.shinTease();
  document.getElementById("shin-excited").innerHTML = SVGs.shinGiggle();
  document.getElementById("shin-hub").innerHTML = SVGs.shinDance();
  document.getElementById("shin-card-sticker").innerHTML = SVGs.shinSticker();
  document.getElementById("shin-cake-scene").innerHTML = SVGs.shinCakeScene();
  document.getElementById("shin-memories").innerHTML = SVGs.shinJig();
  document.getElementById("shin-letter").innerHTML = SVGs.shinLetter();
  document.getElementById("shin-final").innerHTML = SVGs.shinDance();
  document.getElementById("card-bow-top").innerHTML = SVGs.ginghamBow("cardtop");

  // Dynamic text from CONFIG
  document.getElementById("banner-title").textContent = `🎈 ${CONFIG.name.toUpperCase()}'S BIRTHDAY SURPRISE 🎈`;
  document.getElementById("recipient-heading").textContent = `${CONFIG.name}!`;
  document.getElementById("card-message").textContent = CONFIG.cardMessage;
  document.getElementById("card-sender").textContent = CONFIG.senderName;
  document.getElementById("cake-wish-text").textContent = CONFIG.cakeWishText;
  document.getElementById("final-name").textContent = CONFIG.name;
  const finalWishEl = document.getElementById("final-wish-quote");
  finalWishEl.innerHTML = "";
  const finalParagraphs = Array.isArray(CONFIG.finalWishText)
    ? CONFIG.finalWishText
    : String(CONFIG.finalWishText).split(/\n\s*\n/);
  finalParagraphs.forEach((txt) => {
    const p = document.createElement("p");
    p.textContent = txt;
    finalWishEl.appendChild(p);
  });
  document.getElementById("footer-text").textContent = `Happy Birthday, ${CONFIG.name} • From ${CONFIG.senderName}`;
  document.title = `🎈 ${CONFIG.name}'s Birthday Surprise 🎈`;

  // PHOTO 1 -> Gift 1A Birthday Card
  populatePhoto(
    document.getElementById("card-photo-slot"),
    CONFIG.photo1,
    `Birthday photo for ${CONFIG.name}`,
    "PHOTO 1"
  );

  // Heartfelt letter
  document.getElementById("letter-greeting").textContent = "Dear Bestie...";
  const bodyEl = document.getElementById("letter-body");
  bodyEl.innerHTML = "";
  const paragraphs = Array.isArray(CONFIG.letterText)
    ? CONFIG.letterText
    : String(CONFIG.letterText).split(/\n\s*\n/);
  paragraphs.forEach((txt) => {
    const p = document.createElement("p");
    p.textContent = txt;
    bodyEl.appendChild(p);
  });
  document.getElementById("letter-signoff").textContent = `— Always yours, ${CONFIG.senderName} ♡`;
};

const renderGiftHub = () => {
  const grid = document.getElementById("gift-grid");
  grid.innerHTML = "";
  const targets = ["gift1-card", "gift2-memories", "gift3-letter"];

  CONFIG.giftTitles.slice(0, 3).forEach((entry, index) => {
    const title = typeof entry === "string" ? entry : entry.title;
    const subtitle = typeof entry === "string" ? "" : entry.subtitle || "";
    const giftId = index + 1;
    const isOpened = state.openedGifts.has(giftId);

    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = `gift-tile${isOpened ? " is-opened" : ""}`;
    tile.setAttribute("aria-label", `${title}: ${subtitle}${isOpened ? " (opened)" : ""}`);

    tile.innerHTML = `
      <span class="gift-check" aria-hidden="true">✓</span>
      <div class="gift-svg-box">${SVGs.giftBox(index)}</div>
      <span class="gift-label">${title}</span>
      ${subtitle ? `<span class="gift-sublabel">${subtitle}</span>` : ""}
    `;

    tile.addEventListener("click", () => {
      AudioEngine.unlock();
      state.openedGifts.add(giftId);
      AudioEngine.unwrap();
      spawnHearts(9);
      renderGiftHub();
      navigateTo(targets[index]);
    });

    grid.appendChild(tile);
  });

  const count = state.openedGifts.size;
  const progress = document.getElementById("gift-progress");
  const finalBtn = document.getElementById("btn-final-wish");
  if (count >= 3) {
    progress.textContent = "All 3 gifts opened! Your Final Wish is unlocked ✦";
    finalBtn.hidden = false;
  } else {
    progress.textContent = `${count} of 3 gifts opened`;
    finalBtn.hidden = true;
  }
};

const renderMemories = () => {
  const wall = document.getElementById("clothesline-wall");
  wall.innerHTML = `
    <svg class="twine-wide" viewBox="0 0 1200 54" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 10 Q600 60 1200 10" fill="none" stroke="#8C5A3C" stroke-width="3" stroke-linecap="round"/>
    </svg>
  `;

  const photos = (CONFIG.memoryPhotos || []).slice(0, 5);
  const tilts = [-4.2, 2.8, -1.6, 3.4, -3.2];
  const drops = ["0px", "18px", "26px", "18px", "0px"];

  const strip = document.createElement("div");
  strip.className = "polaroid-strip";

  photos.forEach((mem, idx) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "polaroid-item";
    item.style.setProperty("--tilt", `${tilts[idx % tilts.length]}deg`);
    item.style.setProperty("--drop", drops[idx % drops.length]);
    item.setAttribute("aria-label", `View memory: ${mem.caption || `PHOTO ${idx + 2}`}`);

    const bow = document.createElement("div");
    bow.className = "polaroid-bow";
    bow.innerHTML = SVGs.ginghamBow(`mem-${idx}`);

    const photoBox = document.createElement("div");
    photoBox.className = "polaroid-photo";
    populatePhoto(photoBox, mem.src, mem.caption || `PHOTO ${idx + 2}`, `PHOTO ${idx + 2}`);

    const caption = document.createElement("p");
    caption.className = "polaroid-caption";
    caption.textContent = mem.caption || "";

    item.appendChild(bow);
    item.appendChild(photoBox);
    item.appendChild(caption);

    item.addEventListener("click", () => {
      AudioEngine.unlock();
      AudioEngine.pop();
      openLightbox(mem, idx);
    });

    strip.appendChild(item);
  });

  wall.appendChild(strip);
};

/* -------------------------------------------------------------------------- */
/* Lightbox                                                                   */
/* -------------------------------------------------------------------------- */
const lightbox = document.getElementById("lightbox");
const lightboxContent = document.getElementById("lightbox-content");

const openLightbox = (mem, idx) => {
  lightboxContent.innerHTML = "";
  const wrap = document.createElement("div");
  populatePhoto(wrap, mem.src, mem.caption || `PHOTO ${idx + 2}`, `PHOTO ${idx + 2}`);
  const cap = document.createElement("p");
  cap.textContent = mem.caption || "";
  lightboxContent.appendChild(wrap);
  lightboxContent.appendChild(cap);
  lightbox.hidden = false;
};

const closeLightbox = () => {
  lightbox.hidden = true;
};

/* -------------------------------------------------------------------------- */
/* Navigation & Router                                                        */
/* -------------------------------------------------------------------------- */
const updateNavState = () => {
  document.getElementById("btn-back").disabled = state.history.length === 0;
  document.getElementById("btn-gifts").classList.toggle("is-active", state.currentScreen === "gifts");
};

const navigateTo = (target, { pushHistory = true } = {}) => {
  if (target === state.currentScreen) return;
  const prevEl = document.querySelector(`.screen[data-screen="${state.currentScreen}"]`);
  const nextEl = document.querySelector(`.screen[data-screen="${target}"]`);
  if (!nextEl) return;

  if (pushHistory) state.history.push(state.currentScreen);

  if (prevEl) {
    prevEl.classList.remove("active");
    prevEl.classList.add("is-leaving");
    setTimeout(() => prevEl.classList.remove("is-leaving"), 360);
  }
  nextEl.classList.add("active");
  state.currentScreen = target;
  if (target === "gate") state.gateSafeUntil = Date.now() + 550;
  updateNavState();
};

const goBack = () => {
  if (state.history.length === 0) return;
  AudioEngine.pop();
  navigateTo(state.history.pop(), { pushHistory: false });
};

/* -------------------------------------------------------------------------- */
/* Cake Blow-Out / Relight                                                    */
/* -------------------------------------------------------------------------- */
const updateCakeUI = () => {
  const sceneEl = document.getElementById("shin-cake-scene");
  const pill = document.getElementById("cake-status-pill");
  const btn = document.getElementById("btn-toggle-candles");
  sceneEl.classList.toggle("cake-is-blown", state.candlesBlown);

  if (state.candlesBlown) {
    pill.textContent = "✦ Wish sent to the stars! ✦";
    btn.textContent = "Relight Candles 🕯";
  } else {
    pill.textContent = "✦ Close your eyes & tap the cake ✦";
    btn.textContent = "Blow Out Candles ✦";
  }
};

const toggleCandles = () => {
  AudioEngine.unlock();
  state.candlesBlown = !state.candlesBlown;
  updateCakeUI();
  if (state.candlesBlown) {
    AudioEngine.blowOut();
    spawnHearts(18);
    spawnConfetti(48);
  } else {
    AudioEngine.relight();
  }
};

/* -------------------------------------------------------------------------- */
/* Events                                                                     */
/* -------------------------------------------------------------------------- */
const initEvents = () => {
  const soundBtn = document.getElementById("btn-sound");
  const soundIcon = document.getElementById("sound-icon");
  const soundLabel = document.getElementById("sound-label");
  const tapMusicBtn = document.getElementById("btn-tap-music");

  const updateAudioUI = ({ enabled, running }) => {
    soundBtn.setAttribute("aria-pressed", String(enabled));
    soundBtn.classList.toggle("is-muted", !enabled);
    soundBtn.classList.toggle("is-active", enabled);
    soundBtn.classList.toggle("is-playing", enabled && running);
    soundIcon.textContent = enabled ? "♫" : "✕";
    soundLabel.textContent = !enabled
      ? "Muted"
      : running
      ? "Sound On"
      : "Play Music";
    // Show floating "Tap for Music" pill whenever enabled but chime loop hasn't started yet
    if (tapMusicBtn) {
      tapMusicBtn.hidden = !enabled || running;
    }
  };

  AudioEngine.setListener(updateAudioUI);

  // Unlock/start audio safely inside the first user interaction (outside mute button & ONLY after passcode unlock)
  const unlockOnInteraction = async (e) => {
    if (document.body.classList.contains("is-locked")) return;
    if (e.target && e.target.closest && e.target.closest("#btn-sound")) return;
    await AudioEngine.unlock();
    if (AudioEngine.isRunning()) {
      document.removeEventListener("pointerdown", unlockOnInteraction);
      document.removeEventListener("click", unlockOnInteraction);
    }
  };
  document.addEventListener("pointerdown", unlockOnInteraction);
  document.addEventListener("click", unlockOnInteraction);

  // Floating "Tap for Music" button click
  if (tapMusicBtn) {
    tapMusicBtn.addEventListener("click", async () => {
      if (!AudioEngine.isEnabled()) {
        await AudioEngine.toggle();
      } else {
        await AudioEngine.unlock();
      }
    });
  }

  document.getElementById("btn-back").addEventListener("click", goBack);
  document.getElementById("btn-gifts").addEventListener("click", () => {
    AudioEngine.pop();
    navigateTo("gifts");
  });

  soundBtn.addEventListener("click", async () => {
    // If sound is enabled but hasn't started yet, start playing immediately on click
    if (AudioEngine.isEnabled() && !AudioEngine.isRunning()) {
      await AudioEngine.unlock();
    } else {
      await AudioEngine.toggle();
    }
  });

  document.getElementById("gate-yes").addEventListener("click", async () => {
    await AudioEngine.unlock();
    AudioEngine.sparkle();
    spawnHearts(10);
    navigateTo("excited");
  });

  const gateNo = document.getElementById("gate-no");
  gateNo.addEventListener("mouseenter", () => {
    if (Date.now() < state.gateSafeUntil || state.currentScreen !== "gate") return;
    AudioEngine.boing();
    navigateTo("dare");
  });
  gateNo.addEventListener("click", async () => {
    await AudioEngine.unlock();
    AudioEngine.boing();
    navigateTo("dare");
  });

  document.getElementById("btn-try-again").addEventListener("click", () => {
    AudioEngine.pop();
    state.history = [];
    navigateTo("gate", { pushHistory: false });
  });

  document.querySelectorAll("[data-go-gifts]").forEach((btn) => {
    btn.addEventListener("click", () => {
      AudioEngine.sparkle();
      navigateTo("gifts");
    });
  });

  document.getElementById("btn-to-cake").addEventListener("click", () => {
    AudioEngine.sparkle();
    state.candlesBlown = false;
    updateCakeUI();
    navigateTo("gift1-cake");
  });
  document.getElementById("btn-cake-back-card").addEventListener("click", () => {
    AudioEngine.pop();
    navigateTo("gift1-card");
  });

  document.getElementById("cake-btn").addEventListener("click", toggleCandles);
  document.getElementById("btn-toggle-candles").addEventListener("click", toggleCandles);

  document.getElementById("btn-final-wish").addEventListener("click", () => {
    AudioEngine.sparkle();
    spawnHearts(18);
    spawnConfetti(54);
    navigateTo("final-wish");
  });

  document.getElementById("btn-replay").addEventListener("click", () => {
    AudioEngine.pop();
    state.openedGifts.clear();
    state.candlesBlown = false;
    state.history = [];
    renderGiftHub();
    updateCakeUI();
    navigateTo("gate", { pushHistory: false });
  });

  document.getElementById("lightbox-close").addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !lightbox.hidden) closeLightbox();
  });
};

/* -------------------------------------------------------------------------- */
/* Visual Passcode Lock Screen (CONFIG.passcode = "2112", sessionStorage)     */
/* -------------------------------------------------------------------------- */
const UNLOCK_KEY = "bday_unlocked";

const initPasscodeLock = () => {
  const overlay = document.getElementById("lock-screen");
  const card = document.getElementById("lock-card");
  const topbarText = document.getElementById("lock-topbar-text");
  const errorEl = document.getElementById("lock-error");
  const boxes = Array.from(document.querySelectorAll("#passcode-boxes .digit-box"));
  const keypad = document.getElementById("lock-keypad");
  const unlockBtn = document.getElementById("btn-lock-unlock");
  const shinGuard = document.getElementById("shin-lock-guard");
  const bowTL = document.getElementById("lock-bow-tl");
  const bowBL = document.getElementById("lock-bow-bl");

  if (!overlay || !card) return;

  // Decorate card with consistent Shin-chan & red gingham bows
  if (topbarText) {
    topbarText.textContent = `✨ 🎈 ${CONFIG.name.toUpperCase()}'S BIRTHDAY SURPRISE 🎈 ✨`;
  }
  if (shinGuard) shinGuard.innerHTML = SVGs.shinKeyGuard();
  if (bowTL) bowTL.innerHTML = SVGs.ginghamBow("locktl");
  if (bowBL) bowBL.innerHTML = SVGs.ginghamBow("lockbl");

  // Check sessionStorage on load
  let unlocked = false;
  try {
    unlocked = sessionStorage.getItem(UNLOCK_KEY) === "true";
  } catch (_) {
    unlocked = false;
  }

  if (unlocked) {
    document.body.classList.remove("is-locked");
    overlay.classList.add("is-unlocked");
    overlay.setAttribute("aria-hidden", "true");
    return;
  }

  document.body.classList.add("is-locked");
  let value = "";
  let checking = false;

  const renderBoxes = (isError = false) => {
    boxes.forEach((box, idx) => {
      const filled = idx < value.length;
      box.textContent = filled ? "•" : "";
      box.classList.toggle("is-filled", filled);
      box.classList.toggle("is-active", !isError && idx === value.length && value.length < 4);
      box.classList.toggle("is-error", isError);
    });
  };

  const showWrongPasscode = () => {
    errorEl.textContent = "Wrong passcode! Try again. ❌";
    if (navigator.vibrate) {
      try {
        navigator.vibrate([90, 50, 90]);
      } catch (_) {}
    }
    card.classList.remove("is-error-shake");
    void card.offsetWidth;
    card.classList.add("is-error-shake");
    renderBoxes(true);
    setTimeout(() => {
      value = "";
      renderBoxes(false);
      checking = false;
    }, 380);
  };

  const verifyPasscode = () => {
    if (checking) return;
    checking = true;
    if (value === String(CONFIG.passcode)) {
      errorEl.textContent = "";
      try {
        sessionStorage.setItem(UNLOCK_KEY, "true");
      } catch (_) {}
      spawnConfetti(58);
      spawnHearts(14);
      setTimeout(() => {
        document.body.classList.remove("is-locked");
        overlay.classList.add("is-unlocked");
        overlay.setAttribute("aria-hidden", "true");
      }, 220);
    } else {
      showWrongPasscode();
    }
  };

  const handleDigit = (digit) => {
    if (checking || overlay.classList.contains("is-unlocked")) return;
    if (value.length >= 4) return;
    value += digit;
    if (errorEl.textContent) errorEl.textContent = "";
    renderBoxes(false);
    if (value.length === 4) {
      setTimeout(verifyPasscode, 120);
    }
  };

  const handleBackspace = () => {
    if (checking || overlay.classList.contains("is-unlocked")) return;
    value = value.slice(0, -1);
    if (errorEl.textContent) errorEl.textContent = "";
    renderBoxes(false);
  };

  const handleClear = () => {
    if (checking || overlay.classList.contains("is-unlocked")) return;
    value = "";
    errorEl.textContent = "";
    renderBoxes(false);
  };

  // Onscreen keypad clicks
  if (keypad) {
    keypad.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-key]");
      if (!btn) return;
      const k = btn.getAttribute("data-key");
      if (k === "clear") handleClear();
      else if (k === "back") handleBackspace();
      else handleDigit(k);
    });
  }

  // Prominent UNLOCK button
  if (unlockBtn) {
    unlockBtn.addEventListener("click", () => {
      if (overlay.classList.contains("is-unlocked")) return;
      verifyPasscode();
    });
  }

  // Physical keyboard support (0-9, Backspace, Enter)
  document.addEventListener("keydown", (e) => {
    if (overlay.classList.contains("is-unlocked")) return;
    if (e.key >= "0" && e.key <= "9") {
      e.preventDefault();
      handleDigit(e.key);
    } else if (e.key === "Backspace") {
      e.preventDefault();
      handleBackspace();
    } else if (e.key === "Enter") {
      e.preventDefault();
      verifyPasscode();
    }
  });

  renderBoxes(false);
};

document.addEventListener("DOMContentLoaded", () => {
  renderStatic();
  renderGiftHub();
  renderMemories();
  updateCakeUI();
  updateNavState();
  initEvents();
  initPasscodeLock();
});

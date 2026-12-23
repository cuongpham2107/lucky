// Âm thanh tổng hợp bằng WebAudio, không cần file mp3. Có thể thay nhạc nền bằng
// public/audio/nhac-nen.mp3 nếu Ban tổ chức muốn dùng bài nhạc riêng.
let ctx: AudioContext | null = null;
let enabled = true;
let musicOn = true;
let sfx: GainNode;
let music: GainNode;

const MUSIC_LEVEL = 0.32;
const MUSIC_FILE = '/audio/nhac-nen.mp3';
const SPIN_FILE = '/audio/quay-so.mp3';

function audio() {
    if (!ctx) {
        ctx = new AudioContext();
        const master = ctx.createDynamicsCompressor();
        master.connect(ctx.destination);
        sfx = ctx.createGain();
        sfx.connect(master);
        music = ctx.createGain();
        music.gain.value = 0;
        music.connect(master);
    }
    return ctx;
}

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

function tone(
    freq: number,
    dur: number,
    { type = 'sine' as OscillatorType, vol = 0.2, when = 0, slide = 0, out = sfx, attack = 0.005 } = {},
) {
    if (!ctx || !enabled) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq * (1 + slide), t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(freq, t + Math.min(0.08, dur));
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + dur + 0.05);
}

function noise(
    dur: number,
    { vol = 0.15, when = 0, type = 'lowpass' as BiquadFilterType, freq = 900, q = 0.7, out = sfx } = {},
) {
    if (!ctx || !enabled) return;
    const t = ctx.currentTime + when;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 3);
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    gain.gain.value = vol;
    src.buffer = buffer;
    src.connect(filter).connect(gain).connect(out);
    src.start(t);
}

/* ───────────── Nhạc nền: giai điệu ngũ cung tự soạn, không bản quyền ───────────── */

const EIGHTH = 60 / 116 / 2;
// [midi, số móc đơn]: hai câu nhạc 4 ô nhịp, âm giai Rê ngũ cung.
const PHRASE_A: [number, number][] = [
    [74, 2],
    [76, 1],
    [74, 1],
    [71, 2],
    [69, 2],
    [71, 1],
    [74, 1],
    [76, 2],
    [78, 4],
    [81, 2],
    [78, 1],
    [76, 1],
    [74, 2],
    [71, 2],
    [69, 2],
    [71, 2],
    [74, 4],
];
const PHRASE_B: [number, number][] = [
    [69, 2],
    [71, 1],
    [69, 1],
    [66, 2],
    [64, 2],
    [66, 1],
    [69, 1],
    [71, 2],
    [74, 4],
    [76, 2],
    [74, 1],
    [71, 1],
    [69, 2],
    [66, 2],
    [64, 2],
    [66, 2],
    [62, 4],
];
const MELODY = [...PHRASE_A, ...PHRASE_B];
// Hợp âm mỗi ô nhịp (8 móc đơn): D, Bm, G, A | D, Bm, G, D
const CHORDS = [
    [50, 54, 57],
    [47, 50, 54],
    [43, 47, 50],
    [45, 49, 52],
    [50, 54, 57],
    [47, 50, 54],
    [43, 47, 50],
    [50, 54, 57],
];

let scheduler: ReturnType<typeof setInterval> | undefined;
let fileTrack: HTMLAudioElement | null = null;
let fileChecked = false;

function pluck(midi: number, when: number, vol: number) {
    const f = hz(midi);
    tone(f, 0.9, { type: 'triangle', vol, when, slide: 0.012, out: music, attack: 0.004 });
    tone(f * 2, 0.35, { type: 'sine', vol: vol * 0.35, when, out: music, attack: 0.002 });
}

function startSynthMusic() {
    if (scheduler || !ctx) return;
    const loopLength = MELODY.reduce((n, [, len]) => n + len, 0);
    const notes: { at: number; midi: number; len: number }[] = [];
    let pos = 0;
    for (const [midi, len] of MELODY) {
        notes.push({ at: pos, midi, len });
        pos += len;
    }

    let step = 0;
    let next = ctx.currentTime + 0.1;
    scheduler = setInterval(() => {
        if (!ctx) return;
        while (next < ctx.currentTime + 0.25) {
            const s = step % loopLength;
            const when = next - ctx.currentTime;

            const note = notes.find((n) => n.at === s);
            if (note) pluck(note.midi, when, 0.16);

            const bar = Math.floor(s / 8) % CHORDS.length;
            const chord = CHORDS[bar];
            if (s % 8 === 0) {
                chord.forEach((m) => tone(hz(m + 12), EIGHTH * 7.5, { vol: 0.035, when, out: music, attack: 0.25 }));
                tone(hz(chord[0] - 12), EIGHTH * 1.8, { type: 'triangle', vol: 0.2, when, out: music });
                tone(70, 0.22, { vol: 0.3, when, slide: 0.8, out: music });
            }
            if (s % 8 === 4) {
                tone(hz(chord[2] - 12), EIGHTH * 1.8, { type: 'triangle', vol: 0.16, when, out: music });
                tone(70, 0.22, { vol: 0.22, when, slide: 0.8, out: music });
            }
            if (s % 4 === 2) tone(1250, 0.05, { vol: 0.07, when, out: music });
            noise(0.03, { vol: s % 2 ? 0.025 : 0.045, when, type: 'highpass', freq: 6000, out: music });

            next += EIGHTH;
            step++;
        }
    }, 60);
}

const hasAudio = (url: string) =>
    fetch(url, { method: 'HEAD' })
        .then((r) => r.ok && (r.headers.get('content-type') ?? '').startsWith('audio'))
        .catch(() => false);

/** An optional recorded spin track replaces the synthesized drum roll for the whole draw. */
let spinTrack: HTMLAudioElement | null = null;
let spinGain: GainNode | null = null;
let spinChecked = false;

async function loadSpinTrack() {
    if (spinChecked) return;
    spinChecked = true;
    if (!(await hasAudio(SPIN_FILE))) return;
    const c = audio();
    spinTrack = new Audio(SPIN_FILE);
    spinTrack.loop = true;
    spinTrack.preload = 'auto';
    spinGain = c.createGain();
    c.createMediaElementSource(spinTrack).connect(spinGain).connect(sfx);
}

async function startMusic() {
    const c = audio();
    if (!fileChecked) {
        fileChecked = true;
        if (await hasAudio(MUSIC_FILE)) {
            fileTrack = new Audio(MUSIC_FILE);
            fileTrack.loop = true;
            c.createMediaElementSource(fileTrack).connect(music);
        }
    }
    if (fileTrack) void fileTrack.play();
    else startSynthMusic();
    music.gain.setTargetAtTime(MUSIC_LEVEL, c.currentTime, 0.8);
}

function stopMusic() {
    if (!ctx) return;
    music.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
    setTimeout(() => {
        if (musicOn && enabled) return;
        clearInterval(scheduler);
        scheduler = undefined;
        fileTrack?.pause();
    }, 1200);
}

/* ───────────── Hiệu ứng quay số ───────────── */

let drumTimer: ReturnType<typeof setTimeout> | undefined;

export const sound = {
    /** Must run inside a user gesture; also starts the background music the first time. */
    unlock() {
        const c = audio();
        if (c.state === 'suspended') void c.resume();
        void loadSpinTrack();
        if (musicOn && enabled && !scheduler && !fileTrack?.played.length) void startMusic();
    },
    toggle(): boolean {
        enabled = !enabled;
        if (!enabled) {
            this.drum(false);
            this.spinMusic(false);
            stopMusic();
        } else if (musicOn) void startMusic();
        return enabled;
    },
    toggleMusic(): boolean {
        musicOn = !musicOn;
        if (musicOn && enabled) void startMusic();
        else stopMusic();
        return musicOn;
    },
    /** Music falls silent while the draw runs so the drums carry it, and returns for the celebration. */
    duck(down: boolean) {
        if (!ctx || !musicOn || !enabled) return;
        music.gain.cancelScheduledValues(ctx.currentTime);
        music.gain.setTargetAtTime(down ? 0 : MUSIC_LEVEL, ctx.currentTime, down ? 0.15 : 1.5);
    },
    /** A wooden pointer clacking over a prize-wheel peg. */
    tick() {
        const v = 0.85 + Math.random() * 0.3;
        noise(0.018, { vol: 0.55 * v, type: 'bandpass', freq: 3200, q: 1.8 });
        tone(1150, 0.025, { vol: 0.09 * v, attack: 0.001 });
        tone(420, 0.04, { vol: 0.1 * v, attack: 0.001 });
    },
    land() {
        [
            [1318.5, 0.18],
            [1975.5, 0.07],
            [2637, 0.05],
        ].forEach(([f, v]) => tone(f, 1.4, { vol: v, attack: 0.003 }));
        tone(659.25, 0.6, { type: 'triangle', vol: 0.12 });
    },
    heartbeat() {
        tone(55, 0.18, { vol: 0.6, slide: 0.5 });
        tone(50, 0.22, { vol: 0.45, when: 0.2, slide: 0.5 });
    },
    whoosh() {
        noise(0.5, { vol: 0.25, type: 'bandpass', freq: 1200, q: 0.6 });
    },
    /** Crisp card-riffle sound when shuffling the employee roster before a draw. */
    shuffle() {
        if (!ctx || !enabled) return;
        noise(0.35, { vol: 0.18, type: 'bandpass', freq: 1400, q: 0.8 });
        for (let i = 0; i < 14; i++) {
            const when = i * 0.075;
            const freq = 900 + i * 55;
            tone(freq, 0.032, { type: 'triangle', vol: 0.08, when, attack: 0.002 });
            noise(0.016, { vol: 0.22, when, type: 'bandpass', freq: 2800 + i * 100, q: 1.6 });
        }
    },
    /** Plays the recorded spin track, if one was supplied, from the start of the draw to the reveal. */
    spinMusic(on: boolean) {
        if (!ctx || !spinTrack || !spinGain) return;
        const track = spinTrack;
        spinGain.gain.cancelScheduledValues(ctx.currentTime);
        if (on && enabled) {
            spinGain.gain.setValueAtTime(0.7, ctx.currentTime);
            track.currentTime = 0;
            void track.play();
        } else {
            spinGain.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
            setTimeout(() => track.pause(), 900);
        }
    },
    /** A played snare roll over rumbling timpani, swelling the longer the draw runs. */
    drum(start: boolean) {
        clearTimeout(drumTimer);
        if (!start || !ctx || !enabled || spinTrack) return;

        const began = ctx.currentTime;
        let i = 0;
        const hit = () => {
            if (!ctx) return;
            const swell = Math.min(1, (ctx.currentTime - began) / 10);
            const accent = i % 6 === 0 ? 1.25 : 1;
            const v = (0.35 + swell * 0.65) * accent * (0.8 + Math.random() * 0.35);
            // snare: crisp wires + short drum body
            noise(0.09, { vol: 0.09 * v, type: 'highpass', freq: 1800 + Math.random() * 400 });
            noise(0.05, { vol: 0.06 * v, type: 'bandpass', freq: 900, q: 1.2 });
            tone(185 + Math.random() * 10, 0.06, { vol: 0.05 * v, attack: 0.001 });
            // timpani: soft alternating low hits every few strokes
            if (i % 3 === 0) tone(i % 6 ? 73 : 65, 0.5, { vol: 0.12 + swell * 0.18, slide: 0.08, attack: 0.004 });
            i++;
            drumTimer = setTimeout(hit, 52 + (Math.random() * 14 - 7));
        };
        hit();
    },
    fanfare() {
        // D major brass stabs, a run up, and a cymbal crash.
        const stabs: [number[], number][] = [
            [[62, 66, 69, 74], 0],
            [[62, 66, 69, 74], 0.18],
            [[64, 67, 71, 76], 0.36],
            [[66, 69, 74, 78], 0.6],
        ];
        stabs.forEach(([chord, at]) =>
            chord.forEach((m) => tone(hz(m), 0.32, { type: 'sawtooth', vol: 0.045, when: at, attack: 0.02 })),
        );
        [74, 76, 78, 81, 86].forEach((m, i) => tone(hz(m), 0.3, { type: 'triangle', vol: 0.16, when: 0.9 + i * 0.09 }));
        [62, 66, 69, 74, 78].forEach((m) =>
            tone(hz(m), 1.8, { type: 'sawtooth', vol: 0.035, when: 1.35, attack: 0.03 }),
        );
        tone(hz(86), 1.6, { type: 'triangle', vol: 0.15, when: 1.35 });
        noise(1.8, { vol: 0.28, when: 1.35, type: 'highpass', freq: 5000 });
        noise(0.5, { vol: 0.2, when: 0, type: 'highpass', freq: 4000 });
    },
};

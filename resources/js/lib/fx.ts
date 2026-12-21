// Nền sao lấp lánh + pháo giấy.
export function stars(canvas: HTMLCanvasElement): () => void {
    const c = canvas.getContext('2d')!;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let frame = 0;
    let lastDraw = 0;
    let points: { x: number; y: number; r: number; p: number; s: number; v: number; gold: boolean }[] = [];

    const resize = () => {
        dpr = Math.min(devicePixelRatio || 1, 1.5);
        W = canvas.width = Math.round(innerWidth * dpr);
        H = canvas.height = Math.round(innerHeight * dpr);
        const count = Math.min(90, Math.round((innerWidth * innerHeight) / 16000));
        points = Array.from({ length: count }, () => ({
            x: Math.random() * W,
            y: Math.random() * H,
            r: (Math.random() * 1.6 + 0.3) * dpr,
            p: Math.random() * Math.PI * 2,
            s: 0.5 + Math.random() * 1.5,
            v: (0.08 + Math.random() * 0.2) * dpr,
            gold: Math.random() < 0.35,
        }));
    };

    const loop = (t: number) => {
        frame = requestAnimationFrame(loop);
        // Pause background star rendering while the opaque spin stage covers the viewport.
        if (document.hidden || document.body.classList.contains('stage-active')) return;
        if (t - lastDraw < 33) return;
        lastDraw = t;

        c.clearRect(0, 0, W, H);
        for (const s of points) {
            const a = 0.25 + 0.75 * Math.abs(Math.sin(s.p + (t / 1000) * s.s));
            s.y -= s.v;
            if (s.y < 0) s.y = H;
            c.fillStyle = s.gold ? `rgba(255,226,122,${a})` : `rgba(255,255,255,${a * 0.8})`;
            c.beginPath();
            c.arc(s.x, s.y, s.r, 0, 7);
            c.fill();
        }
    };

    resize();
    addEventListener('resize', resize);
    frame = requestAnimationFrame(loop);

    return () => {
        cancelAnimationFrame(frame);
        removeEventListener('resize', resize);
    };
}

type Piece = {
    x: number;
    y: number;
    vx: number;
    vy: number;
    w: number;
    h: number;
    rot: number;
    vr: number;
    col: string;
    round: boolean;
    tilt: number;
};
let running = 0;

export function confetti(canvas: HTMLCanvasElement, duration = 5000) {
    const c = canvas.getContext('2d')!;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const W = (canvas.width = Math.round(innerWidth * dpr));
    const H = (canvas.height = Math.round(innerHeight * dpr));
    const colors = ['#008fd5', '#3bb8f3', '#bfe9ff', '#ffc20e', '#ed1c24', '#ffffff', '#ffe27a'];
    const pieces: Piece[] = [];
    const maxPieces = 240;
    const id = ++running;
    const t0 = performance.now();
    let lastBurst = -1000;

    const burst = (x: number, y: number, n: number, dir: number) => {
        const allow = Math.max(0, Math.min(n, maxPieces - pieces.length));
        for (let i = 0; i < allow; i++) {
            const angle = dir + (Math.random() - 0.5) * 0.9;
            const speed = (12 + Math.random() * 16) * dpr;
            pieces.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                w: (6 + Math.random() * 8) * dpr,
                h: (8 + Math.random() * 12) * dpr,
                rot: Math.random() * 6,
                vr: (Math.random() - 0.5) * 0.4,
                col: colors[(Math.random() * colors.length) | 0],
                round: Math.random() < 0.25,
                tilt: Math.random() * 6,
            });
        }
    };

    const loop = (now: number) => {
        if (running !== id) return;
        const elapsed = now - t0;
        if (elapsed - lastBurst > 750 && elapsed < duration - 1500) {
            lastBurst = elapsed;
            burst(0, H, 42, -Math.PI / 3);
            burst(W, H, 42, (-2 * Math.PI) / 3);
            if (Math.random() < 0.5) burst(W * (0.2 + Math.random() * 0.6), H * 0.15, 36, Math.PI / 2);
        }
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, W, H);
        for (const p of pieces) {
            p.vy += 0.38 * dpr;
            p.vx *= 0.985;
            p.vy *= 0.985;
            p.x += p.vx + Math.sin((p.tilt += 0.08)) * dpr;
            p.y += p.vy;
            p.rot += p.vr;
            const cos = Math.cos(p.rot);
            const sin = Math.sin(p.rot);
            c.setTransform(cos, sin, -sin, cos, p.x, p.y);
            c.fillStyle = p.col;
            if (p.round) {
                c.beginPath();
                c.arc(0, 0, p.w / 2, 0, 7);
                c.fill();
            } else {
                c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.tilt)));
            }
        }
        c.setTransform(1, 0, 0, 1, 0, 0);
        for (let i = pieces.length - 1; i >= 0; i--) if (pieces[i].y > H + 50) pieces.splice(i, 1);
        if (elapsed < duration || pieces.length) requestAnimationFrame(loop);
        else c.clearRect(0, 0, W, H);
    };
    requestAnimationFrame(loop);
}

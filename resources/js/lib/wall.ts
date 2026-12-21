import type { Employee } from '../types/models';
import { sound } from './sound';

type Suspense = 'normal' | 'high' | 'max';

const escape = (s: string) =>
    s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const pick = <T>(items: T[]) => items[(Math.random() * items.length) | 0];

const shuffle = <T>(items: T[]) => {
    const a = [...items];
    for (let i = a.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
};

/**
 * A wall of employee cards. For each winner the highlight races across the wall, then the
 * winner's code opens digit by digit and only the cards that still match stay lit.
 */
export class NameWall {
    private cells: HTMLElement[] = [];
    private occupant = new Map<HTMLElement, Employee>();
    private won = new Set<HTMLElement>();
    private out = new Set<HTMLElement>();
    private racing = false;
    private codes: string[] = [];
    private lead = '';
    private wallPrefix = '';
    private dim = 0;
    private spinner: ReturnType<typeof setInterval> | undefined;

    constructor(
        private grid: HTMLElement,
        private spotlight: HTMLElement,
    ) {}

    async run(pool: Employee[], winners: Employee[], suspense: Suspense) {
        this.codes = pool.map((p) => p.code);
        // A text prefix the roster shares ("ASGL-") is left off the wall cards; the spotlight still shows it.
        // Use majority matching for wall cards so one outlier (e.g. TEST-49999) does not force full prefixes onto every card.
        this.lead = commonPrefix(this.codes).match(/^.*\D/)?.[0] ?? '';
        this.wallPrefix = dominantTextPrefix(this.codes);
        const sample = this.wallPrefix
            ? (this.codes.find((c) => c.toLowerCase().startsWith(this.wallPrefix)) ?? '')
            : (this.codes[0] ?? '');
        this.dim = Math.max(0, this.sharedLength(sample) - this.wallPrefix.length);
        const winnerIds = new Set(winners.map((w) => w.id));
        const others = shuffle(pool.filter((p) => !winnerIds.has(p.id)));
        const size = this.layout(others.length + winners.length);

        const seats = shuffle([...Array(size).keys()]);
        const winnerSeats = new Map(winners.map((w, i) => [w.id, seats[i]]));
        const filler = others.slice(0, size - winners.length);
        const initial = [...Array(size).keys()].map(
            (i) => winners.find((w) => winnerSeats.get(w.id) === i) ?? filler.shift()!,
        );
        this.render(initial);
        winnerSeats.forEach((seat) => (this.cells[seat].dataset.keep = '1'));

        const stopShuffling = this.keepShuffling(others.slice(size - winners.length));
        const multi = winners.length > 1;
        const first = multi ? 9000 : { normal: 12000, high: 15000, max: 20000 }[suspense];

        for (const [i, winner] of winners.entries()) {
            const target = this.cells[winnerSeats.get(winner.id)!];
            await this.round(target, i === 0 ? first : 6500, multi, !multi && suspense !== 'normal');
            this.land(target, multi ? i + 1 : 0);
            await sleep(i < winners.length - 1 ? 1600 : 1800);
            if (i < winners.length - 1) this.reset();
        }
        stopShuffling();
    }

    clear() {
        clearInterval(this.spinner);
        this.grid.innerHTML = '';
        this.spotlight.innerHTML = '';
        this.stage.classList.remove('tense', 'hush', 'decoding', 'has-won');
        this.stage.dataset.left = '';
        this.cells = [];
        this.occupant.clear();
        this.won.clear();
        this.out.clear();
    }

    private get stage() {
        return this.grid.parentElement!;
    }

    private alive() {
        return this.cells.filter((c) => !this.won.has(c) && !this.out.has(c));
    }

    /** One storyline per winner: the highlight races, the room holds its breath, the code opens digit by digit. */
    private async round(target: HTMLElement, duration: number, multi: boolean, dramatic: boolean) {
        this.spinAll(this.occupant.get(target)!.code.length, 'Đang tìm người may mắn…');
        this.racing = true;
        const last = await this.chase(duration * 0.5, null);
        this.racing = false;

        last?.classList.remove('hot');
        this.stage.classList.add('hush');
        sound.drum(false);
        sound.heartbeat();
        await sleep(multi ? 500 : 1000);
        this.stage.classList.remove('hush');

        await this.revealDigits(target, multi ? 0.5 : dramatic ? 1.25 : 1);
    }

    /**
     * Opens the winner's code one character at a time, left to right, after the part everyone
     * shares. Each flap rolls through random digits before settling, and cards on the wall
     * stay lit only while their code still matches what has been opened.
     */
    private async revealDigits(target: HTMLElement, pace: number) {
        const code = this.occupant.get(target)!.code;
        const prefix = code.slice(0, this.sharedLength(code));
        const hidden = code.length - prefix.length;
        // Bring the whole wall back: every card is a candidate again until the digits say otherwise.
        const field = this.cells.filter((c) => !this.won.has(c));
        this.out.clear();
        for (const c of field) {
            c.classList.remove('out', 'finalist', 'hot', 'trail', 'pop');
            c.classList.add('match');
        }
        this.stage.classList.add('decoding');
        this.counter(field.length, 'khớp');

        const flaps = [...this.spotlight.querySelectorAll<HTMLElement>('.flaps .flap')];
        this.spotlight.querySelector('.who')!.textContent = 'Và người may mắn là…';
        await sleep(500 * pace);
        for (let i = 0; i < prefix.length; i++) {
            this.open(flaps[i], code[i]);
            sound.land();
            await sleep(350 * pace);
        }
        await sleep(600 * pace);

        for (let n = 1; n <= hidden; n++) {
            const at = prefix.length + n - 1;
            const flap = flaps[at];
            const last = n === hidden;
            const roll = (last ? 2600 : 1100) * pace;

            if (last) {
                this.stage.classList.add('tense');
                sound.heartbeat();
            }
            flap.classList.remove('spin');
            flap.classList.add('rolling');
            const began = performance.now();
            let beat = began;
            while (performance.now() - began < roll) {
                const t = (performance.now() - began) / roll;
                if (last && performance.now() - beat > 750) {
                    beat = performance.now();
                    sound.heartbeat();
                }
                flap.textContent = String((Math.random() * 10) | 0);
                sound.tick();
                await sleep(75 + t * t * 300);
            }
            flap.classList.remove('rolling');
            this.open(flap, code[at]);
            sound.land();

            const shown = code.slice(0, at + 1);
            const misses = field.filter((c) => !this.out.has(c) && !this.occupant.get(c)!.code.startsWith(shown));
            if (misses.length) {
                for (const c of misses) this.out.add(c);
                // Dim eliminated cards in a few batched waves instead of hundreds of per-card timers.
                const waves = Math.min(6, misses.length);
                const chunk = Math.ceil(misses.length / waves);
                for (let w = 0; w < waves; w++) {
                    const batch = misses.slice(w * chunk, (w + 1) * chunk);
                    setTimeout(() => {
                        for (const c of batch) {
                            c.classList.remove('match', 'pop');
                            c.classList.add('out');
                        }
                    }, w * 45);
                }
                sound.whoosh();
            }

            const left = field.filter((c) => !this.out.has(c));
            // Pulse remaining candidates without forced synchronous reflows; cap at 40 to stay smooth on weak GPUs.
            if (left.length <= 40) {
                for (const c of left) c.classList.remove('pop');
                requestAnimationFrame(() => {
                    for (const c of left) c.classList.add('pop');
                });
            }
            this.counter(left.length, 'khớp');
            if (!last) await sleep(500 * pace);
        }
        await sleep(500);
    }

    /** Lights random live cards at full speed for `duration` ms; returns the last card lit. */
    private async chase(duration: number, previous: HTMLElement | null) {
        const began = performance.now();
        const trail: HTMLElement[] = [];
        const pool = this.alive();

        while (performance.now() - began < duration) {
            let next = pick(pool);
            if (next === previous && pool.length > 1) {
                next = pool[(pool.indexOf(next) + 1) % pool.length];
            }

            if (previous && previous !== next) {
                previous.classList.remove('hot');
                previous.classList.add('trail');
                trail.push(previous);
                if (trail.length > 4) {
                    trail.shift()!.classList.remove('trail');
                }
            }
            next.classList.remove('trail');
            next.classList.add('hot');
            sound.tick();
            previous = next;
            await sleep(65 + Math.random() * 25);
        }

        for (const c of trail) c.classList.remove('trail');
        return previous;
    }

    private reset() {
        this.out.clear();
        for (const c of this.cells) c.classList.remove('out', 'finalist', 'hot', 'trail', 'match', 'pop');
        this.stage.classList.remove('tense', 'has-won');
        this.stage.dataset.left = '';
        sound.drum(true);
    }

    /** Fits every participant on screen: picks the column count that gives the biggest readable card. */
    private layout(count: number) {
        const { width, height } = this.grid.getBoundingClientRect();
        const gap = count > 150 ? 4 : 8;
        const shape = 2.6;
        let best = { cols: 1, rows: count, h: 0 };

        for (let cols = 1; cols <= count; cols++) {
            const rows = Math.ceil(count / cols);
            const w = (width - (cols - 1) * gap) / cols;
            const h = Math.min((height - (rows - 1) * gap) / rows, (w / shape) * 1.4);
            if (h > best.h) best = { cols, rows, h };
        }

        const style = this.grid.style;
        style.setProperty('--cols', String(best.cols));
        style.setProperty('--rows', String(best.rows));
        style.setProperty('--gap', `${gap}px`);
        style.setProperty('--ch', `${Math.floor(best.h)}px`);
        this.grid.classList.toggle('dense', best.h < 46);
        return count;
    }

    private render(people: Employee[]) {
        this.clear();
        this.grid.innerHTML = people.map((p) => `<div class="wcell">${this.face(p)}</div>`).join('');
        this.cells = [...this.grid.children] as HTMLElement[];
        this.cells.forEach((c, i) => this.occupant.set(c, people[i]));
    }

    private face(p: Employee) {
        // Leading digits everyone shares ("00…") are dimmed so the eye lands on the digits that differ.
        const strip = this.wallPrefix.length > 0 && p.code.toLowerCase().startsWith(this.wallPrefix);
        const shown = strip ? p.code.slice(this.wallPrefix.length) : p.code;
        const dim = this.wallPrefix.length === 0 || strip ? this.dim : 0;
        const head = dim ? `<i>${escape(shown.slice(0, dim))}</i>` : '';
        return `<b>${head}${escape(shown.slice(dim))}</b><small>${escape(p.name || p.department || '')}</small>`;
    }

    /** While racing, swaps a few unlit cards for fresh faces so the room sees many more people roll by. */
    private keepShuffling(reserve: Employee[]) {
        if (!reserve.length) return () => {};
        let next = 0;
        const timer = setInterval(() => {
            if (!this.racing) return;
            const free = this.alive().filter((c) => !c.classList.contains('hot') && !c.dataset.keep);
            for (const cell of shuffle(free).slice(0, Math.max(2, (free.length / 7) | 0))) {
                const slot = next++ % reserve.length;
                const incoming = reserve[slot];
                reserve[slot] = this.occupant.get(cell)!;
                this.occupant.set(cell, incoming);
                cell.innerHTML = this.face(incoming);
            }
        }, 650);
        return () => clearInterval(timer);
    }

    /**
     * How many leading characters the winner shares with nearly everyone (e.g. the "00" of
     * 00735 when codes run 00001–01000). Those open straight away; only the telling digits roll.
     * Always leaves at least the last two characters to roll.
     */
    private sharedLength(code: string) {
        const peers = this.codes.filter((c) => c.length === code.length);
        let length = 0;
        while (length < code.length - 2) {
            const same = peers.filter((c) => c[length] === code[length]).length;
            if (same < peers.length * 0.9) break;
            length++;
        }
        return length;
    }

    private counter(n: number, verb = 'còn') {
        this.stage.dataset.left = verb === 'khớp' ? `${n} người khớp mã` : `Còn ${n} người`;
    }

    private open(flap: HTMLElement, ch: string) {
        flap.textContent = ch;
        flap.classList.remove('spin', 'mystery', 'turn');
        requestAnimationFrame(() => flap.classList.add('turn', 'set'));
    }

    /** Every digit of the spotlight spins like a slot reel until it is stopped, one at a time. */
    private spinAll(length: number, caption: string) {
        this.spotlight.innerHTML = `<span class="flaps decode">${'<span class="flap spin">0</span>'.repeat(length)}</span><span class="who">${escape(caption)}</span>`;
        const flaps = [...this.spotlight.querySelector('.flaps')!.children] as HTMLElement[];
        // The text everyone shares ("ASGL-") stands still; only the digits roll.
        this.lead.split('').forEach((ch, i) => flaps[i] && this.open(flaps[i], ch));
        clearInterval(this.spinner);
        this.spinner = setInterval(() => {
            for (const flap of flaps) {
                if (flap.classList.contains('spin')) {
                    flap.textContent = String((Math.random() * 10) | 0);
                }
            }
        }, 85);
        return flaps;
    }

    /** Shows a person on the split-flap spotlight, turning only the characters that changed. */
    private announce(p: Employee) {
        let board = this.spotlight.querySelector<HTMLElement>('.flaps');
        if (!board) {
            this.spotlight.innerHTML = '<span class="flaps"></span><span class="who"></span>';
            board = this.spotlight.querySelector<HTMLElement>('.flaps')!;
        }
        const chars = p.code.split('');
        while (board.children.length < chars.length)
            board.insertAdjacentHTML('beforeend', '<span class="flap"></span>');
        while (board.children.length > chars.length) board.lastElementChild!.remove();

        const changed: HTMLElement[] = [];
        chars.forEach((ch, i) => {
            const flap = board.children[i] as HTMLElement;
            if (flap.textContent === ch) return;
            flap.textContent = ch;
            flap.classList.remove('turn');
            changed.push(flap);
        });
        if (changed.length) {
            requestAnimationFrame(() => {
                for (const flap of changed) flap.classList.add('turn');
            });
        }
        this.spotlight.querySelector('.who')!.textContent = [p.name, p.department].filter(Boolean).join(', ');
    }

    private land(cell: HTMLElement, order: number) {
        clearInterval(this.spinner);
        this.announce(this.occupant.get(cell)!);
        cell.classList.remove('hot', 'finalist', 'trail');
        cell.classList.add('won');
        if (order) cell.insertAdjacentHTML('beforeend', `<i class="badge">${order}</i>`);
        this.won.add(cell);
        this.stage.dataset.left = '';
        this.stage.classList.remove('tense', 'decoding');
        this.stage.classList.add('has-won');
        for (const c of this.cells) c.classList.remove('match', 'pop');
        this.spotlight.classList.add('final');
        setTimeout(() => this.spotlight.classList.remove('final'), 900);
        sound.land();
    }
}

function commonPrefix(codes: string[]) {
    if (!codes.length) return '';
    let prefix = codes[0];
    for (const code of codes) {
        while (!code.startsWith(prefix)) prefix = prefix.slice(0, -1);
    }
    return prefix;
}

function dominantTextPrefix(codes: string[]) {
    const counts = new Map<string, number>();
    for (const code of codes) {
        const prefix = code.match(/^.*\D/)?.[0] ?? '';
        if (!prefix) continue;
        const key = prefix.toLowerCase();
        counts.set(key, (counts.get(key) ?? 0) + 1);
    }

    let best = '';
    let max = 0;
    for (const [prefix, count] of counts) {
        if (count > max) {
            best = prefix;
            max = count;
        }
    }

    return max >= codes.length * 0.5 ? best : '';
}

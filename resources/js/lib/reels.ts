import type { Employee } from '../types/models';
import { sound } from './sound';

type Person = Pick<Employee, 'code' | 'name' | 'department'>;
type Suspense = 'normal' | 'high' | 'max';

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export class ReelMachine {
    private spinner: ReturnType<typeof setInterval> | undefined;
    private rafs = new Set<number>();

    constructor(
        private container: HTMLElement,
        private people: () => Person[],
    ) {}

    /** Shows `n` reels slowly drifting through random codes while waiting for the MC. */
    idle(n: number) {
        this.stopAll();
        this.container.classList.add('reels');
        this.container.classList.toggle('multi', n > 1);

        const fragment = document.createDocumentFragment();
        for (let r = 0; r < n; r++) {
            const reel = document.createElement('div');
            reel.className = 'reel idle';

            const winLine = document.createElement('div');
            winLine.className = 'win-line';

            const strip = document.createElement('div');
            strip.className = 'strip';

            const items = n === 1 ? this.orderedWindow(20) : this.pickSequence(20);
            for (const p of [...items, ...items]) {
                strip.appendChild(this.createCell(p));
            }

            reel.append(winLine, strip);
            fragment.appendChild(reel);
        }

        this.container.replaceChildren(fragment);
    }

    /** Brief high-speed scramble burst inside the preview reel when the roster is shuffled. */
    shuffleBurst(duration = 1350) {
        const reel = this.container.querySelector<HTMLElement>('.reel');
        if (!reel) return;

        this.stopAll();
        reel.classList.remove('idle', 'landed');
        const strip = reel.querySelector<HTMLElement>('.strip')!;
        const steps = 34;
        const items = this.pickSequence(steps);
        const fragment = document.createDocumentFragment();
        for (const p of items) fragment.appendChild(this.createCell(p));
        strip.replaceChildren(fragment);
        strip.style.animation = 'none';
        strip.style.transform = 'translateY(0px)';

        const height = (strip.firstElementChild as HTMLElement)?.getBoundingClientRect().height || 100;
        const distance = (steps - 3) * height;
        const start = performance.now();
        const ease = (t: number) => 1 - Math.pow(1 - t, 2.8);

        const frame = (now: number) => {
            const t = Math.min(1, (now - start) / duration);
            strip.style.transform = `translateY(${-(ease(t) * distance)}px)`;
            if (t < 1) {
                const id = requestAnimationFrame(frame);
                this.rafs.add(id);
            } else {
                this.idle(1);
            }
        };
        const id = requestAnimationFrame(frame);
        this.rafs.add(id);
    }

    /** Clears all mounted reels and optional stage/spotlight state. */
    clear(stage?: HTMLElement | null, spotlight?: HTMLElement | null) {
        this.stopAll();
        this.container.replaceChildren();
        spotlight?.replaceChildren();
        spotlight?.classList.remove('final');
        stage?.classList.remove('tense', 'decoding', 'has-won');
    }

    /** Spins one reel per winner, stopping each on its winner; resolves when every reel has landed. */
    async spin(winners: Person[], suspense: Suspense) {
        this.idle(winners.length);
        const reels = [...this.container.querySelectorAll<HTMLElement>('.reel')];
        const multi = winners.length > 1;
        const base = multi ? 3800 : { normal: 5600, high: 7500, max: 9000 }[suspense];

        await Promise.all(
            winners.map((w, i) =>
                this.spinReel(reels[i], w, (multi ? 36 : 70) + i * 6, base + i * (multi ? 450 : 0), i === 0),
            ),
        );
    }

    /**
     * Fullscreen stage spin: reveals each winner's code digit-by-digit in the golden spotlight.
     */
    async spinStage(stage: HTMLElement, spotlight: HTMLElement, winners: Person[], suspense: Suspense) {
        const multi = winners.length > 1;
        const pace = multi ? 0.55 : { normal: 1, high: 1.2, max: 1.4 }[suspense];
        const codes = this.people().map((p) => p.code);

        for (const [i, winner] of winners.entries()) {
            const code = winner.code;
            const textPrefix = code.match(/^.*\D/)?.[0] ?? '';
            const shared = sharedLength(codes, code);
            const prefixLen = Math.min(Math.max(textPrefix.length, shared), Math.max(0, code.length - 2));
            const hidden = code.length - prefixLen;

            const { flaps, who } = this.spinAllFlaps(spotlight, code, textPrefix, 'Đang tìm người may mắn…');
            await sleep(Math.round((i === 0 ? 1600 : 800) * pace));

            who.textContent = 'Và người may mắn là…';
            await sleep(Math.round(320 * pace));

            for (let k = textPrefix.length; k < prefixLen; k++) {
                this.openFlap(flaps[k], code[k]);
                sound.land();
                await sleep(Math.round(260 * pace));
            }
            if (prefixLen > textPrefix.length) {
                await sleep(Math.round(350 * pace));
            }

            for (let n = 1; n <= hidden; n++) {
                const at = prefixLen + n - 1;
                const flap = flaps[at];
                const isLast = n === hidden;
                const roll = Math.round((isLast ? 2300 : hidden > 3 ? 750 : 950) * pace);

                if (isLast) {
                    stage.classList.add('tense');
                    sound.heartbeat();
                }

                flap.classList.remove('spin');
                flap.classList.add('rolling');
                const began = performance.now();
                let beat = began;
                while (performance.now() - began < roll) {
                    const t = Math.min(1, (performance.now() - began) / roll);
                    if (isLast && performance.now() - beat > 750) {
                        beat = performance.now();
                        sound.heartbeat();
                    }
                    flap.textContent = String((Math.random() * 10) | 0);
                    sound.tick();
                    await sleep(75 + t * t * 280);
                }

                flap.classList.remove('rolling');
                this.openFlap(flap, code[at]);
                sound.land();

                if (!isLast) {
                    await sleep(Math.round(360 * pace));
                }
            }

            clearInterval(this.spinner);
            this.spinner = undefined;
            stage.classList.remove('tense');
            who.textContent = [winner.name, winner.department].filter(Boolean).join(' · ');
            spotlight.classList.add('final');
            await sleep(multi ? 1300 : 1700);
            spotlight.classList.remove('final');
        }
    }

    private spinAllFlaps(spotlight: HTMLElement, code: string, fixedPrefix: string, caption: string) {
        const board = document.createElement('span');
        board.className = 'flaps decode';

        const flaps: HTMLElement[] = [];
        for (let i = 0; i < code.length; i++) {
            const flap = document.createElement('span');
            flap.className = 'flap spin';
            flap.textContent = '0';
            board.appendChild(flap);
            flaps.push(flap);
        }

        const who = document.createElement('span');
        who.className = 'who';
        who.textContent = caption;

        spotlight.classList.remove('final');
        spotlight.replaceChildren(board, who);

        for (let i = 0; i < fixedPrefix.length; i++) {
            if (flaps[i]) this.openFlap(flaps[i], fixedPrefix[i]);
        }

        clearInterval(this.spinner);
        this.spinner = setInterval(() => {
            for (const flap of flaps) {
                if (flap.classList.contains('spin')) {
                    flap.textContent = String((Math.random() * 10) | 0);
                }
            }
        }, 85);

        return { flaps, who };
    }

    private openFlap(flap: HTMLElement, ch: string) {
        flap.textContent = ch;
        flap.classList.remove('spin', 'mystery', 'turn');
        requestAnimationFrame(() => flap.classList.add('turn', 'set'));
    }

    private spinReel(reel: HTMLElement, winner: Person, steps: number, duration: number, ticking: boolean) {
        return new Promise<void>((resolve) => {
            reel.classList.remove('idle', 'landed');
            const strip = reel.querySelector<HTMLElement>('.strip')!;

            const items = this.pickSequence(steps, winner.code);
            const trailing = this.random(winner.code);
            const fragment = document.createDocumentFragment();
            for (const p of items) fragment.appendChild(this.createCell(p));
            fragment.appendChild(this.createCell(winner, 'final'));
            fragment.appendChild(this.createCell(trailing));

            strip.replaceChildren(fragment);
            strip.style.animation = 'none';
            strip.style.transform = 'translateY(0px)';

            const height = (strip.firstElementChild as HTMLElement).getBoundingClientRect().height;
            const distance = (steps - 1) * height;
            const start = performance.now();
            const ease = (t: number) => 1 - Math.pow(1 - t, 4.2);
            let lastIndex = -1;

            const frame = (now: number) => {
                const t = Math.min(1, (now - start) / duration);
                const y = ease(t) * distance;
                strip.style.transform = `translateY(${-y}px)`;

                const index = Math.floor(y / height);
                if (ticking && index !== lastIndex) {
                    lastIndex = index;
                    sound.tick();
                }

                if (t < 1) {
                    const id = requestAnimationFrame(frame);
                    this.rafs.add(id);
                } else {
                    strip.style.transform = `translateY(${-distance}px)`;
                    reel.classList.add('landed');
                    sound.land();
                    resolve();
                }
            };
            const id = requestAnimationFrame(frame);
            this.rafs.add(id);
        });
    }

    private stopAll() {
        clearInterval(this.spinner);
        this.spinner = undefined;
        for (const id of this.rafs) cancelAnimationFrame(id);
        this.rafs.clear();
    }

    private orderedWindow(count: number): Person[] {
        const people = this.people();
        if (!people.length) return this.pickSequence(count);
        const list: Person[] = [];
        for (let i = 0; i < count; i++) {
            list.push(people[i % people.length]);
        }
        return list;
    }

    private pickSequence(count: number, avoidLastCode?: string, initialPrevCode = ''): Person[] {
        const list: Person[] = [];
        let prevCode = initialPrevCode;
        for (let i = 0; i < count; i++) {
            const avoid = i === count - 1 && avoidLastCode ? avoidLastCode : prevCode;
            const picked = this.random(avoid);
            list.push(picked);
            prevCode = picked.code;
        }
        return list;
    }

    private random(avoidCode?: string): Person {
        const people = this.people();
        if (people.length) {
            for (let attempt = 0; attempt < 5; attempt++) {
                const candidate = people[(Math.random() * people.length) | 0];
                if (!avoidCode || candidate.code !== avoidCode || people.length === 1) {
                    return candidate;
                }
            }
            return people[(Math.random() * people.length) | 0];
        }
        return { code: 'ASGL' + String((Math.random() * 999) | 0).padStart(3, '0'), name: '', department: '' };
    }

    private createCell(p: Person, cls = '') {
        const cell = document.createElement('div');
        cell.className = cls ? `cell ${cls}` : 'cell';

        const codeEl = document.createElement('span');
        codeEl.className = 'c';
        codeEl.textContent = p.code;

        const nameEl = document.createElement('span');
        nameEl.className = 'n';
        nameEl.textContent = [p.name, p.department].filter(Boolean).join(' · ');

        cell.append(codeEl, nameEl);
        return cell;
    }
}

function sharedLength(codes: string[], code: string) {
    const peers = codes.filter((c) => c.length === code.length);
    if (!peers.length) return 0;
    let length = 0;
    while (length < code.length - 2) {
        const same = peers.filter((c) => c[length] === code[length]).length;
        if (same < peers.length * 0.9) break;
        length++;
    }
    return length;
}

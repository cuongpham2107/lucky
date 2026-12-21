import type { Employee } from '../types/models';
import { sound } from './sound';

type Person = Pick<Employee, 'code' | 'name' | 'department'>;

const escape = (s: string) =>
    s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export class ReelMachine {
    constructor(
        private container: HTMLElement,
        private people: () => Person[],
    ) {}

    /** Shows `n` reels slowly drifting through random codes while waiting for the MC. */
    idle(n: number) {
        this.container.className = 'reels' + (n > 1 ? ' multi' : '');
        this.container.innerHTML = Array.from({ length: n }, () => {
            const items = Array.from({ length: 20 }, () => this.random());
            const cells = [...items, ...items].map((p) => this.cell(p)).join('');
            return `<div class="reel idle"><div class="win-line"></div><div class="strip">${cells}</div></div>`;
        }).join('');
    }

    /** Spins one reel per winner, stopping each on its winner; resolves when every reel has landed. */
    async spin(winners: Person[], suspense: 'normal' | 'high' | 'max') {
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

    private spinReel(reel: HTMLElement, winner: Person, steps: number, duration: number, ticking: boolean) {
        return new Promise<void>((resolve) => {
            reel.classList.remove('idle', 'landed');
            const strip = reel.querySelector<HTMLElement>('.strip')!;
            const items = Array.from({ length: steps }, () => this.random());
            strip.innerHTML =
                items.map((p) => this.cell(p)).join('') + this.cell(winner, 'final') + this.cell(this.random());
            strip.style.animation = 'none';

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
                    requestAnimationFrame(frame);
                } else {
                    reel.classList.add('landed');
                    sound.land();
                    resolve();
                }
            };
            requestAnimationFrame(frame);
        });
    }

    private random(): Person {
        const people = this.people();
        if (people.length) return people[(Math.random() * people.length) | 0];
        return { code: 'ASGL' + String((Math.random() * 999) | 0).padStart(3, '0'), name: '', department: '' };
    }

    private cell(p: Person, cls = '') {
        const sub = [p.name, p.department].filter(Boolean).map(escape).join(' · ');
        return `<div class="cell ${cls}"><span class="c">${escape(p.code)}</span><span class="n">${sub}</span></div>`;
    }
}

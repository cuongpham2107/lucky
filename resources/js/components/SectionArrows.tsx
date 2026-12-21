import { useEffect, useRef, useState } from 'react';

const SNAP_QUERY = '(min-width: 1000px) and (min-height: 600px)';

/** Lets an inner panel (winner list, modal) keep its own wheel scrolling. */
function scrollsInside(target: EventTarget | null, deltaY: number) {
    for (let el = target as HTMLElement | null; el && el !== document.body; el = el.parentElement) {
        const { overflowY } = getComputedStyle(el);
        if ((overflowY === 'auto' || overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 1) {
            const atTop = el.scrollTop <= 0;
            const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
            if ((deltaY < 0 && !atTop) || (deltaY > 0 && !atBottom)) return true;
        }
    }
    return false;
}

/**
 * ▲/▼ buttons pinned to the screen edge. The wheel and PageUp/PageDown move a whole
 * section at a time, so the projector never rests half-way between two sections.
 */
export default function SectionArrows({ ids, hidden = false }: { ids: string[]; hidden?: boolean }) {
    const [index, setIndex] = useState(0);
    const indexRef = useRef(0);
    const lockedUntil = useRef(0);
    const pending = useRef(0);

    useEffect(() => {
        const update = () => {
            const probe = innerHeight * 0.35;
            let current = 0;
            ids.forEach((id, i) => {
                const el = document.getElementById(id);
                if (el && el.getBoundingClientRect().top <= probe) current = i;
            });
            indexRef.current = current;
            setIndex(current);
        };
        update();
        addEventListener('scroll', update, { passive: true });
        addEventListener('resize', update);
        return () => {
            removeEventListener('scroll', update);
            removeEventListener('resize', update);
        };
    }, [ids]);

    const go = (step: number) => {
        const locked = performance.now() < lockedUntil.current;
        const from = locked ? pending.current : indexRef.current;
        const top = document.getElementById(ids[from])?.getBoundingClientRect().top ?? 0;
        // Scrolled past a section's top (e.g. down into the footer): going up first returns to that section.
        const next = !locked && step < 0 && top < -10 ? from : Math.min(ids.length - 1, Math.max(0, from + step));
        pending.current = next;
        lockedUntil.current = performance.now() + 850;
        document.getElementById(ids[next])?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (hidden || (e.target as HTMLElement).tagName === 'INPUT') return;
            if (e.code === 'PageDown') {
                e.preventDefault();
                go(1);
            } else if (e.code === 'PageUp') {
                e.preventDefault();
                go(-1);
            }
        };

        const onWheel = (e: WheelEvent) => {
            if (e.ctrlKey || !matchMedia(SNAP_QUERY).matches) return;
            if (hidden) return e.preventDefault();
            if (scrollsInside(e.target, e.deltaY)) return;

            const step = Math.sign(e.deltaY);
            const current = indexRef.current;
            // Past the last section (footer) or above the first, scroll normally.
            if ((step > 0 && current === ids.length - 1 && performance.now() >= lockedUntil.current) || step === 0) {
                return;
            }
            e.preventDefault();
            if (performance.now() < lockedUntil.current || Math.abs(e.deltaY) < 4) return;
            go(step);
        };

        addEventListener('keydown', onKey);
        addEventListener('wheel', onWheel, { passive: false });
        return () => {
            removeEventListener('keydown', onKey);
            removeEventListener('wheel', onWheel);
        };
    });

    return (
        <>
            <button
                className={`section-arrow up ${hidden || index === 0 ? 'off' : ''}`}
                onClick={() => go(-1)}
                aria-label="Section trước"
                title="Section trước (PageUp)"
            >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 15l6-6 6 6" />
                </svg>
            </button>
            <button
                className={`section-arrow down ${hidden || index === ids.length - 1 ? 'off' : ''}`}
                onClick={() => go(1)}
                aria-label="Section tiếp theo"
                title="Section tiếp theo (PageDown)"
            >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 9l6 6 6-6" />
                </svg>
            </button>
        </>
    );
}

import { Head, Link, router, usePage } from '@inertiajs/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import Backdrop from '../components/Backdrop';
import ConfirmModal from '../components/ConfirmModal';
import Decor from '../components/Decor';
import Brand from '../components/Brand';
import PinModal from '../components/PinModal';
import Toast from '../components/Toast';
import ProductArt from '../components/ProductArt';
import SectionArrows from '../components/SectionArrows';
import { money, tierTint } from '../lib/format';
import { confetti } from '../lib/fx';
import { ReelMachine } from '../lib/reels';
import { sound } from '../lib/sound';
import type { Employee, Prize, SharedProps, Winner } from '../types/models';

interface Props {
    prizes: Prize[];
    winners: Winner[];
    employees: Employee[];
}

const SECTIONS = ['top', 'prizes', 'draw', 'fame'];

interface Reveal {
    prize: Prize;
    winners: Winner[];
}

export default function LuckyDraw({ prizes, winners, employees }: Props) {
    const page = usePage<SharedProps>();
    const lockRequired = Boolean(page.props.draw_lock_required);
    const unlocked = Boolean(page.props.draw_unlocked);
    const locked = lockRequired && !unlocked;

    const [pinOpen, setPinOpen] = useState(false);
    const [pinNext, setPinNext] = useState('/');
    const openPin = useCallback((next = '/') => {
        setPinNext(next);
        setPinOpen(true);
    }, []);
    const lockDraw = () => {
        if (spinning) return;
        router.delete('/draw-locks', { preserveScroll: true });
    };

    const [frozen, setFrozen] = useState<Winner[] | null>(null);
    const shown = frozen ?? winners;
    const remaining = useCallback(
        (p: Prize) => Math.max(0, p.quantity - shown.filter((w) => w.prize_id === p.id && !w.absent).length),
        [shown],
    );

    const [currentId, setCurrentId] = useState<number | undefined>(
        () => (prizes.find((p) => remaining(p) > 0) ?? prizes[0])?.id,
    );
    const current = prizes.find((p) => p.id === currentId);
    const left = current ? remaining(current) : 0;

    const [spinning, setSpinning] = useState(false);
    const [shuffling, setShuffling] = useState(false);
    const [shuffleCount, setShuffleCount] = useState(0);
    const [shufflePanel, setShufflePanel] = useState<{
        mode: 'mixing' | 'done';
        slots: Employee[];
        total: number;
        round: number;
    } | null>(null);
    const [reveal, setReveal] = useState<Reveal | null>(null);
    const [error, setError] = useState('');
    const [soundOn, setSoundOn] = useState(true);
    const [musicOn, setMusicOn] = useState(true);

    // The page opens as a presentation on its first section. Browsers only allow audio and fullscreen
    // after a gesture, so the first click or key starts the music and goes fullscreen.
    useEffect(() => {
        history.scrollRestoration = 'manual';
        // Inertia restores the last scroll position on reload; jump back to the top once it has.
        scrollTo(0, 0);
        const top = setTimeout(() => scrollTo({ top: 0, behavior: 'instant' }), 60);

        const start = () => {
            sound.unlock();
            if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.().catch(() => {});
        };
        window.addEventListener('pointerdown', start, { once: true });
        window.addEventListener('keydown', start, { once: true });
        return () => {
            clearTimeout(top);
            window.removeEventListener('pointerdown', start);
            window.removeEventListener('keydown', start);
        };
    }, []);
    const [scrolled, setScrolled] = useState(false);
    const [presenting, setPresenting] = useState(true);

    const reelsRef = useRef<HTMLDivElement>(null);
    const confettiRef = useRef<HTMLCanvasElement>(null);
    const machine = useRef<ReelMachine | null>(null);
    const stageRef = useRef<HTMLDivElement>(null);
    const spotRef = useRef<HTMLDivElement>(null);
    const [stage, setStage] = useState<{ prize: Prize; count: number; pool: number } | null>(null);
    const peopleRef = useRef<Employee[]>(employees);
    const shuffleCloseTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const shuffleMixTimer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

    const byValue = useMemo(() => [...prizes].sort((a, b) => b.position - a.position), [prizes]);
    const totalValue = prizes.reduce((sum, p) => sum + p.price * p.quantity, 0);
    const totalQty = prizes.reduce((sum, p) => sum + p.quantity, 0);
    const drawnIds = useMemo(() => new Set(winners.map((w) => w.employee_id)), [winners]);
    const eligibleEmployees = useMemo(() => employees.filter((e) => !drawnIds.has(e.id)), [employees, drawnIds]);
    const eligible = eligibleEmployees.length;
    peopleRef.current = eligibleEmployees.length ? eligibleEmployees : employees;

    useEffect(() => {
        machine.current = new ReelMachine(reelsRef.current!, () => peopleRef.current);
    }, []);

    useEffect(() => {
        if (!spinning && !shuffling) machine.current?.idle(1);
    }, [currentId, spinning, shuffling, eligibleEmployees]);

    useEffect(() => {
        return () => {
            clearTimeout(shuffleCloseTimer.current);
            clearInterval(shuffleMixTimer.current);
        };
    }, []);

    const selectPrize = (id: number) => {
        if (spinning) return;
        setCurrentId(id);
        setError('');
    };

    const [notice, setNotice] = useState<{ text: string; at: number } | null>(null);
    useEffect(() => {
        if (typeof page.flash?.toast === 'string') {
            setNotice({ text: page.flash.toast, at: Date.now() });
        }
    }, [page.flash]);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (params.get('unlock') === '1' && locked) {
            const next = params.get('next') === '/admin' ? '/admin' : '/';
            openPin(next);
            history.replaceState(null, '', '/');
        }
    }, [locked, openPin]);

    const [resetTarget, setResetTarget] = useState<Prize | null>(null);
    const [resetting, setResetting] = useState(false);

    const resetPrize = () => {
        if (!current || spinning || busy.current) return;
        if (locked) {
            openPin('/');
            return;
        }
        setResetTarget(current);
    };

    const confirmResetPrize = () => {
        if (!resetTarget || resetting) return;
        setResetting(true);
        router.post(
            '/draw-resets',
            { prize_id: resetTarget.id },
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: (page) => {
                    const toast = page.flash?.toast;
                    setNotice({ text: typeof toast === 'string' ? toast : 'Đã reset giải', at: Date.now() });
                    setResetTarget(null);
                },
                onFinish: () => setResetting(false),
            },
        );
    };

    // State updates land a render later; the ref closes the gap so two quick presses can't draw twice.
    const busy = useRef(false);
    const closeShufflePanel = useCallback(() => {
        clearTimeout(shuffleCloseTimer.current);
        setShufflePanel((prev) => (prev?.mode === 'done' ? null : prev));
    }, []);

    const shuffleRoster = () => {
        if (busy.current || spinning || shuffling || reveal || !eligibleEmployees.length) return;
        if (locked) {
            openPin('/');
            return;
        }
        sound.unlock();
        sound.shuffle();

        clearTimeout(shuffleCloseTimer.current);
        clearInterval(shuffleMixTimer.current);
        busy.current = true;
        setShuffling(true);
        setError('');

        const scrambleAll = (source: Employee[]) => {
            const copy = [...source];
            for (let i = copy.length - 1; i > 0; i--) {
                const j = (Math.random() * (i + 1)) | 0;
                [copy[i], copy[j]] = [copy[j], copy[i]];
            }
            return copy;
        };

        const nextRound = shuffleCount + 1;
        setShufflePanel({
            mode: 'mixing',
            slots: scrambleAll(eligibleEmployees),
            total: eligibleEmployees.length,
            round: nextRound,
        });
        machine.current?.shuffleBurst(1350);

        shuffleMixTimer.current = setInterval(() => {
            setShufflePanel((prev) => (prev ? { ...prev, slots: scrambleAll(eligibleEmployees) } : prev));
        }, 110);

        const startedAt = performance.now();

        router.post(
            '/employee-shuffles',
            {},
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: (nextPage) => {
                    const nextProps = nextPage.props as unknown as Props;
                    const nextDrawn = new Set((nextProps.winners ?? winners).map((w) => w.employee_id));
                    const nextEligible = (nextProps.employees ?? employees).filter((e) => !nextDrawn.has(e.id));
                    const wait = Math.max(0, 1350 - (performance.now() - startedAt));

                    setTimeout(() => {
                        clearInterval(shuffleMixTimer.current);
                        setShuffleCount(nextRound);
                        setShufflePanel({
                            mode: 'done',
                            slots: nextEligible,
                            total: nextEligible.length,
                            round: nextRound,
                        });
                        sound.land();
                        busy.current = false;
                        setShuffling(false);

                        shuffleCloseTimer.current = setTimeout(() => {
                            setShufflePanel(null);
                        }, 5000);
                    }, wait);
                },
                onError: (errors) => {
                    clearInterval(shuffleMixTimer.current);
                    setError(Object.values(errors)[0] ?? 'Không xáo trộn được danh sách');
                    setShufflePanel(null);
                    busy.current = false;
                    setShuffling(false);
                },
            },
        );
    };

    const spin = (prize = current, fromReveal = false) => {
        if (busy.current || spinning || shuffling || (reveal && !fromReveal) || !prize || remaining(prize) === 0)
            return;
        if (locked) {
            openPin('/');
            return;
        }
        clearTimeout(shuffleCloseTimer.current);
        setShufflePanel(null);
        sound.unlock();

        busy.current = true;
        setSpinning(true);
        setFrozen(winners);
        setError('');

        router.post(
            '/draws',
            { prize_id: prize.id, count: 1 },
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: (page) => void land(prize, (page.flash?.drawn ?? []) as Winner[]),
                onError: (errors) => {
                    setError(Object.values(errors)[0] ?? 'Không quay được');
                    busy.current = false;
                    setSpinning(false);
                    setFrozen(null);
                },
            },
        );
    };

    const land = async (prize: Prize, drawn: Winner[]) => {
        const suspense = prize.position >= 5 ? 'max' : prize.position >= 4 ? 'high' : 'normal';
        const pool = employees.filter((e) => !drawnIds.has(e.id));
        setStage({ prize, count: drawn.length, pool: pool.length });
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);

        const stageMachine = new ReelMachine(spotRef.current!, () => pool);
        sound.duck(true);
        sound.spinMusic(true);
        sound.drum(true);
        await stageMachine.spinStage(
            stageRef.current!,
            spotRef.current!,
            drawn.map((w) => w.employee!),
            suspense,
        );
        sound.drum(false);
        sound.spinMusic(false);

        setStage(null);
        stageMachine.clear(stageRef.current, spotRef.current);
        busy.current = false;
        setSpinning(false);
        setFrozen(null);
        setReveal({ prize, winners: drawn });
        sound.fanfare();
        sound.duck(false);
        confetti(confettiRef.current!, prize.position >= 4 ? 9000 : 5000);
    };

    // The prize the next spin should draw: the current one until it runs out, then the next with places left.
    const upNext = current && remaining(current) > 0 ? current : prizes.find((p) => remaining(p) > 0);

    const closeReveal = () => {
        if (!reveal) return;
        setReveal(null);
        if (upNext && upNext !== current) selectPrize(upNext.id);
    };

    /** The celebration stays on screen until the MC moves on, which closes it and draws straight away. */
    const continueDraw = () => {
        if (!reveal) return;
        setReveal(null);
        if (!upNext) return;
        setCurrentId(upNext.id);
        spin(upNext, true);
    };

    const togglePresent = () => {
        if (!document.fullscreenElement) {
            setPresenting(true);
            void document.documentElement.requestFullscreen?.();
        } else {
            setPresenting(false);
            void document.exitFullscreen?.();
        }
    };

    // Keyboard remote for the MC: Space spins, S shuffles, arrows switch prize, F fullscreen...
    const keys = useRef({
        spin,
        shuffleRoster,
        closeShufflePanel,
        shuffleMode: shufflePanel?.mode ?? null,
        closeReveal,
        continueDraw,
        selectPrize,
        togglePresent,
        pinOpen,
        setPinOpen,
        resetOpen: Boolean(resetTarget),
        closeReset: () => !resetting && setResetTarget(null),
    });
    keys.current = {
        spin,
        shuffleRoster,
        closeShufflePanel,
        shuffleMode: shufflePanel?.mode ?? null,
        closeReveal,
        continueDraw,
        selectPrize,
        togglePresent,
        pinOpen,
        setPinOpen,
        resetOpen: Boolean(resetTarget),
        closeReset: () => !resetting && setResetTarget(null),
    };
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const k = keys.current;
            if (k.pinOpen) {
                if (e.code === 'Escape') k.setPinOpen(false);
                return;
            }
            if (k.resetOpen) {
                if (e.code === 'Escape') k.closeReset();
                return;
            }
            if ((e.target as HTMLElement).tagName === 'INPUT' || e.repeat) return;
            if (e.code === 'KeyS') {
                e.preventDefault();
                k.shuffleRoster();
            } else if (e.code === 'Space' || e.code === 'Enter') {
                e.preventDefault();
                if (k.shuffleMode === 'mixing') return;
                if (document.querySelector('.overlay.show')) k.continueDraw();
                else k.spin();
            } else if (e.code === 'Escape') {
                if (k.shuffleMode === 'done') k.closeShufflePanel();
                else k.closeReveal();
            } else if (e.code === 'KeyF') k.togglePresent();
            else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
                e.preventDefault();
                const i = prizes.findIndex((p) => p.id === currentId);
                const next = prizes[(i + (e.code === 'ArrowDown' ? 1 : -1) + prizes.length) % prizes.length];
                k.selectPrize(next.id);
            }
        };
        addEventListener('keydown', onKey);
        return () => removeEventListener('keydown', onKey);
    }, [prizes, currentId]);

    // Picks up roster uploads and results from the admin page...
    useEffect(() => {
        const timer = setInterval(() => {
            if (!spinning && !shuffling && !reveal) router.reload({ only: ['prizes', 'winners', 'employees'] });
        }, 5000);
        return () => clearInterval(timer);
    }, [spinning, shuffling, reveal]);

    useEffect(() => {
        const onScroll = () => setScrolled(scrollY > 30);
        const onFs = () => {
            if (document.fullscreenElement) setPresenting(true);
        };
        addEventListener('scroll', onScroll, { passive: true });
        document.addEventListener('fullscreenchange', onFs);
        const io = new IntersectionObserver(
            (entries) => entries.forEach((en) => en.isIntersecting && en.target.classList.add('in')),
            { threshold: 0.12 },
        );
        document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
        return () => {
            removeEventListener('scroll', onScroll);
            document.removeEventListener('fullscreenchange', onFs);
            io.disconnect();
        };
    }, []);

    useEffect(() => {
        document.body.classList.toggle('present', presenting);
    }, [presenting]);

    useEffect(() => {
        document.body.classList.toggle('stage-active', Boolean(stage));
        return () => document.body.classList.remove('stage-active');
    }, [stage]);

    const top = byValue[0];
    const currentWinners = current ? shown.filter((w) => w.prize_id === current.id) : [];
    const currentWon = currentWinners.filter((w) => !w.absent).length;
    const totalWon = shown.filter((w) => !w.absent).length;
    const currentProgress = current && current.quantity > 0 ? Math.min(100, (currentWon / current.quantity) * 100) : 0;

    return (
        <>
            <Head title="ASGL Year End Party 2026 · Lucky Draw" />
            <Backdrop />
            <Decor />

            <nav className={`nav ${scrolled ? 'scrolled' : ''}`}>
                <a href="#top">
                    <Brand subtitle="Year End Party 2026" />
                </a>
                <div className="nav-links">
                    <a href="#prizes">Giải thưởng</a>
                    <a href="#draw">Quay số</a>
                    <a href="#fame">Vinh danh</a>
                    <Link
                        href="/admin"
                        onClick={(e) => {
                            if (locked) {
                                e.preventDefault();
                                openPin('/admin');
                            }
                        }}
                    >
                        Quản trị
                    </Link>
                    {lockRequired &&
                        (locked ? (
                            <button className="pill" onClick={() => openPin('/')} title="Nhập mã kích hoạt để quay số">
                                🔒 Kích hoạt
                            </button>
                        ) : (
                            <button className="pill" onClick={lockDraw} title="Khóa quyền quay số">
                                🔓 Khóa lại
                            </button>
                        ))}
                    <button
                        className="icon-btn"
                        title="Bật/tắt nhạc nền"
                        aria-label={musicOn ? 'Tắt nhạc nền' : 'Bật nhạc nền'}
                        aria-pressed={musicOn}
                        onClick={() => {
                            sound.unlock();
                            setMusicOn(sound.toggleMusic());
                        }}
                    >
                        <svg viewBox="0 0 24 24" aria-hidden="true" className={musicOn ? '' : 'off'}>
                            <path d="M9 18V5l12-2v13" />
                            <circle cx="6" cy="18" r="3" />
                            <circle cx="18" cy="16" r="3" />
                        </svg>
                    </button>
                    <button
                        className="icon-btn"
                        title="Bật/tắt âm thanh"
                        aria-label={soundOn ? 'Tắt âm thanh' : 'Bật âm thanh'}
                        onClick={() => {
                            sound.unlock();
                            setSoundOn(sound.toggle());
                        }}
                    >
                        <svg viewBox="0 0 24 24" aria-hidden="true" className={soundOn ? '' : 'off'}>
                            <path d="M11 5 6 9H2v6h4l5 4z" />
                            {soundOn ? (
                                <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />
                            ) : (
                                <path d="m22 9-6 6M16 9l6 6" />
                            )}
                        </svg>
                    </button>
                    <button className="pill" onClick={togglePresent} title="Toàn màn hình (F)">
                        Trình chiếu
                    </button>
                </div>
            </nav>

            <header className="hero" id="top">
                <div className="reveal">
                    <img
                        className="hero-logo"
                        src="/img/brand/asg-logo-white.png"
                        alt="Công ty Cổ phần Logistics ASG"
                        width={2481}
                        height={565}
                    />
                    <h1>
                        <span className="year">Year End Party</span>
                        <Flaps text="2026" className="line2" />
                    </h1>
                    <p className="lead">
                        Cảm ơn mỗi chuyến hàng, mỗi ca trực và mỗi nụ cười của <b>đại gia đình ASGL</b> trong suốt một
                        năm qua. Đêm nay, may mắn sẽ gọi tên bạn!
                    </p>
                    <div className="cta-row">
                        <a href="#draw" className="btn btn-gold">
                            Bắt đầu quay số
                        </a>
                        <a href="#prizes" className="btn btn-ghost">
                            Xem giải thưởng
                        </a>
                    </div>
                    <dl className="hero-stats" translate="no">
                        <div>
                            <dt>đồng nghiệp tham gia</dt>
                            <dd>{employees.length.toLocaleString('vi-VN')}</dd>
                        </div>
                        <div>
                            <dt>phần quà</dt>
                            <dd>{totalQty}</dd>
                        </div>
                        <div>
                            <dt>tổng giá trị</dt>
                            <dd>
                                {(totalValue / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}
                                <small> triệu</small>
                            </dd>
                        </div>
                    </dl>
                </div>
                <div className="hero-visual reveal">
                    {top && (
                        <figure className="hero-feature">
                            <div className="hero-glow" />
                            <div className="hero-ring" />
                            <div className="hero-podium" />
                            <ProductArt prize={top} />
                            <figcaption className="hero-ribbon">
                                <QtyTag prize={top} />
                                <span>
                                    <small>{top.title}</small>
                                    <b>{top.product.replace(/\s*\(.*\)/, '')}</b>
                                </span>
                            </figcaption>
                        </figure>
                    )}
                    <ul className="hero-row">
                        {byValue.slice(1, 5).map((p) => (
                            <li key={p.id} className="hero-tile">
                                <QtyTag prize={p} />
                                <ProductArt prize={p} />
                                <span className="tier-name">{p.title.replace(/^Giải\s*/, '')}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </header>

            <section className="block" id="prizes">
                <SectionHead>Quà tặng tri ân cuối năm</SectionHead>
                <p className="sec-sub">
                    {totalQty} phần quà, tổng giá trị <b className="sub-total">{money(totalValue)}</b>
                </p>
                <div className="prize-grid">
                    {byValue.map((p, i) => (
                        <PrizeCard key={p.id} prize={p} featured={i === 0} />
                    ))}
                </div>
            </section>

            <section className="block" id="draw">
                <SectionHead>Vòng quay may mắn</SectionHead>
                <div className="stage">
                    <aside className="panel prizes-panel">
                        <div className="panel-head">
                            <h4>Chọn giải</h4>
                            <span className="panel-badge">
                                {totalWon}/{totalQty} đã trao
                            </span>
                        </div>
                        <div className="tier-list">
                            {prizes.map((p) => {
                                const rem = remaining(p);
                                return (
                                    <button
                                        key={p.id}
                                        className={`tier-btn ${p.id === currentId ? 'active' : ''} ${rem === 0 ? 'done' : ''}`}
                                        onClick={() => selectPrize(p.id)}
                                    >
                                        <ProductArt prize={p} />
                                        <div className="tier-copy">
                                            <b>{p.title}</b>
                                            <small>{p.product}</small>
                                        </div>
                                        <span className="left">{rem === 0 ? '✓ Xong' : `${rem}/${p.quantity}`}</span>
                                    </button>
                                );
                            })}
                        </div>
                        <div className="hint">
                            <span>
                                <kbd>Space</kbd> Quay số
                            </span>
                            <span>
                                <kbd>S</kbd> Xáo trộn
                            </span>
                            <span>
                                <kbd>↑</kbd>
                                <kbd>↓</kbd> Đổi giải
                            </span>
                            <span>
                                <kbd>F</kbd> Toàn màn
                            </span>
                        </div>
                    </aside>

                    <div className={`machine ${spinning ? 'spinning' : ''} ${shuffling ? 'shuffling' : ''}`}>
                        <Bulbs />
                        {current && (
                            <div className="m-head">
                                <div className="m-art">
                                    <ProductArt prize={current} />
                                </div>
                                <div className="m-title">
                                    <div className="tier-name gold-text">{current.title}</div>
                                    <div className="prod">{current.product}</div>
                                    <div className="meta">
                                        <span className="meta-pill">
                                            Trị giá <b>{money(current.price)}</b>
                                        </span>
                                        <span className="meta-pill">
                                            {left > 0 ? (
                                                <>
                                                    Còn <b>{left}</b>/{current.quantity} giải
                                                </>
                                            ) : (
                                                <>
                                                    Đã trao đủ <b>{current.quantity}</b> giải
                                                </>
                                            )}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}
                        <div className="reels" ref={reelsRef} />
                        <div className="m-foot">
                            <div className="controls">
                                <button
                                    className="shuffle-btn"
                                    onClick={shuffleRoster}
                                    disabled={spinning || shuffling || !eligible}
                                    title="Xáo trộn ngẫu nhiên thứ tự toàn bộ nhân viên trước khi quay (S)"
                                >
                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                        <path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
                                    </svg>
                                    <span>{shuffling ? 'Đang xáo…' : 'Xáo trộn'}</span>
                                </button>
                                <button
                                    className="spin-btn"
                                    onClick={() => spin()}
                                    disabled={spinning || shuffling || left === 0}
                                >
                                    {left === 0
                                        ? 'Đã quay xong'
                                        : spinning
                                          ? 'Đang quay…'
                                          : locked
                                            ? '🔒 Kích hoạt để quay'
                                            : 'Quay số'}
                                </button>
                                <span className="controls-spacer" aria-hidden="true" />
                            </div>
                            <div className={`status ${error || !employees.length ? 'err' : ''}`} aria-live="polite">
                                {error ||
                                    (!employees.length
                                        ? '⚠️ Chưa có danh sách nhân viên — vào trang Quản trị để upload Excel'
                                        : shuffling
                                          ? `🔀 Đang xáo trộn ngẫu nhiên ${eligible.toLocaleString('vi-VN')} nhân viên…`
                                          : locked
                                            ? `🔒 Nhập mã kích hoạt để quay · ${eligible.toLocaleString('vi-VN')} người đủ điều kiện · còn ${left} giải`
                                            : `${eligible.toLocaleString('vi-VN')} người đủ điều kiện · còn ${left} giải${
                                                  shuffleCount > 0 ? ` · đã xáo trộn ${shuffleCount} lần` : ''
                                              }`)}
                            </div>
                        </div>
                    </div>

                    <aside className="panel winners-panel">
                        <div className="panel-head">
                            <h4>{current?.title}</h4>
                            <span className="panel-badge">
                                {currentWon}/{current?.quantity ?? 0}
                            </span>
                        </div>
                        <div className="panel-progress" aria-hidden="true">
                            <span style={{ width: `${currentProgress}%` }} />
                        </div>
                        <div className="wlist">
                            {currentWinners.length ? (
                                <>
                                    {currentWinners.map((w, i) => (
                                        <div key={w.id} className={`witem ${w.absent ? 'void' : ''}`}>
                                            <span className="no">{i + 1}</span>
                                            <div className="wcopy">
                                                <b>{w.employee?.code}</b>
                                                <small>
                                                    {[w.employee?.name, w.employee?.department, w.absent && 'vắng mặt']
                                                        .filter(Boolean)
                                                        .join(' · ')}
                                                </small>
                                            </div>
                                        </div>
                                    ))}
                                    {left > 0 && <div className="wmore">Còn {left} giải chưa quay</div>}
                                </>
                            ) : (
                                <div className="empty">
                                    Chưa có người trúng giải.
                                    <br />
                                    Nhấn <b>Quay số</b> để bắt đầu!
                                </div>
                            )}
                        </div>
                        {currentWinners.length > 0 && !spinning && (
                            <button
                                className="reset-prize"
                                onClick={resetPrize}
                                title="Xoá kết quả giải này để quay lại"
                            >
                                ↺ Quay lại giải này
                            </button>
                        )}
                    </aside>
                </div>
            </section>

            <section className="block" id="fame">
                <SectionHead>Bảng vinh danh</SectionHead>
                <p className="sec-sub">Chúc mừng những chủ nhân may mắn của đêm Gala ASGL 2026.</p>
                <div className="fame">
                    {byValue.map((p) => {
                        const won = shown.filter((w) => w.prize_id === p.id && !w.absent);
                        return (
                            <div className="fame-row" key={p.id}>
                                <div className="head">
                                    <ProductArt prize={p} />
                                    <div>
                                        <b className="gold-text">{p.title}</b>
                                        <small>{p.product}</small>
                                    </div>
                                </div>
                                <div className="chips">
                                    {won.map((w) => (
                                        <div className="chip" key={w.id}>
                                            <b>{w.employee?.code}</b>
                                            <small>{w.employee?.name || '\u00a0'}</small>
                                        </div>
                                    ))}
                                    {Array.from({ length: Math.max(0, p.quantity - won.length) }, (_, i) => (
                                        <div className="chip pending" key={`p${i}`}>
                                            ?
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>

            <footer>
                <img className="footer-logo" src="/img/brand/asg-logo.png" alt="ASG" />
                <b>ASG Logistics</b>, Year End Party 2026. Chúc mừng năm mới 2027, an khang thịnh vượng!
            </footer>

            <div className={`spin-stage ${stage ? 'show' : ''}`} ref={stageRef}>
                <div className="ss-beams" />
                {stage && <Decor />}
                {stage && (
                    <div className="ss-topbar">
                        <span className="ss-kicker">
                            Đang quay {stage.count > 1 ? `${stage.count} người may mắn` : '1 người may mắn'}
                        </span>
                        <div className="ss-count">
                            <b>{stage.pool.toLocaleString('vi-VN')}</b>
                            <small>người đang tham gia</small>
                        </div>
                    </div>
                )}
                <div className="ss-main">
                    {stage && (
                        <header className="ss-hero">
                            <div className="ss-art">
                                <ProductArt prize={stage.prize} />
                            </div>
                            <div className="ss-info">
                                <h2>{stage.prize.title}</h2>
                                <p>{stage.prize.product}</p>
                                <span className="ss-price">
                                    Trị giá <b>{money(stage.prize.price)}</b>
                                </span>
                            </div>
                        </header>
                    )}
                    <div className="ss-spot" ref={spotRef} translate="no" aria-live="polite" />
                </div>
            </div>

            <div className={`overlay ${reveal ? 'show' : ''}`}>
                <div className="rays" />
                {reveal && (
                    <div className="ov-card">
                        <div className="sub">
                            <b>{reveal.prize.title}</b>
                            <i aria-hidden="true">·</i>
                            <span>{reveal.prize.product}</span>
                        </div>
                        <div className="congrats gold-text">Chúc mừng!</div>
                        <div className="ov-media">
                            <ProductArt prize={reveal.prize} />
                        </div>
                        <div className={`ov-winners ${reveal.winners.length > 2 ? 'many' : ''}`}>
                            {reveal.winners.map((w, i) => (
                                <div className="ov-w" key={w.id} style={{ animationDelay: `${0.3 + i * 0.12}s` }}>
                                    <b className="gold-text">{w.employee?.code}</b>
                                    <span>{w.employee?.name}</span>
                                    {w.employee?.department && <small>{w.employee.department}</small>}
                                </div>
                            ))}
                        </div>
                        <div className="ov-close">
                            {upNext ? (
                                <button className="spin-btn ov-next" onClick={continueDraw}>
                                    Quay tiếp
                                    <small>
                                        {upNext.title}, còn {remaining(upNext)} giải
                                    </small>
                                </button>
                            ) : (
                                <button className="btn btn-gold" onClick={closeReveal}>
                                    Đã quay hết giải, xem bảng vinh danh
                                </button>
                            )}
                            <button className="ov-dismiss" onClick={closeReveal} title="Đóng mà không quay (Esc)">
                                Đóng
                            </button>
                        </div>
                    </div>
                )}
            </div>
            <canvas id="confetti" ref={confettiRef} />
            <SectionArrows ids={SECTIONS} hidden={spinning || !!reveal || !!shufflePanel} />

            {shufflePanel && (
                <div
                    className={`shuffle-overlay ${shufflePanel.mode}`}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Xáo trộn danh sách nhân viên"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) closeShufflePanel();
                    }}
                >
                    <div className="shuffle-card">
                        <span className="shuffle-kicker">
                            {shufflePanel.mode === 'mixing'
                                ? 'Đang xáo trộn danh sách…'
                                : `✓ Đã xáo trộn · Lần #${shufflePanel.round}`}
                        </span>
                        <h3>
                            {shufflePanel.mode === 'mixing'
                                ? 'Đang đảo thứ tự toàn bộ danh sách'
                                : 'Thứ tự danh sách mới đã sẵn sàng!'}
                        </h3>
                        <p className="shuffle-sub">
                            Hiển thị toàn bộ {shufflePanel.total.toLocaleString('vi-VN')} nhân viên đủ điều kiện
                        </p>
                        <div
                            className={`shuffle-grid ${shufflePanel.slots.length > 60 ? 'dense' : ''}`}
                            translate="no"
                            onWheel={() => clearTimeout(shuffleCloseTimer.current)}
                            onPointerDown={() => clearTimeout(shuffleCloseTimer.current)}
                        >
                            {shufflePanel.slots.map((emp, idx) => (
                                <div key={idx} className="shuffle-slot">
                                    <span className="slot-no">#{idx + 1}</span>
                                    <div className="slot-body">
                                        <b>{emp.code}</b>
                                        <small>{emp.name || emp.department || '\u00a0'}</small>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="shuffle-actions">
                            <button
                                className="shuffle-btn sm"
                                onClick={shuffleRoster}
                                disabled={shufflePanel.mode === 'mixing'}
                            >
                                🔀 Xáo trộn tiếp (S)
                            </button>
                            {left > 0 && (
                                <button
                                    className="btn btn-gold sm"
                                    onClick={() => spin()}
                                    disabled={shufflePanel.mode === 'mixing'}
                                >
                                    Quay số ngay (Space)
                                </button>
                            )}
                            <button
                                className="ov-dismiss"
                                onClick={closeShufflePanel}
                                disabled={shufflePanel.mode === 'mixing'}
                            >
                                Đóng (Esc)
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <PinModal open={pinOpen} next={pinNext} onClose={() => setPinOpen(false)} />
            <ConfirmModal
                open={Boolean(resetTarget)}
                title={resetTarget ? `Reset ${resetTarget.title}?` : ''}
                message="Kết quả của giải này sẽ bị xoá để quay lại từ đầu."
                confirmLabel="Xoá & quay lại"
                busy={resetting}
                onConfirm={confirmResetPrize}
                onClose={() => !resetting && setResetTarget(null)}
            />
            <Toast message={notice?.text} stamp={notice?.at} />
        </>
    );
}

function SectionHead({ children }: { children: React.ReactNode }) {
    return (
        <div className="sec-head reveal">
            <h2>{children}</h2>
        </div>
    );
}

function QtyTag({ prize }: { prize: Prize }) {
    return (
        <span className="qty-tag" translate="no" title={`${prize.quantity} giải`}>
            ×{prize.quantity}
        </span>
    );
}

function Flaps({ text, className = '' }: { text: string; className?: string }) {
    return (
        <span className={`flaps ${className}`} aria-label={text}>
            {text.split('').map((ch, i) => (
                <span className="flap" key={i} aria-hidden="true" style={{ '--i': i } as React.CSSProperties}>
                    {ch}
                </span>
            ))}
        </span>
    );
}

function PrizeCard({ prize, featured }: { prize: Prize; featured: boolean }) {
    const [tint, color] = tierTint(prize.art);
    const pic = (
        <div className="pic">
            <ProductArt prize={prize} />
        </div>
    );
    const body = (
        <div>
            <span className="tier">{prize.title}</span>
            <h3>{prize.product}</h3>
            <div className="price">
                <b className="gold-text">{money(prize.price)}</b>
                <span>{prize.quantity} giải</span>
            </div>
        </div>
    );

    return (
        <article
            className={`pcard reveal ${featured ? 'featured' : ''}`}
            style={{ '--tint': tint, '--tc': color } as React.CSSProperties}
        >
            <div className="qty">{prize.quantity}</div>
            {featured ? (
                <>
                    {body}
                    {pic}
                </>
            ) : (
                <>
                    {pic}
                    {body}
                </>
            )}
        </article>
    );
}

function Bulbs() {
    const bulbs: React.CSSProperties[] = [];
    for (let i = 0; i < 18; i++) {
        bulbs.push({ left: `${(i / 17) * 100}%`, top: 0 }, { left: `${(i / 17) * 100}%`, bottom: 0 });
    }
    for (let i = 1; i < 8; i++) {
        bulbs.push({ top: `${(i / 8) * 100}%`, left: 0 }, { top: `${(i / 8) * 100}%`, right: 0 });
    }

    return (
        <div className="bulbs">
            {bulbs.map((style, i) => (
                <i key={i} style={style} />
            ))}
        </div>
    );
}

import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

import Backdrop from '../components/Backdrop';
import ConfirmModal from '../components/ConfirmModal';
import Toast from '../components/Toast';
import Brand from '../components/Brand';
import { money } from '../lib/format';
import type { Employee, Prize, SharedProps, Winner } from '../types/models';

interface Props {
    prizes: Prize[];
    winners: Winner[];
    employees: Employee[];
}

export default function Admin({ prizes, winners, employees }: Props) {
    const page = usePage<SharedProps>();
    const flash = page.flash;
    const [toast, setToast] = useState<{ text: string; at: number } | null>(null);
    // A new flash object arrives once per response; ordinary re-renders must not re-show the toast.
    useEffect(() => {
        if (typeof flash?.toast === 'string') setToast({ text: flash.toast, at: Date.now() });
    }, [flash]);
    const errors = page.props.errors as Record<string, string> | undefined;
    const lockRequired = Boolean(page.props.draw_lock_required);

    return (
        <>
            <Head title="Quản trị · ASGL Lucky Draw" />
            <Backdrop />
            <nav className="nav scrolled">
                <Link href="/">
                    <Brand subtitle="Quản trị Lucky Draw" />
                </Link>
                <div className="nav-links">
                    <Link href="/" className="pill">
                        ← Màn hình trình chiếu
                    </Link>
                    {lockRequired && (
                        <button
                            className="pill"
                            onClick={() => router.delete('/draw-locks')}
                            title="Khóa quyền quay số và quản trị"
                        >
                            🔓 Khóa lại
                        </button>
                    )}
                </div>
            </nav>

            <div className="admin-wrap">
                <Toast message={toast?.text} stamp={toast?.at} />
                <Toast message={errors?.winner} />
                <div className="grid2">
                    <ImportPanel />
                    <OverviewPanel prizes={prizes} winners={winners} employees={employees} />
                    <WinnersPanel prizes={prizes} winners={winners} />
                    <EmployeesPanel employees={employees} />
                    <PrizesPanel prizes={prizes} />
                </div>
            </div>
        </>
    );
}

function ImportPanel() {
    const form = useForm<{ file: File | null }>({ file: null });
    const [over, setOver] = useState(false);

    const upload = (file?: File) => {
        if (!file) return;
        form.transform(() => ({ file }));
        form.post('/employee-imports', { forceFormData: true, preserveScroll: true });
    };

    return (
        <section className="panel">
            <h2>1. Danh sách nhân viên</h2>
            <p className="d">
                Upload file Excel (.xlsx, .xls) hoặc .csv. Cột bắt buộc: <b>Mã NV</b>; tuỳ chọn: <b>Họ và tên</b>,{' '}
                <b>Phòng ban</b>. Không có dòng tiêu đề thì hiểu cột A = mã, B = tên, C = phòng ban. Upload lại sẽ thay
                danh sách cũ, nhưng vẫn giữ những người đã trúng giải.
            </p>
            <label
                className={`drop ${over ? 'over' : ''}`}
                onDragOver={(e) => {
                    e.preventDefault();
                    setOver(true);
                }}
                onDragLeave={() => setOver(false)}
                onDrop={(e) => {
                    e.preventDefault();
                    setOver(false);
                    upload(e.dataTransfer.files[0]);
                }}
            >
                <input
                    type="file"
                    hidden
                    accept=".xlsx,.xls,.xlsm,.ods,.csv"
                    onChange={(e) => {
                        upload(e.target.files?.[0]);
                        e.target.value = '';
                    }}
                />
                <div style={{ fontSize: 40 }}>📄</div>
                <b>{form.processing ? 'Đang nhập…' : 'Kéo thả file Excel vào đây'}</b>
                <span>hoặc bấm để chọn file</span>
            </label>
            <div className="row" style={{ marginTop: 14 }}>
                <a className="btn btn-ghost sm" href="/employee-template">
                    ⬇ Tải file mẫu
                </a>
            </div>
            {form.errors.file && <div className="err-text">{form.errors.file}</div>}
        </section>
    );
}

function OverviewPanel({ prizes, winners, employees }: Props) {
    const valid = winners.filter((w) => !w.absent);
    const drawn = new Set(winners.map((w) => w.employee_id));
    const [pendingReset, setPendingReset] = useState<{ prize?: Prize; all?: boolean } | null>(null);
    const [resetting, setResetting] = useState(false);

    const resetPrize = (p: Prize) => setPendingReset({ prize: p });
    const reset = () => setPendingReset({ all: true });

    const confirmReset = () => {
        if (!pendingReset || resetting) return;
        setResetting(true);
        const body = pendingReset.prize ? { prize_id: pendingReset.prize.id } : {};
        router.post('/draw-resets', body, {
            preserveScroll: true,
            onSuccess: () => setPendingReset(null),
            onFinish: () => setResetting(false),
        });
    };

    return (
        <section className="panel">
            <h2>2. Tổng quan</h2>
            <div className="kpi">
                <Kpi value={employees.length} label="Nhân viên" />
                <Kpi value={employees.filter((e) => !drawn.has(e.id)).length} label="Còn đủ điều kiện" />
                <Kpi value={valid.length} label="Đã trúng" />
            </div>
            <table>
                <thead>
                    <tr>
                        <th>Giải</th>
                        <th>Phần thưởng</th>
                        <th>Đã quay</th>
                        <th />
                    </tr>
                </thead>
                <tbody>
                    {[...prizes].reverse().map((p) => (
                        <tr key={p.id}>
                            <td>
                                <b>{p.title}</b>
                            </td>
                            <td>
                                {p.product}
                                <br />
                                <small className="muted">{money(p.price)}</small>
                            </td>
                            <td>
                                {valid.filter((w) => w.prize_id === p.id).length}/{p.quantity}
                            </td>
                            <td>
                                {winners.some((w) => w.prize_id === p.id) && (
                                    <button className="btn btn-ghost sm" onClick={() => resetPrize(p)}>
                                        ↺ Reset giải
                                    </button>
                                )}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <div className="row" style={{ marginTop: 18 }}>
                <a className="btn btn-gold sm" href="/winner-export">
                    ⬇ Xuất kết quả Excel
                </a>
                <button className="btn btn-red sm" onClick={reset}>
                    ↺ Xoá toàn bộ kết quả
                </button>
            </div>
            <ConfirmModal
                open={Boolean(pendingReset)}
                title={pendingReset?.prize ? `Reset ${pendingReset.prize.title}?` : 'Xoá toàn bộ kết quả quay số?'}
                message={
                    pendingReset?.prize
                        ? 'Kết quả của giải này sẽ bị xoá để quay lại từ đầu.'
                        : 'Toàn bộ kết quả quay số của tất cả các giải sẽ bị xoá và không thể hoàn tác.'
                }
                confirmLabel={pendingReset?.prize ? 'Reset giải' : 'Xoá toàn bộ'}
                confirmWord={pendingReset?.all ? 'XOA' : undefined}
                busy={resetting}
                onConfirm={confirmReset}
                onClose={() => !resetting && setPendingReset(null)}
            />
        </section>
    );
}

function WinnersPanel({ prizes, winners }: { prizes: Prize[]; winners: Winner[] }) {
    const title = Object.fromEntries(prizes.map((p) => [p.id, p.title]));
    const toggle = (w: Winner) =>
        router.visit(`/winners/${w.id}/absence`, { method: w.absent ? 'delete' : 'post', preserveScroll: true });

    return (
        <section className="panel full">
            <h2>3. Kết quả quay số</h2>
            <p className="d">
                Người trúng vắng mặt? Bấm <b>Huỷ (vắng mặt)</b> để trả lại suất giải và quay lại. Người bị huỷ sẽ không
                được quay trúng nữa.
            </p>
            <div className="scroll">
                <table>
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Giải</th>
                            <th>Mã NV</th>
                            <th>Họ tên</th>
                            <th>Phòng ban</th>
                            <th>Giờ</th>
                            <th />
                        </tr>
                    </thead>
                    <tbody>
                        {winners.length ? (
                            winners.map((w, i) => (
                                <tr key={w.id} className={w.absent ? 'void' : ''}>
                                    <td>{i + 1}</td>
                                    <td>{title[w.prize_id]}</td>
                                    <td>
                                        <b>{w.employee?.code}</b>
                                    </td>
                                    <td>{w.employee?.name}</td>
                                    <td>{w.employee?.department}</td>
                                    <td>{new Date(w.created_at).toLocaleTimeString('vi-VN')}</td>
                                    <td>
                                        <button
                                            className={`btn sm ${w.absent ? 'btn-ghost' : 'btn-red'}`}
                                            onClick={() => toggle(w)}
                                        >
                                            {w.absent ? 'Khôi phục' : 'Huỷ (vắng mặt)'}
                                        </button>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={7} className="muted">
                                    Chưa có kết quả
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    );
}

function EmployeesPanel({ employees }: { employees: Employee[] }) {
    const [query, setQuery] = useState('');
    const [shuffling, setShuffling] = useState(false);
    const q = query.toLowerCase();
    const list = employees
        .filter((e) => !q || `${e.code} ${e.name} ${e.department}`.toLowerCase().includes(q))
        .slice(0, 500);

    const shuffle = () => {
        if (shuffling || !employees.length) return;
        setShuffling(true);
        router.post(
            '/employee-shuffles',
            {},
            {
                preserveScroll: true,
                onFinish: () => setShuffling(false),
            },
        );
    };

    return (
        <section className="panel">
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
                <h2 style={{ marginBottom: 0 }}>Danh sách đã upload</h2>
                <button
                    className="btn btn-gold sm"
                    onClick={shuffle}
                    disabled={shuffling || !employees.length}
                    title="Xáo trộn ngẫu nhiên thứ tự danh sách nhân viên"
                >
                    {shuffling ? 'Đang xáo trộn…' : '🔀 Xáo trộn danh sách'}
                </button>
            </div>
            <input
                className="input"
                placeholder="Tìm mã / tên…"
                style={{ marginBottom: 12, fontSize: 15 }}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
            />
            <div className="scroll">
                <table>
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Mã NV</th>
                            <th>Họ tên</th>
                            <th>Phòng ban</th>
                        </tr>
                    </thead>
                    <tbody>
                        {list.map((e, idx) => (
                            <tr key={e.id}>
                                <td className="muted">{e.sort_order || idx + 1}</td>
                                <td>
                                    <b>{e.code}</b>
                                </td>
                                <td>{e.name}</td>
                                <td>{e.department}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}

function PrizesPanel({ prizes }: { prizes: Prize[] }) {
    return (
        <section className="panel">
            <h2>Cấu hình giải thưởng</h2>
            <p className="d">
                Đổi tên, số lượng, giá. Ô <b>Ảnh</b> (tuỳ chọn): đường dẫn ảnh thật, ví dụ <code>/img/phone.png</code>{' '}
                (đặt file trong thư mục <code>public/img</code>), để thay hình minh hoạ.
            </p>
            <div className="prize-forms">
                {[...prizes].reverse().map((p) => (
                    <PrizeForm key={p.id} prize={p} />
                ))}
            </div>
        </section>
    );
}

function PrizeForm({ prize }: { prize: Prize }) {
    const form = useForm({
        title: prize.title,
        product: prize.product,
        quantity: prize.quantity,
        price: prize.price,
        image: prize.image ?? '',
    });

    return (
        <form
            className="prize-form"
            onSubmit={(e) => {
                e.preventDefault();
                form.put(`/prizes/${prize.id}`, { preserveScroll: true });
            }}
        >
            <input className="input" value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} />
            <input
                className="input wide"
                value={form.data.product}
                onChange={(e) => form.setData('product', e.target.value)}
            />
            <label>
                SL
                <input
                    className="input"
                    type="number"
                    min={1}
                    value={form.data.quantity}
                    onChange={(e) => form.setData('quantity', Number(e.target.value))}
                />
            </label>
            <label>
                Giá
                <input
                    className="input"
                    type="number"
                    min={0}
                    step={1000}
                    value={form.data.price}
                    onChange={(e) => form.setData('price', Number(e.target.value))}
                />
            </label>
            <input
                className="input wide"
                placeholder="Ảnh (tuỳ chọn)"
                value={form.data.image}
                onChange={(e) => form.setData('image', e.target.value)}
            />
            <button className="btn btn-gold sm" disabled={form.processing || !form.isDirty}>
                {form.recentlySuccessful ? '✔ Đã lưu' : 'Lưu'}
            </button>
            {Object.values(form.errors).map((msg) => (
                <div className="err-text wide" key={msg}>
                    {msg}
                </div>
            ))}
        </form>
    );
}

function Kpi({ value, label }: { value: number; label: string }) {
    return (
        <div>
            <b className="gold-text">{value.toLocaleString('vi-VN')}</b>
            <span>{label}</span>
        </div>
    );
}

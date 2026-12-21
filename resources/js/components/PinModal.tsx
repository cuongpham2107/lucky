import { useForm } from '@inertiajs/react';
import { useEffect, useRef } from 'react';

interface Props {
    open: boolean;
    next?: string;
    onClose: () => void;
    onUnlocked?: () => void;
}

export default function PinModal({ open, next = '/', onClose, onUnlocked }: Props) {
    const inputRef = useRef<HTMLInputElement>(null);
    const form = useForm({ pin: '', next });

    useEffect(() => {
        form.setData('next', next);
    }, [next]);

    useEffect(() => {
        if (!open) return;
        form.clearErrors();
        form.setData('pin', '');
        const focusTimer = setTimeout(() => inputRef.current?.focus(), 40);
        return () => clearTimeout(focusTimer);
    }, [open]);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/draw-locks', {
            preserveScroll: true,
            onSuccess: () => {
                form.reset('pin');
                onClose();
                onUnlocked?.();
            },
        });
    };

    return (
        <div
            className={`modal ${open ? 'show' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="pin-modal-title"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <form className="box" onSubmit={submit}>
                <h3 id="pin-modal-title">Mã kích hoạt quay số</h3>
                <p>Nhập mã kích hoạt của Ban tổ chức để mở khóa quay số và trang quản trị.</p>
                <input
                    ref={inputRef}
                    className="input"
                    type="password"
                    autoComplete="off"
                    placeholder="••••••"
                    value={form.data.pin}
                    onChange={(e) => form.setData('pin', e.target.value)}
                    disabled={form.processing}
                />
                {form.errors.pin && (
                    <div className="err-text" style={{ marginBottom: 14 }}>
                        {form.errors.pin}
                    </div>
                )}
                <div className="row" style={{ justifyContent: 'center', gap: 10 }}>
                    <button
                        type="submit"
                        className="btn btn-gold sm"
                        disabled={form.processing || !form.data.pin.trim()}
                    >
                        {form.processing ? 'Đang kiểm tra…' : 'Kích hoạt'}
                    </button>
                    <button type="button" className="btn btn-ghost sm" onClick={onClose} disabled={form.processing}>
                        Đóng
                    </button>
                </div>
            </form>
        </div>
    );
}

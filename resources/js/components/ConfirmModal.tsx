import { useEffect, useRef, useState } from 'react';

interface Props {
    open: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    confirmWord?: string;
    danger?: boolean;
    busy?: boolean;
    onConfirm: () => void;
    onClose: () => void;
}

export default function ConfirmModal({
    open,
    title,
    message,
    confirmLabel = 'Xác nhận',
    confirmWord,
    danger = true,
    busy = false,
    onConfirm,
    onClose,
}: Props) {
    const [typed, setTyped] = useState('');
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!open) return;
        setTyped('');
        if (confirmWord) {
            const timer = setTimeout(() => inputRef.current?.focus(), 40);
            return () => clearTimeout(timer);
        }
    }, [open, confirmWord]);

    const ready = !busy && (!confirmWord || typed.trim().toUpperCase() === confirmWord.toUpperCase());

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!ready) return;
        onConfirm();
    };

    return (
        <div
            className={`modal ${open ? 'show' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
            onClick={(e) => {
                if (e.target === e.currentTarget && !busy) onClose();
            }}
        >
            <form className="box" onSubmit={submit}>
                <h3 id="confirm-modal-title">{title}</h3>
                <p>{message}</p>
                {confirmWord && (
                    <input
                        ref={inputRef}
                        className="input"
                        type="text"
                        autoComplete="off"
                        placeholder={`Gõ "${confirmWord}" để xác nhận`}
                        style={{ letterSpacing: '0.12em', fontSize: 18 }}
                        value={typed}
                        onChange={(e) => setTyped(e.target.value)}
                        disabled={busy}
                    />
                )}
                <div className="row" style={{ justifyContent: 'center', gap: 10 }}>
                    <button type="submit" className={`btn sm ${danger ? 'btn-red' : 'btn-gold'}`} disabled={!ready}>
                        {busy ? 'Đang xử lý…' : confirmLabel}
                    </button>
                    <button type="button" className="btn btn-ghost sm" onClick={onClose} disabled={busy}>
                        Huỷ
                    </button>
                </div>
            </form>
        </div>
    );
}

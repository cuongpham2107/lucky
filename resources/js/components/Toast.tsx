import { useEffect, useState } from 'react';

/** Shows each new message for four seconds. `stamp` lets the same text show again for a new event. */
export default function Toast({ message, stamp }: { message?: string | null; stamp?: number }) {
    const [shown, setShown] = useState<string | null>(null);

    useEffect(() => {
        if (!message) return;
        setShown(message);
        const t = setTimeout(() => setShown(null), 4000);
        return () => clearTimeout(t);
    }, [message, stamp]);

    return shown ? (
        <div className="toast" role="status">
            {shown}
        </div>
    ) : null;
}

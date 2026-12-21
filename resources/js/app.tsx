import '../css/app.css';
import { createInertiaApp, router } from '@inertiajs/react';

// The projector always opens on the first section: drop any #anchor before Inertia scrolls to it.
if (typeof window !== 'undefined' && location.hash) {
    history.replaceState(history.state, '', location.pathname + location.search);
}

void createInertiaApp({
    serverHead: true,
    progress: {
        color: '#008FD5',
    },
});

if (import.meta.env.DEV && typeof document !== 'undefined') {
    document.addEventListener('laravel:restarted', (event) => {
        event.preventDefault();
        router.reload();
    });
}

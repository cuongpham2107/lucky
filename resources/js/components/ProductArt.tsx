import { useMemo } from 'react';

import { art } from '../lib/art';
import type { Prize } from '../types/models';

export default function ProductArt({ prize, className = '' }: { prize: Prize; className?: string }) {
    const svg = useMemo(() => art(prize.art, className), [prize.art, className]);

    if (prize.image) {
        return <img className={`${className} pimg`} src={prize.image} alt={prize.product} />;
    }

    // Our own static SVG markup, no user content...
    return <span className="art-wrap" dangerouslySetInnerHTML={{ __html: svg }} />;
}

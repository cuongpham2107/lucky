/** Lanterns and apricot-blossom branches framing the screen: the Tết in "tất niên". */
export default function Decor() {
    return (
        <div className="decor" aria-hidden="true">
            <Lantern className="lantern l1" />
            <Lantern className="lantern l2" />
            <Lantern className="lantern r1" />
            <Lantern className="lantern r2" />
            <Branch className="branch right" />
        </div>
    );
}

function Lantern({ className }: { className: string }) {
    return (
        <svg className={className} viewBox="0 0 80 210">
            <defs>
                <radialGradient id="lantern-body" cx="38%" cy="38%" r="70%">
                    <stop offset="0" stopColor="#ff7a5c" />
                    <stop offset=".55" stopColor="#ed1c24" />
                    <stop offset="1" stopColor="#9e0a16" />
                </radialGradient>
            </defs>
            <line x1="40" y1="0" x2="40" y2="44" stroke="#ffd84d" strokeWidth="2" />
            <rect x="26" y="40" width="28" height="9" rx="3" fill="#ffc20e" />
            <ellipse cx="40" cy="90" rx="34" ry="44" fill="url(#lantern-body)" />
            <path
                d="M40 47 C20 62 20 118 40 133 M40 47 C60 62 60 118 40 133 M40 47 C30 66 30 114 40 133 M40 47 C50 66 50 114 40 133"
                stroke="#ffd84d"
                strokeWidth="1.3"
                fill="none"
                opacity=".55"
            />
            <circle cx="40" cy="90" r="13" fill="#ffc20e" opacity=".9" />
            <circle cx="40" cy="90" r="9" fill="none" stroke="#c8102e" strokeWidth="2" />
            <rect x="26" y="130" width="28" height="9" rx="3" fill="#ffc20e" />
            <line x1="40" y1="139" x2="40" y2="156" stroke="#ffc20e" strokeWidth="2" />
            <path d="M33 156 h14 l-2 40 h-10 z" fill="#ffc20e" />
            <path d="M35 160 v34 M38 160 v36 M42 160 v36 M45 160 v34" stroke="#e0a400" strokeWidth="1" />
        </svg>
    );
}

const BLOSSOMS: [number, number, number][] = [
    [62, 128, 1],
    [104, 96, 0.8],
    [150, 74, 1.1],
    [196, 60, 0.85],
    [232, 40, 1],
    [128, 132, 0.7],
    [176, 112, 0.9],
    [86, 160, 0.75],
    [214, 92, 0.7],
    [262, 26, 0.8],
];

function Branch({ className }: { className: string }) {
    return (
        <svg className={className} viewBox="0 0 300 220">
            <path
                d="M0 214 C50 180 90 150 140 110 S230 50 290 14 M96 150 C118 150 140 140 156 126 M150 104 C170 104 190 100 214 92 M196 68 C200 54 212 44 230 40"
                stroke="#6b3b1f"
                strokeWidth="6"
                strokeLinecap="round"
                fill="none"
            />
            <path
                d="M0 214 C50 180 90 150 140 110"
                stroke="#4e2a14"
                strokeWidth="9"
                strokeLinecap="round"
                fill="none"
            />
            {BLOSSOMS.map(([x, y, s], i) => (
                <g key={i} transform={`translate(${x} ${y}) scale(${s})`} className="blossom">
                    {[0, 72, 144, 216, 288].map((a) => (
                        <ellipse key={a} cx="0" cy="-8" rx="6.5" ry="8.5" fill="#ffd21f" transform={`rotate(${a})`} />
                    ))}
                    <circle r="4.5" fill="#ff8a00" />
                    <circle r="1.8" fill="#c8102e" />
                </g>
            ))}
            {[
                [120, 118],
                [170, 92],
                [246, 70],
            ].map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r="4" fill="#7cc242" />
            ))}
        </svg>
    );
}

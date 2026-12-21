import { useEffect, useRef } from 'react';

import { stars } from '../lib/fx';

export default function Backdrop() {
    const canvas = useRef<HTMLCanvasElement>(null);

    useEffect(() => stars(canvas.current!), []);

    return (
        <>
            <div className="sky" />
            <div className="drum-wrap" aria-hidden="true">
                <BronzeDrum />
            </div>
            <canvas id="stars" ref={canvas} />
            <div className="grain" />
        </>
    );
}

const C = 500;
const polar = (r: number, deg: number) => {
    const a = (deg * Math.PI) / 180;
    return [C + r * Math.cos(a), C + r * Math.sin(a)] as const;
};
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** The face of a Đông Sơn bronze drum: a radiant star ringed by bands of dots, zigzags and tangent circles. */
function BronzeDrum() {
    const rays = 14;
    const star = range(rays * 2)
        .map((i) => polar(i % 2 ? 34 : 120, (i * 180) / rays - 90).join(','))
        .join(' ');

    return (
        <svg className="drum" viewBox="0 0 1000 1000">
            <g fill="none" stroke="currentColor">
                <polygon points={star} strokeWidth="3" />
                <circle cx={C} cy={C} r="22" strokeWidth="3" />
                {[130, 150, 205, 225, 300, 318, 400, 420, 470, 490].map((r) => (
                    <circle key={r} cx={C} cy={C} r={r} strokeWidth={r % 100 === 0 ? 4 : 2} />
                ))}

                {/* hatched band between the star tips */}
                {range(72).map((i) => {
                    const [x1, y1] = polar(150, i * 5);
                    const [x2, y2] = polar(205, i * 5 + 4);
                    return <line key={`h${i}`} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth="1.5" />;
                })}

                {/* tangent circles with a centre dot */}
                {range(36).map((i) => {
                    const [x, y] = polar(262, i * 10);
                    return (
                        <g key={`t${i}`}>
                            <circle cx={x} cy={y} r="18" strokeWidth="2" />
                            <circle cx={x} cy={y} r="4" fill="currentColor" />
                        </g>
                    );
                })}

                {/* zigzag band */}
                <polyline
                    strokeWidth="2.5"
                    points={range(121)
                        .map((i) => polar(i % 2 ? 320 : 398, i * 3).join(','))
                        .join(' ')}
                />

                {/* stylised birds in flight on the outer band */}
                {range(12).map((i) => {
                    const deg = i * 30;
                    const [x, y] = polar(445, deg);
                    return (
                        <g key={`b${i}`} transform={`translate(${x} ${y}) rotate(${deg + 90})`}>
                            <path
                                d="M-34 6 C-18 -14 -4 -6 0 -2 C6 -16 24 -18 40 -10 C22 -6 12 0 6 8 Z"
                                fill="currentColor"
                                stroke="none"
                            />
                            <path d="M0 -2 L-6 -22" strokeWidth="2.5" />
                        </g>
                    );
                })}
            </g>

            {/* dot rings */}
            <g fill="currentColor">
                {range(90).map((i) => {
                    const [x, y] = polar(140, i * 4);
                    return <circle key={`d1${i}`} cx={x} cy={y} r="2.6" />;
                })}
                {range(120).map((i) => {
                    const [x, y] = polar(410, i * 3);
                    return <circle key={`d2${i}`} cx={x} cy={y} r="2.4" />;
                })}
                {range(150).map((i) => {
                    const [x, y] = polar(480, i * 2.4);
                    return <circle key={`d3${i}`} cx={x} cy={y} r="2.4" />;
                })}
            </g>
        </svg>
    );
}

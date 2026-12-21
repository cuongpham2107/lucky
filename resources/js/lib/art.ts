// Minh hoạ sản phẩm vẽ lại bằng SVG (không phụ thuộc mạng). Mỗi lần gọi tạo id gradient riêng.
let __uid = 0;
export function art(key: string, cls = ''): string {
    const u = 'a' + ++__uid;
    const f = ART[key] || ART.gift;
    return `<svg class="art ${cls}" viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${f(u)}</svg>`;
}

const shadow = (u: string, cx = 200, cy = 360, rx = 120) =>
    `<defs><radialGradient id="${u}sh"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
   <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="16" fill="url(#${u}sh)"/>`;

const ART: Record<string, (u: string) => string> = {
    // Samsung Galaxy A57 – Xám: mặt lưng + mặt trước
    phone: (u: string) => `
    <defs>
      <linearGradient id="${u}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c9ccd3"/><stop offset=".45" stop-color="#8d929c"/><stop offset="1" stop-color="#5d626c"/></linearGradient>
      <linearGradient id="${u}f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a3f4a"/><stop offset="1" stop-color="#15171c"/></linearGradient>
      <linearGradient id="${u}s" x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#1b2a6b"/><stop offset=".45" stop-color="#7b3fe4"/><stop offset=".8" stop-color="#ff7a59"/><stop offset="1" stop-color="#ffd36e"/></linearGradient>
      <linearGradient id="${u}g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset=".5" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    </defs>
    ${shadow(u, 205, 372, 130)}
    <g transform="rotate(-9 150 200)">
      <rect x="70" y="40" width="160" height="320" rx="26" fill="url(#${u}b)"/>
      <rect x="70" y="40" width="160" height="320" rx="26" fill="none" stroke="#e8eaee" stroke-opacity=".6" stroke-width="2"/>
      ${[0, 1, 2].map((i) => `<circle cx="104" cy="${84 + i * 38}" r="15" fill="#2a2d33" stroke="#d6d9de" stroke-width="3"/><circle cx="104" cy="${84 + i * 38}" r="7" fill="#0b0d12"/><circle cx="101" cy="${81 + i * 38}" r="2.4" fill="#6e7cff" opacity=".8"/>`).join('')}
      <circle cx="132" cy="84" r="4" fill="#f4f1e8"/>
      <text x="150" y="318" text-anchor="middle" font-family="Arial" font-weight="700" font-size="15" letter-spacing="3" fill="#e9ebef" opacity=".85">SAMSUNG</text>
    </g>
    <g transform="rotate(7 260 210)">
      <rect x="180" y="52" width="160" height="320" rx="26" fill="url(#${u}f)"/>
      <rect x="187" y="59" width="146" height="306" rx="20" fill="url(#${u}s)"/>
      <circle cx="260" cy="76" r="5" fill="#05060a"/>
      <text x="260" y="150" text-anchor="middle" font-family="Arial" font-weight="300" font-size="46" fill="#fff">20:26</text>
      <text x="260" y="172" text-anchor="middle" font-family="Arial" font-size="11" fill="#fff" opacity=".8">Thứ Năm, 31 tháng 12</text>
      <rect x="187" y="59" width="146" height="306" rx="20" fill="url(#${u}g)" opacity=".5"/>
      <text x="260" y="335" text-anchor="middle" font-family="Arial" font-weight="700" font-size="20" fill="#fff">A57 5G</text>
    </g>`,

    // Máy lọc không khí Funiki HAP3503 – tháp trắng
    purifier: (u: string) => `
    <defs>
      <linearGradient id="${u}b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d9dee6"/><stop offset=".35" stop-color="#ffffff"/><stop offset=".75" stop-color="#eef1f5"/><stop offset="1" stop-color="#b9c0cb"/></linearGradient>
      <linearGradient id="${u}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7f9fb"/><stop offset="1" stop-color="#cfd5de"/></linearGradient>
      <radialGradient id="${u}r"><stop offset=".55" stop-color="#2fd7ff" stop-opacity="0"/><stop offset=".7" stop-color="#2fd7ff"/><stop offset="1" stop-color="#2fd7ff" stop-opacity="0"/></radialGradient>
    </defs>
    ${shadow(u, 200, 372, 110)}
    <g opacity=".55" fill="none" stroke="#9fe9ff" stroke-width="3" stroke-linecap="round">
      <path d="M150 40 q-14 -16 0 -30"/><path d="M200 34 q-14 -16 0 -30"/><path d="M250 40 q-14 -16 0 -30"/>
    </g>
    <rect x="118" y="56" width="164" height="306" rx="34" fill="url(#${u}b)"/>
    <rect x="128" y="56" width="144" height="40" rx="18" fill="url(#${u}t)"/>
    ${Array.from({ length: 9 }, (_, i) => `<rect x="${140 + i * 14.5}" y="66" width="6" height="22" rx="3" fill="#9aa3b1" opacity=".7"/>`).join('')}
    <circle cx="200" cy="140" r="30" fill="#0c1220"/>
    <circle cx="200" cy="140" r="30" fill="url(#${u}r)"/>
    <text x="200" y="146" text-anchor="middle" font-family="Arial" font-weight="700" font-size="18" fill="#7ff0ff">12</text>
    <text x="200" y="160" text-anchor="middle" font-family="Arial" font-size="7" fill="#7ff0ff">PM2.5</text>
    ${Array.from({ length: 11 }, (_, i) => `<rect x="${142 + i * 11}" y="196" width="4" height="140" rx="2" fill="#b7bfcb" opacity=".6"/>`).join('')}
    <text x="200" y="352" text-anchor="middle" font-family="Arial" font-weight="700" font-size="12" letter-spacing="3" fill="#7d8796">FUNIKI</text>`,

    // Nồi chiên không dầu dạng lò 12L
    airfryer: (u: string) => `
    <defs>
      <linearGradient id="${u}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b3f47"/><stop offset="1" stop-color="#111317"/></linearGradient>
      <radialGradient id="${u}w" cx=".5" cy=".55"><stop offset="0" stop-color="#ffb347"/><stop offset=".6" stop-color="#e5531a"/><stop offset="1" stop-color="#4a1608"/></radialGradient>
      <linearGradient id="${u}h" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9da3ad"/><stop offset=".5" stop-color="#f2f4f7"/><stop offset="1" stop-color="#9da3ad"/></linearGradient>
    </defs>
    ${shadow(u, 200, 362, 150)}
    <rect x="58" y="70" width="284" height="282" rx="30" fill="url(#${u}b)"/>
    <rect x="58" y="70" width="284" height="66" rx="30" fill="#24272d"/>
    <rect x="58" y="110" width="284" height="26" fill="#24272d"/>
    <rect x="160" y="86" width="80" height="32" rx="8" fill="#060708"/>
    <text x="200" y="110" text-anchor="middle" font-family="'Courier New',monospace" font-weight="700" font-size="20" fill="#ff8a3c">200°</text>
    ${[96, 126, 274, 304].map((x) => `<circle cx="${x}" cy="102" r="8" fill="#3a3e46" stroke="#565b64"/>`).join('')}
    <rect x="84" y="150" width="232" height="180" rx="18" fill="#0b0c0e"/>
    <rect x="94" y="168" width="212" height="148" rx="12" fill="url(#${u}w)"/>
    <g fill="#7a2a0c" opacity=".9">
      <ellipse cx="150" cy="268" rx="34" ry="14"/><ellipse cx="226" cy="262" rx="40" ry="16"/><ellipse cx="190" cy="290" rx="30" ry="11"/>
    </g>
    <g fill="#c6681f"><ellipse cx="150" cy="263" rx="30" ry="10"/><ellipse cx="226" cy="257" rx="35" ry="12"/><ellipse cx="190" cy="286" rx="26" ry="8"/></g>
    <line x1="100" y1="240" x2="300" y2="240" stroke="#2a1006" stroke-width="2" opacity=".6"/>
    <path d="M110 180 L150 180 L120 230 Z" fill="#fff" opacity=".12"/>
    <rect x="120" y="142" width="160" height="12" rx="6" fill="url(#${u}h)"/>
    <text x="200" y="346" text-anchor="middle" font-family="Arial" font-weight="700" font-size="11" letter-spacing="2" fill="#8d939d">SUNHOUSE MAMA · 12L</text>`,

    // Nồi áp suất điện 6L
    cooker: (u: string) => `
    <defs>
      <linearGradient id="${u}b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a8f98"/><stop offset=".3" stop-color="#f4f6f8"/><stop offset=".6" stop-color="#d4d8de"/><stop offset="1" stop-color="#6d727b"/></linearGradient>
      <linearGradient id="${u}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d424b"/><stop offset="1" stop-color="#101216"/></linearGradient>
      <linearGradient id="${u}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e2229"/><stop offset="1" stop-color="#0a0b0e"/></linearGradient>
    </defs>
    ${shadow(u, 200, 362, 130)}
    <path d="M150 52 q0 -18 18 -18 h64 q18 0 18 18 v10 h-100z" fill="#1d2026"/>
    <rect x="186" y="22" width="28" height="22" rx="6" fill="#c8202f"/>
    <path d="M78 120 Q78 66 200 62 Q322 66 322 120 Z" fill="url(#${u}l)"/>
    <ellipse cx="200" cy="120" rx="124" ry="14" fill="#0a0b0e"/>
    <path d="M84 124 H316 V320 Q316 350 286 350 H114 Q84 350 84 320 Z" fill="url(#${u}b)"/>
    <rect x="70" y="138" width="20" height="40" rx="8" fill="#1d2026"/><rect x="310" y="138" width="20" height="40" rx="8" fill="#1d2026"/>
    <rect x="140" y="206" width="120" height="112" rx="16" fill="url(#${u}p)"/>
    <rect x="160" y="218" width="80" height="34" rx="6" fill="#071a12"/>
    <text x="200" y="243" text-anchor="middle" font-family="'Courier New',monospace" font-weight="700" font-size="22" fill="#3dffa1">0:25</text>
    ${[0, 1, 2].map((i) => `<circle cx="${168 + i * 32}" cy="272" r="8" fill="#2b3038" stroke="#4b525d"/>`).join('')}
    <rect x="166" y="292" width="68" height="14" rx="7" fill="#c8202f"/>
    <text x="200" y="190" text-anchor="middle" font-family="Arial" font-weight="700" font-size="12" letter-spacing="3" fill="#6b717b">SUNHOUSE</text>`,

    // Tai nghe true wireless Pisen
    earbuds: (u: string) => `
    <defs>
      <linearGradient id="${u}c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c9ced6"/></linearGradient>
      <linearGradient id="${u}k" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b2f36"/><stop offset="1" stop-color="#0b0c0f"/></linearGradient>
    </defs>
    ${shadow(u, 200, 352, 140)}
    <path d="M96 190 Q96 150 136 150 H264 Q304 150 304 190 V200 H96Z" fill="#e7eaef" transform="rotate(-22 100 200)"/>
    <rect x="96" y="196" width="208" height="140" rx="58" fill="url(#${u}c)"/>
    <rect x="96" y="196" width="208" height="20" fill="#dfe3e9"/>
    <rect x="96" y="196" width="208" height="140" rx="58" fill="none" stroke="#aeb5c0" stroke-width="2"/>
    <ellipse cx="160" cy="206" rx="34" ry="10" fill="#1a1c21"/><ellipse cx="240" cy="206" rx="34" ry="10" fill="#1a1c21"/>
    <circle cx="200" cy="300" r="4" fill="#38e07b"/>
    <text x="200" y="276" text-anchor="middle" font-family="Arial" font-weight="700" font-size="14" letter-spacing="4" fill="#9aa1ad">PISEN</text>
    ${[
        [150, 150, -14],
        [250, 150, 14],
    ]
        .map(
            ([x, y, r]) => `
      <g transform="rotate(${r} ${x} ${y})">
        <rect x="${x - 12}" y="${y - 10}" width="24" height="80" rx="12" fill="url(#${u}k)"/>
        <ellipse cx="${x}" cy="${y - 18}" rx="30" ry="26" fill="url(#${u}k)"/>
        <ellipse cx="${x + (r < 0 ? -14 : 14)}" cy="${y - 24}" rx="12" ry="10" fill="#4b5260"/>
        <circle cx="${x}" cy="${y + 58}" r="3" fill="#ffcf5c"/>
      </g>`,
        )
        .join('')}
    <g fill="none" stroke="#7aa8ff" stroke-width="3" stroke-linecap="round" opacity=".6">
      <path d="M70 110 q-14 20 0 40"/><path d="M52 98 q-24 32 0 64"/><path d="M330 110 q14 20 0 40"/><path d="M348 98 q24 32 0 64"/>
    </g>`,

    gift: (u: string) => `
    <defs><linearGradient id="${u}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff4d5a"/><stop offset="1" stop-color="#a1081a"/></linearGradient></defs>
    ${shadow(u)}
    <rect x="90" y="160" width="220" height="190" rx="14" fill="url(#${u}g)"/>
    <rect x="76" y="130" width="248" height="50" rx="12" fill="#c8102e"/>
    <rect x="186" y="130" width="28" height="220" fill="#f5c95b"/>
    <path d="M200 130 q-70 -70 -80 -20 q10 30 80 20 q70 10 80 -20 q-10 -50 -80 20z" fill="#f5c95b"/>`,
};

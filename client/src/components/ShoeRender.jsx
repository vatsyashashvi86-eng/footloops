/**
 * Studio-style shoe "product shot" drawn in SVG.
 * The shape follows the category (running, casual, basketball) and the colours
 * follow the shoe's colourway text (e.g. "White / Black / Gum").
 * Used when a real photo can't load (and always in the offline preview).
 */

const NAMED = [
  ['university red', '#c8102e'], ['chicago red', '#c8102e'], ['red', '#c8102e'],
  ['fire orchid', '#ff4f9a'], ['orchid', '#ff4f9a'], ['pink', '#ff6fa8'],
  ['toxic green', '#8fdc2b'], ['neon dragonfly', '#74e83c'], ['neon', '#c8ff2e'], ['green', '#1f7a43'],
  ['electric blue', '#2563eb'], ['peacoat', '#22304d'], ['navy', '#1f2a44'], ['team navy', '#1f2a44'], ['blue', '#2f5fd0'],
  ['glacier grey', '#a7b0ba'], ['grey', '#9aa1a9'], ['gray', '#9aa1a9'], ['silver', '#c3c7cc'],
  ['cloud white', '#f7f7f5'], ['white', '#f7f7f5'], ['cream', '#efe5cf'],
  ['core black', '#1b1b1d'], ['black', '#1b1b1d'],
  ['burgundy', '#7b1e2c'], ['orange', '#ff6a1a'], ['gum', '#c48a4e'], ['yellow', '#ffd23f'],
];
const BRIGHT = ['#c8102e', '#2f5fd0', '#ff6a1a', '#1f7a43', '#ff4f9a', '#1b1b1d'];
const hash = (s = '') => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const find = (part) => NAMED.find(([k]) => part.toLowerCase().includes(k))?.[1];

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + (amt < 0 ? v * amt : (255 - v) * amt))));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map(f).map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}
const isLight = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 > 186;
};

export function colourway(colorText = '', name = '') {
  const parts = colorText.split('/').map((p) => p.trim()).filter(Boolean);
  const cols = parts.map(find).filter(Boolean);
  const gum = /gum/i.test(colorText);
  let primary = cols[0] || BRIGHT[hash(name) % BRIGHT.length];
  let accent = cols.find((c, i) => i > 0 && c !== '#c48a4e') || (isLight(primary) ? '#1b1b1d' : '#f7f7f5');
  if (primary === accent) accent = isLight(primary) ? '#1b1b1d' : '#f7f7f5';
  const bg = isLight(primary) ? shade(accent, 0.9) : shade(primary, 0.88);
  return {
    primary,
    accent,
    sole: gum ? '#c48a4e' : isLight(primary) && isLight(accent) ? '#d9d6cf' : '#2a2a2c',
    midsole: /triple black/i.test(colorText) ? '#2b2b2e' : '#fbfbf9',
    bg,
  };
}

const SHAPES = {
  running: {
    upper: 'M120 372C112 320 118 262 140 232C152 216 172 212 190 222C215 236 238 250 262 246C285 242 300 214 318 196C330 184 350 182 360 194C400 238 470 282 560 312C620 332 670 344 692 362C706 374 708 388 700 392C600 400 450 406 330 398C230 392 150 368 120 372Z',
    tongue: 'M296 222C300 184 318 158 346 154C368 152 378 170 372 192L360 204Z',
    collar: 'M148 228C176 222 222 248 262 245C286 241 299 220 312 202C296 236 274 258 240 260C204 262 172 242 148 228Z',
    heel: 'M120 372C113 320 119 268 140 238C172 262 204 306 212 374Z',
    toe: 'M566 314C624 334 670 344 692 362C706 374 708 388 700 392C662 395 616 397 574 398C590 370 586 338 566 314Z',
    stripe: 'M226 362C298 330 384 298 478 294C436 320 364 352 300 380Z',
    mid: 'M118 370C150 366 230 390 330 397C440 404 560 392 650 384C690 381 714 392 714 410C714 428 692 448 650 452L190 460C150 462 116 448 112 420C110 398 112 380 118 370Z',
    out: 'M114 432C122 452 140 458 166 457L652 448C688 446 708 432 714 414L714 424C708 450 688 464 650 467L188 474C148 476 120 462 114 446Z',
    eyelets: [[338, 214], [374, 238], [410, 260], [446, 280], [482, 296], [518, 309]],
    tab: 'M132 236C128 214 136 196 152 192C162 190 168 200 166 212Z',
  },
  casual: {
    upper: 'M118 386C112 332 118 282 138 252C150 236 172 232 192 242C220 256 246 264 270 258C292 252 306 230 322 212C334 200 354 198 364 210C404 254 470 292 560 320C630 340 690 352 708 372C714 380 714 386 708 388Z',
    tongue: 'M298 236C302 200 320 176 348 172C370 170 380 188 374 210L362 220Z',
    collar: 'M148 250C176 244 224 268 266 264C290 260 302 238 316 220C300 254 278 276 242 278C206 280 172 262 148 250Z',
    heel: 'M118 386C112 334 118 286 138 256C168 280 198 320 206 388Z',
    toe: 'M586 326C640 342 692 354 708 372C714 380 714 386 708 388C670 388 630 388 596 388C606 364 604 342 586 326Z',
    stripe: 'M250 372C320 348 400 324 488 318C450 340 380 364 318 388Z',
    mid: 'M110 398C110 388 118 382 130 382L692 382C708 382 716 392 716 406L716 440C716 456 704 464 688 464L136 464C120 464 110 456 110 442Z',
    out: 'M110 450C112 462 122 468 136 468L688 468C704 468 716 460 716 448L716 456C716 470 704 478 688 478L136 478C120 478 110 470 110 458Z',
    eyelets: [[340, 230], [376, 254], [412, 276], [448, 294], [484, 308], [520, 318]],
    tab: 'M130 258C126 236 134 218 150 214C160 212 166 222 164 234Z',
    stitch: 'M126 402L700 402',
    perf: true,
  },
  basketball: {
    upper: 'M118 380C110 300 112 210 136 160C146 140 170 136 192 146C222 160 250 170 276 164C296 158 306 140 320 124C334 110 356 110 364 124C400 200 470 270 560 306C630 332 690 348 706 370C712 380 710 388 702 390C600 398 450 404 330 396C230 390 150 376 118 380Z',
    tongue: 'M300 140C304 102 322 80 350 78C372 76 382 94 376 116L364 128Z',
    collar: 'M146 156C176 150 226 174 268 170C292 166 304 144 318 126C302 160 280 182 244 184C208 186 172 168 146 156Z',
    heel: 'M118 380C111 300 113 214 136 166C170 210 200 300 210 384Z',
    toe: 'M566 310C626 334 688 348 706 370C712 380 710 388 702 390C662 393 616 395 574 396C590 366 586 334 566 310Z',
    stripe: 'M222 356C300 318 392 282 488 284C444 312 366 346 298 376Z',
    mid: 'M116 372C150 368 230 388 330 396C440 404 560 392 650 384C690 381 714 392 714 412C714 432 692 452 650 456L190 464C150 466 114 450 110 422C108 398 110 380 116 372Z',
    out: 'M112 436C120 456 140 462 166 461L652 452C688 450 708 436 714 418L714 428C708 454 688 468 650 471L188 478C148 480 118 466 112 450Z',
    eyelets: [[334, 140], [362, 178], [392, 214], [424, 246], [458, 272], [494, 292], [530, 306]],
    tab: 'M128 166C124 142 132 122 150 118C160 116 166 126 164 140Z',
    strap: 'M168 226L334 172L350 210L184 266Z',
  },
};

export default function ShoeRender({ product = {}, className = '', background = true, style }) {
  const shape = SHAPES[product.category] || SHAPES.running;
  const c = colourway(product.color, product.name);
  const uid = `s${hash((product._id || product.name || 'x') + (product.category || ''))}`;
  const lightUpper = isLight(c.primary);
  const lace = lightUpper ? '#f2f2f0' : isLight(c.accent) ? '#f7f7f5' : '#e8e8e6';
  const line = lightUpper ? 'rgba(0,0,0,.18)' : 'rgba(255,255,255,.28)';

  return (
    <svg viewBox="0 0 800 600" className={className} style={style} role="img" aria-label={product.name || 'Shoe'} preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id={`${uid}bg`} cx="50%" cy="42%" r="75%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor={c.bg} />
        </radialGradient>
        <linearGradient id={`${uid}up`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={shade(c.primary, lightUpper ? 0 : 0.22)} />
          <stop offset="55%" stopColor={c.primary} />
          <stop offset="100%" stopColor={shade(c.primary, lightUpper ? -0.16 : -0.3)} />
        </linearGradient>
        <linearGradient id={`${uid}ac`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={shade(c.accent, isLight(c.accent) ? 0 : 0.2)} />
          <stop offset="100%" stopColor={shade(c.accent, isLight(c.accent) ? -0.14 : -0.25)} />
        </linearGradient>
        <linearGradient id={`${uid}md`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={c.midsole} />
          <stop offset="100%" stopColor={shade(c.midsole, -0.12)} />
        </linearGradient>
        <linearGradient id={`${uid}hl`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fff" stopOpacity="0" />
          <stop offset="50%" stopColor="#fff" stopOpacity=".35" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <pattern id={`${uid}mesh`} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
          <circle cx="2" cy="2" r="1.3" fill={lightUpper ? '#000' : '#fff'} opacity=".1" />
        </pattern>
        <clipPath id={`${uid}clip`}><path d={shape.upper} /></clipPath>
        <filter id={`${uid}sh`} x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="14" /></filter>
        <filter id={`${uid}soft`}><feGaussianBlur stdDeviation="3" /></filter>
      </defs>

      {background && <rect width="800" height="600" fill={`url(#${uid}bg)`} />}
      {/* Floor shadow */}
      <ellipse cx="412" cy="462" rx="240" ry="18" fill="#000" opacity=".22" filter={`url(#${uid}sh)`} />
      <ellipse cx="412" cy="454" rx="205" ry="6" fill="#000" opacity=".18" filter={`url(#${uid}soft)`} />

      <g transform="translate(412 372) scale(0.8) translate(-412 -372) rotate(-4 412 380)">
        {/* Tongue and heel tab sit behind the upper */}
        <path d={shape.tongue} fill={`url(#${uid}ac)`} />
        <path d={shape.tab} fill={`url(#${uid}ac)`} transform="translate(14 10) scale(0.7)" style={{ transformOrigin: "150px 210px" }} />

        {/* Upper */}
        <path d={shape.upper} fill={`url(#${uid}up)`} stroke={lightUpper ? '#cfcfcb' : 'none'} strokeWidth="1.5" />
        <g clipPath={`url(#${uid}clip)`}>
          <rect width="800" height="600" fill={`url(#${uid}mesh)`} />
          <path d={shape.heel} fill={`url(#${uid}ac)`} />
          <path d={shape.toe} fill={`url(#${uid}ac)`} opacity={product.category === 'casual' ? 0.0 : 0.95} />
          <path d={shape.stripe} fill={`url(#${uid}ac)`} />
          {shape.strap && <path d={shape.strap} fill={`url(#${uid}ac)`} />}
          {/* soft top light */}
          <ellipse cx="420" cy="250" rx="300" ry="70" fill={`url(#${uid}hl)`} opacity=".7" />
        </g>
        {/* Stitch lines along the overlays */}
        <path d={shape.heel} fill="none" stroke={line} strokeWidth="1.6" strokeDasharray="5 5" transform="translate(-4 0)" />
        <path d={shape.stripe} fill="none" stroke={line} strokeWidth="1.4" strokeDasharray="5 5" />
        {shape.strap && <rect x="318" y="182" width="18" height="18" rx="4" fill={shade(c.accent, -0.3)} transform="rotate(-18 327 191)" />}
        {/* Collar opening */}
        <path d={shape.collar} fill={shade(c.primary, -0.55)} opacity=".9" />
        {/* Perforations on the toe of court shoes */}
        {shape.perf && [0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3].map((k) => (
          <circle key={`${r}-${k}`} cx={600 + r * 18 + k * 4} cy={340 + k * 11 + r * 2} r="2.1" fill="#000" opacity=".22" />
        )))}
        {/* Laces */}
        {shape.eyelets.map(([x, y], i) => (
          <g key={i}>
            <circle cx={x - 10} cy={y + 14} r="4" fill={shade(c.primary, -0.4)} />
            {i < shape.eyelets.length - 1 && (
              <rect x={x - 17} y={y} width="34" height="8" rx="4" fill={lace} stroke="rgba(0,0,0,.18)" strokeWidth="1" transform={`rotate(${product.category === 'basketball' ? 52 : 34} ${x} ${y + 3})`} />
            )}
          </g>
        ))}

        {/* Midsole + outsole */}
        <path d={shape.mid} fill={`url(#${uid}md)`} stroke="rgba(0,0,0,.08)" strokeWidth="1.5" />
        {product.category !== 'casual' && (
          <>
            <path d="M190 428C300 424 420 420 560 414" stroke="rgba(0,0,0,.08)" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M220 444C320 442 430 438 600 430" stroke="rgba(0,0,0,.06)" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        )}
        {shape.stitch && <path d={shape.stitch} stroke="rgba(0,0,0,.22)" strokeWidth="1.6" strokeDasharray="6 5" fill="none" />}
        <path d={shape.out} fill={c.sole} />
        {/* Brand-free side mark */}
        <circle cx="168" cy="338" r="9" fill={shade(c.accent, isLight(c.accent) ? -0.2 : 0.4)} opacity=".9" />
      </g>
    </svg>
  );
}

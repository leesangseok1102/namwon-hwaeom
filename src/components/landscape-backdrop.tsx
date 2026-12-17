export default function LandscapeBackdrop({ className = "" }: { className?: string }) {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      <svg
        className="h-full w-full"
        viewBox="0 0 1440 700"
        preserveAspectRatio="xMidYMax slice"
        role="presentation"
      >
        <defs>
          <linearGradient id="bm-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#16241c" />
            <stop offset="45%" stopColor="#203027" />
            <stop offset="78%" stopColor="#2c4232" />
            <stop offset="100%" stopColor="#1b2a21" />
          </linearGradient>
          <radialGradient id="bm-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#e7d9c3" stopOpacity="0.34" />
            <stop offset="60%" stopColor="#e7d9c3" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#e7d9c3" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="bm-ridge-far" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#54715a" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#3a5540" stopOpacity="0.35" />
          </linearGradient>
          <linearGradient id="bm-ridge-mid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#33493a" />
            <stop offset="100%" stopColor="#24352a" />
          </linearGradient>
          <linearGradient id="bm-ridge-near" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1c2b22" />
            <stop offset="100%" stopColor="#121c16" />
          </linearGradient>
        </defs>

        <rect width="1440" height="700" fill="url(#bm-sky)" />
        <ellipse cx="1080" cy="140" rx="420" ry="300" fill="url(#bm-glow)" />
        <circle cx="1080" cy="128" r="46" fill="#f2e9da" opacity="0.5" />
        <circle cx="1080" cy="128" r="86" fill="#f2e9da" opacity="0.08" />

        <path
          d="M0 470 L120 405 L215 445 L330 360 L440 420 L560 340 L660 405 L760 355 L880 425 L980 380 L1100 445 L1210 390 L1320 440 L1440 385 L1440 700 L0 700 Z"
          fill="url(#bm-ridge-far)"
        />
        <path
          d="M0 545 L110 495 L210 530 L330 455 L440 515 L555 445 L670 512 L790 462 L900 528 L1010 480 L1130 540 L1250 490 L1360 535 L1440 495 L1440 700 L0 700 Z"
          fill="url(#bm-ridge-mid)"
          opacity="0.92"
        />
        <path
          d="M0 620 L130 585 L250 615 L380 565 L500 612 L620 570 L750 618 L880 575 L1000 622 L1120 585 L1250 625 L1370 590 L1440 612 L1440 700 L0 700 Z"
          fill="url(#bm-ridge-near)"
        />

        <g fill="#0f1811" opacity="0.85">
          <path d="M150 600 l16 -34 l16 34 z" />
          <path d="M186 606 l13 -27 l13 27 z" />
          <path d="M1120 610 l18 -38 l18 38 z" />
          <path d="M1160 614 l13 -28 l13 28 z" />
          <path d="M1196 606 l10 -22 l10 22 z" />
          <path d="M980 622 l12 -26 l12 26 z" />
        </g>
      </svg>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(231,217,195,0.10),transparent_55%)]" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-cream-50" />
    </div>
  );
}

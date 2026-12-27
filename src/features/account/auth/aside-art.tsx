import { Icon } from '@/components/ui/icon';

/**
 * The panel beside the sign-in form.
 *
 * A drawn scene rather than a photograph: it has to work at any size, in
 * both writing directions, and cost nothing to load. It shows the product
 * doing its job — a windscreen, a tag on it, and an alert arriving — which
 * is a better welcome than a logo on a gradient.
 *
 * Hidden below the large breakpoint, where the form takes the whole screen.
 */

const POINTS = {
  ar: [
    { icon: 'bell-ring', title: 'تنبيه فوري', text: 'يصلك على واتساب لحظة ما يمسح أحد ملصقك.' },
    { icon: 'shield', title: 'رقمك محمي', text: 'لا يرى أحد رقم جوالك، ولا ترى أنت رقمه.' },
    { icon: 'zap', title: 'جاهز في دقيقة', text: 'امسح، أدخل الرقم السري، وانتهى الأمر.' },
  ],
  en: [
    { icon: 'bell-ring', title: 'Instant alert', text: 'It reaches you on WhatsApp the moment someone scans.' },
    { icon: 'shield', title: 'Your number stays private', text: 'Nobody sees your number, and you do not see theirs.' },
    { icon: 'zap', title: 'Ready in a minute', text: 'Scan, enter the PIN, and you are done.' },
  ],
};

export function AsideArt({ locale }: { locale: string }) {
  const ar = locale !== 'en';
  const points = POINTS[ar ? 'ar' : 'en'];

  return (
    <aside className="relative hidden overflow-hidden bg-navy-950 lg:flex lg:flex-col lg:justify-between">
      {/* Depth, drawn rather than imported. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(48rem 34rem at 15% -5%, rgb(47 93 150 / .55), transparent 62%),' +
            'radial-gradient(34rem 28rem at 95% 105%, rgb(29 156 156 / .32), transparent 62%),' +
            'radial-gradient(26rem 22rem at 80% 8%, rgb(245 212 88 / .12), transparent 65%)',
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
          backgroundSize: '26px 26px',
        }}
      />

      <div className="relative p-10 xl:p-12">
        <span className="text-[17px] font-extrabold tracking-tight text-white">
          SAYYARA<span className="text-gold-500">QR</span>
        </span>
      </div>

      <div className="relative flex flex-1 items-center justify-center px-10">
        <WindscreenScene />
      </div>

      <div className="relative space-y-5 p-10 xl:p-12">
        {points.map((p) => (
          <div key={p.title} className="flex gap-3.5">
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-[11px] bg-white/10 text-gold-500 backdrop-blur">
              <Icon name={p.icon} className="size-[18px]" />
            </span>
            <div>
              <p className="font-bold text-white">{p.title}</p>
              <p className="mt-0.5 text-[14px] leading-relaxed text-white/70">{p.text}</p>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}

/**
 * A windscreen seen from inside, with the tag stuck to it and a message
 * arriving. Pure SVG: no request, no layout shift, scales to any panel.
 */
function WindscreenScene() {
  return (
    <svg
      viewBox="0 0 440 330"
      className="w-full max-w-[27rem]"
      role="img"
      aria-label=""
      fill="none"
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2f5d96" stopOpacity=".55" />
          <stop offset="100%" stopColor="#1d9c9c" stopOpacity=".18" />
        </linearGradient>
        <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff" stopOpacity=".20" />
          <stop offset="45%" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="card" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e8eefb" />
        </linearGradient>
      </defs>

      {/* Seen from the driver's seat: pillars, roof line, bonnet. */}
      <path
        d="M70 44 H370 L392 206 H48 Z"
        fill="url(#sky)"
        stroke="rgb(255 255 255 / .26)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M70 44 H370 L392 206 H48 Z" fill="url(#sheen)" />

      {/* A horizon through the glass, so it reads as looking out. */}
      <path d="M58 150 H382" stroke="rgb(255 255 255 / .16)" strokeWidth="2" />
      <circle cx="318" cy="104" r="17" fill="#f5d458" opacity=".22" />

      {/* Roof above, bonnet below: the two edges that say "car". */}
      <path
        d="M58 44 H382"
        stroke="rgb(255 255 255 / .34)"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M36 208 H404 L414 240 H26 Z"
        fill="#0b1a2e"
        stroke="rgb(255 255 255 / .16)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M36 246 H404" stroke="rgb(255 255 255 / .10)" strokeWidth="5" strokeLinecap="round" />

      {/* Rear-view mirror, hanging from the roof line. */}
      <rect x="196" y="48" width="48" height="15" rx="6" fill="#0b1a2e" opacity=".85" />

      {/* Wipers resting on the bonnet. */}
      <path
        d="M120 206 L188 170 M250 206 L312 172"
        stroke="rgb(255 255 255 / .18)"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* The tag, stuck to the inside of the glass. */}
      <g transform="translate(166 86)">
        <rect
          x="0" y="0" width="108" height="98" rx="15"
          fill="url(#card)"
          stroke="rgb(255 255 255 / .6)"
          strokeWidth="2"
        />
        <g fill="#0b1a2e" transform="translate(23 13)">
          <rect x="0" y="0" width="17" height="17" rx="3" />
          <rect x="4" y="4" width="9" height="9" rx="1.5" fill="#e8eefb" />
          <rect x="45" y="0" width="17" height="17" rx="3" />
          <rect x="49" y="4" width="9" height="9" rx="1.5" fill="#e8eefb" />
          <rect x="0" y="45" width="17" height="17" rx="3" />
          <rect x="4" y="49" width="9" height="9" rx="1.5" fill="#e8eefb" />
          <rect x="23" y="2" width="4.5" height="4.5" />
          <rect x="32" y="2" width="4.5" height="4.5" />
          <rect x="23" y="11" width="4.5" height="4.5" />
          <rect x="36" y="11" width="4.5" height="4.5" />
          <rect x="23" y="23" width="4.5" height="4.5" />
          <rect x="32" y="23" width="4.5" height="4.5" />
          <rect x="45" y="23" width="4.5" height="4.5" />
          <rect x="54" y="23" width="4.5" height="4.5" />
          <rect x="2" y="23" width="4.5" height="4.5" />
          <rect x="11" y="23" width="4.5" height="4.5" />
          <rect x="23" y="32" width="4.5" height="4.5" />
          <rect x="45" y="32" width="4.5" height="4.5" />
          <rect x="23" y="45" width="4.5" height="4.5" />
          <rect x="32" y="54" width="4.5" height="4.5" />
          <rect x="45" y="45" width="4.5" height="4.5" />
          <rect x="54" y="54" width="4.5" height="4.5" />
          <rect x="36" y="45" width="4.5" height="4.5" />
        </g>
        <rect x="23" y="84" width="62" height="5" rx="2.5" fill="#56648a" opacity=".4" />
      </g>

      {/* The scan leaving the tag, towards the alert. */}
      <g stroke="#f5d458" strokeWidth="2.5" fill="none" strokeLinecap="round">
        <path d="M288 118 a24 24 0 0 1 0 30" opacity=".9" />
        <path d="M300 108 a40 40 0 0 1 0 50" opacity=".5" />
        <path d="M312 98 a56 56 0 0 1 0 70" opacity=".24" />
      </g>

      {/* The alert, arriving on a phone. */}
      <g transform="translate(316 18)">
        <rect
          x="0" y="0" width="108" height="50" rx="14"
          fill="#f5d458"
          stroke="rgb(255 255 255 / .4)"
          strokeWidth="1.5"
        />
        <circle cx="24" cy="25" r="11" fill="#0b1a2e" />
        <path
          d="M24 19.5 a4.6 4.6 0 0 0-4.6 4.6 v3.1 l-1.3 1.9 h11.8 l-1.3-1.9 v-3.1 A4.6 4.6 0 0 0 24 19.5 Z M22 30.4 a2 2 0 0 0 4 0 Z"
          fill="#f5d458"
        />
        <rect x="43" y="16" width="50" height="6" rx="3" fill="#0b1a2e" opacity=".85" />
        <rect x="43" y="28" width="32" height="6" rx="3" fill="#0b1a2e" opacity=".45" />
      </g>
    </svg>
  );
}

/**
 * Bespoke 72x72 duotone spot illustrations for the landing page's three core pillars,
 * pairing saturated ReflowCare geometric shapes with crisp #063242 line art.
 */

export function CapacityIllustration() {
  return (
    <svg
      viewBox="0 0 72 72"
      fill="none"
      aria-hidden="true"
      className="h-[72px] w-[72px] shrink-0"
    >
      {/* Offset rounded 5-point badge backdrop */}
      <path
        d="M27.4 20.6c1.5-2.6 5.2-2.6 6.7 0l3.3 5.6c.7 1.2 1.9 2 3.3 2.2l6.3 1c2.9.5 4.1 4 2 6.1l-4.6 4.5c-1 1-1.4 2.4-1.2 3.8l1.1 6.3c.5 2.9-2.5 5.1-5.1 3.7l-5.7-3c-1.2-.6-2.7-.6-3.9 0l-5.7 3c-2.6 1.4-5.6-.8-5.1-3.7l1.1-6.3c.2-1.4-.2-2.8-1.2-3.8l-4.6-4.5c-2.1-2.1-.9-5.6 2-6.1l6.3-1c1.4-.2 2.6-1 3.3-2.2l3.3-5.6Z"
        fill="#0F8A7A"
        fillOpacity="0.88"
        transform="translate(-4 3)"
      />

      {/* White-filled ward capacity card */}
      <rect
        x="22"
        y="12"
        width="36"
        height="40"
        rx="5"
        fill="#FFFFFF"
        stroke="#063242"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* Telemetry rows */}
      <path
        d="M28 21h16M28 27h22M28 33h14"
        stroke="#063242"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Bidirectional regional rebalance arrows */}
      <path
        d="M31 41h18m0 0-3-3m3 3-3 3M49 45H31m0 0 3-3m-3 3 3 3"
        stroke="#0F8A7A"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Clinical pulse dot */}
      <circle cx="53" cy="17" r="4" fill="#D02125" stroke="#FFFFFF" strokeWidth="1.5" />
    </svg>
  );
}

export function SupplyIllustration() {
  return (
    <svg
      viewBox="0 0 72 72"
      fill="none"
      aria-hidden="true"
      className="h-[72px] w-[72px] shrink-0"
    >
      {/* Offset tilted rounded triangle / shield backdrop */}
      <path
        d="M17.5 23.2c0-4.2 4.6-6.8 8.2-4.6l24.5 15c3.4 2.1 3.4 7.1 0 9.2l-24.5 15c-3.6 2.2-8.2-.4-8.2-4.6v-30Z"
        fill="#004058"
        fillOpacity="0.88"
        transform="rotate(-10 34 38)"
      />

      {/* Sterile supply kit box */}
      <rect
        x="23"
        y="17"
        width="36"
        height="34"
        rx="5"
        fill="#FFFFFF"
        stroke="#063242"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M23 26h36" stroke="#063242" strokeWidth="2.2" />

      {/* Circular stock-swap arrows */}
      <path
        d="M35.5 34.5a6.5 6.5 0 0 1 10.6-1.4m.4 0v-3m0 3h-3"
        stroke="#0F8A7A"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M46.5 40.5a6.5 6.5 0 0 1-10.6 1.4m-.4 0v3m0-3h3"
        stroke="#063242"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Solid red medical cross badge */}
      <circle cx="54" cy="17" r="6.5" fill="#D02125" stroke="#FFFFFF" strokeWidth="1.6" />
      <path
        d="M54 14v6M51 17h6"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function EcoIllustration() {
  return (
    <svg
      viewBox="0 0 72 72"
      fill="none"
      aria-hidden="true"
      className="h-[72px] w-[72px] shrink-0"
    >
      {/* Offset vertical rounded pill tag backdrop */}
      <rect
        x="14"
        y="22"
        width="26"
        height="40"
        rx="13"
        fill="#0F8A7A"
        fillOpacity="0.9"
      />

      {/* White-filled SDG 12 badge container */}
      <path
        d="M27 16c0-2.8 2.2-5 5-5h17c2.8 0 5 2.2 5 5v29c0 2.8-2.2 5-5 5H32c-2.8 0-5-2.2-5-5V16Z"
        fill="#FFFFFF"
        stroke="#063242"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* Leaf silhouette */}
      <path
        d="M47 18c-8 0-13 4.8-13 12 4.8 0 13-2.6 13-12Z"
        fill="#0F8A7A"
        fillOpacity="0.2"
        stroke="#063242"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M34 30c3.2-3.2 6.8-5.4 10-7"
        stroke="#0F8A7A"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Water droplet (L) & Energy bolt (kWh) */}
      <path
        d="M36.5 34.5c0 0-3.5 4.1-3.5 6.3a3.5 3.5 0 0 0 7 0c0-2.2-3.5-6.3-3.5-6.3Z"
        fill="#004058"
      />
      <path
        d="M47 33.5 43.5 39h3l-1.5 5 4.5-6h-3l.5-4.5Z"
        fill="#0F8A7A"
      />
    </svg>
  );
}

export function Logo({ size = 34 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
    >
      <g transform="translate(15 20)" opacity="0.88">
        <path
          d="M20 10 L20 5 C20 3 21.5 1 24 1 L46 1 C48.5 1 50 3 50 5 L50 10"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <rect
          x="5"
          y="10"
          width="60"
          height="48"
          rx="6"
          stroke="currentColor"
          strokeWidth="4"
        />
        <line
          x1="5"
          y1="28"
          x2="65"
          y2="28"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          opacity="0.72"
        />
        <path
          d="M25 38 L30 43 M30 38 L25 43"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          opacity="0.72"
        />
        <path
          d="M40 38 L45 43 M45 38 L40 43"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          opacity="0.72"
        />
      </g>
    </svg>
  );
}

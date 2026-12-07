import { defectColor } from "@/lib/inspections/status";

const BOXES = [
  { x: 70, y: 62, w: 86, h: 54, label: "Open circuit", defect: "open" },
  { x: 262, y: 128, w: 96, h: 58, label: "Short circuit", defect: "short" },
  { x: 150, y: 214, w: 62, h: 52, label: "Pin hole", defect: "pin-hole" },
] as const;

/**
 * Stylised schematic of a board with localized defect overlays. Illustrative diagram,
 * not a model prediction, and labelled as such wherever shown.
 */
export function InspectionIllustration() {
  return (
    <svg
      viewBox="0 0 440 320"
      role="img"
      aria-label="Illustration: a circuit board with three suspected defects outlined and labelled"
      className="block w-full"
    >
      <defs>
        <clipPath id="board-clip">
          <rect x="16" y="16" width="408" height="288" rx="10" />
        </clipPath>
      </defs>
      <rect x="16" y="16" width="408" height="288" rx="10" fill="var(--viewer-surface)" />
      <g clipPath="url(#board-clip)">
        <g
          fill="none"
          stroke="var(--brand-glow)"
          strokeOpacity="0.48"
          strokeWidth="2.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M16 90 H96" />
          <path d="M128 90 H230 L262 122 H424" />
          <path d="M16 150 H180 L212 182 H300 L332 150 H424" />
          <path d="M16 168 H170 L200 198 H310 L350 168 H424" />
          <path d="M16 240 H160" />
          <path d="M200 240 H300 L330 270 H424" />
          <path d="M370 16 V84 L340 114 V150" />
          <path d="M60 304 V262 L90 232 V168" />
          <path d="M302 150 V168" strokeOpacity="0.88" />
        </g>
        <g
          fill="var(--viewer-surface)"
          stroke="var(--brand-glow)"
          strokeOpacity="0.72"
          strokeWidth="2.75"
        >
          {[
            [96, 90],
            [128, 90],
            [262, 122],
            [370, 84],
            [340, 150],
            [90, 232],
            [160, 240],
            [200, 240],
            [330, 270],
            [60, 262],
            [400, 122],
            [400, 270],
          ].map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="5.5" />
          ))}
        </g>
        <circle
          cx="181"
          cy="240"
          r="4"
          fill="var(--viewer-surface)"
          stroke="var(--brand-glow)"
          strokeOpacity="0.55"
        />
      </g>

      {BOXES.map((box) => {
        const color = defectColor(box.defect);
        return (
          <g key={box.label}>
            <rect
              x={box.x}
              y={box.y}
              width={box.w}
              height={box.h}
              rx="2.5"
              fill={color}
              fillOpacity="0.16"
              stroke={color}
              strokeWidth="2.5"
            />
            <rect
              x={box.x - 1.25}
              y={box.y - 20}
              width={box.label.length * 6.6 + 14}
              height="20"
              rx="3"
              fill={color}
            />
            <text
              x={box.x + 6}
              y={box.y - 6}
              fontSize="11.5"
              fontWeight="600"
              fill="var(--primary-foreground)"
              fontFamily="var(--font-sans)"
            >
              {box.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

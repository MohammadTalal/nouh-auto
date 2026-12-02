// Side views of car shapes for "Search by body style" (SPEC 27.1). Our own
// drawings: an outlined body, solid windows and ringed wheels, in the text colour.

// both wheel arches, shared by every body (wheels at x 28 and 92)
const ARCHES =
  "L103.5 38 A11.5 11.5 0 0 0 80.5 38 L39.5 38 A11.5 11.5 0 0 0 16.5 38 Z";

const SHAPES: Record<
  string,
  { body: string; windows: string[]; extra?: string }
> = {
  sedan: {
    body: `M6 38 L5 28 Q6 24 12 23 Q26 10 44 8 L64 8 Q74 9 86 21 L106 24 Q113 27 114 31 L114 38 ${ARCHES}`,
    windows: [
      "M23 22 Q32 13 44 11.5 L48 11.5 L48 22 Z",
      "M52 11.3 L63 11.3 Q71 12 80 21.5 L52 22 Z",
    ],
  },
  coupe: {
    body: `M6 38 L6 29 Q7 25 14 24 Q30 12 50 10 L58 10 Q68 11 80 22 L106 25 Q113 29 114 33 L114 38 ${ARCHES}`,
    windows: ["M28 23 Q38 14.5 50 13 L57 13 Q65 14 74 22.5 Z"],
  },
  suv: {
    body: `M6 38 L6 24 Q6 20 10 18 L16 10 Q17 8 20 8 L74 8 Q78 8 82 12 L92 21 L108 24 Q114 25 114 30 L114 38 ${ARCHES}`,
    windows: [
      "M13 19 L19 11 L40 11 L40 19 Z",
      "M44 11 L58 11 L58 19 L44 19 Z",
      "M62 11 L74 11 Q76 11 78 13 L86 20 L62 20 Z",
    ],
  },
  minivan: {
    body: `M6 38 L6 18 Q7 10 16 8 L70 7 Q78 7 86 14 L98 22 L108 25 Q114 26 114 31 L114 38 ${ARCHES}`,
    windows: [
      "M12 18 Q13 12 20 11 L36 11 L36 19 Z",
      "M40 11 L62 10.5 L62 19 L40 19 Z",
      "M66 10.5 L72 10.5 Q77 11 83 15 L90 20 L66 20 Z",
    ],
  },
  truck: {
    body: `M4 38 L4 22 L46 22 L46 10 Q46 8 48 8 L70 8 Q74 8 78 12 L88 21 L108 24 Q114 25 114 30 L114 38 ${ARCHES}`,
    windows: [
      "M50 11 L58 11 L58 20 L50 20 Z",
      "M62 11 L70 11 Q73 11 76 14 L82 20 L62 20 Z",
    ],
    // the top rail of the bed
    extra: "M4 26 L46 26",
  },
};

export function BodyStyleDrawing({
  body,
  className = "h-12 w-30",
}: {
  body: string;
  className?: string;
}) {
  const shape = SHAPES[body] ?? SHAPES.sedan;
  return (
    <svg
      aria-hidden
      viewBox="0 0 120 48"
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
      strokeLinecap="round"
      className={className}
    >
      <path d={shape.body} strokeWidth={3.2} />
      {shape.windows.map((d) => (
        <path key={d} d={d} fill="currentColor" stroke="none" />
      ))}
      {shape.extra && <path d={shape.extra} strokeWidth={2} />}
      {/* the lower side line and a door handle */}
      <path d="M42 32 L76 33" strokeWidth={1.5} />
      <path d="M54 26 L59 26" strokeWidth={1.5} />
      {[28, 92].map((x) => (
        <g key={x}>
          <circle cx={x} cy="38" r="8.5" strokeWidth={3} fill="none" />
          <circle cx={x} cy="38" r="3.2" strokeWidth={2.2} fill="none" />
        </g>
      ))}
    </svg>
  );
}

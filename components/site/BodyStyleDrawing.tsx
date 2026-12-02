// Side views of car shapes for "Search by body style" (SPEC 27.1). Our own
// drawings: an outlined body, solid windows and ringed wheels, in the text colour.

// both wheel arches, shared by every body (wheels at x 32 and 110)
const ARCHES =
  "L123.35 46 A13.5 13.5 0 1 0 96.65 46 L45.35 46 A13.5 13.5 0 1 0 18.65 46 Z";

type Shape = {
  body: string;
  windows: string[];
  // thin lines: handles, lights, rails
  lines: string[];
};

// the side mirror at the base of the windscreen
const mirror = (x: number, y: number) =>
  `M${x} ${y} Q${x + 3} ${y - 1.5} ${x + 5} ${y + 0.5} L${x + 4} ${y + 2.5} Z`;

const SHAPES: Record<string, Shape> = {
  sedan: {
    body: `M8 46 L7 40 L9 38 L8 33 Q9 30 13 30 Q40 11 62 11 Q76 11 92 26 L124 30 Q132 32 133 37 L134 44 L132 46 ${ARCHES}`,
    windows: [
      "M22 29 Q36 17 52 15 L56 15 L55 29 Z",
      "M59 15 L64 14.8 Q74 15.5 86 28 L59 28.5 Z",
      mirror(86, 27.5),
    ],
    lines: [
      "M58 33 L63 33",
      "M80 33 L85 33",
      "M128 37 L133 37",
      "M8 35 L12 34.5",
    ],
  },
  coupe: {
    body: `M8 46 L8 38 Q9 33 16 32 L30 31 Q42 15 60 14 Q72 14 88 28 L124 31 Q132 33 132 38 L133 44 L131 46 ${ARCHES}`,
    windows: [
      "M34 30.5 Q44 18 56 17 L58 17 L57 30.5 Z",
      "M61 17 Q72 17.5 84 29.5 L61 30 Z",
      mirror(87, 29.5),
    ],
    lines: ["M64 34 L69 34", "M127 38 L132 38", "M8 36 L13 35.5"],
  },
  suv: {
    body: `M8 46 L7 36 Q7 26 10 22 L16 12 Q18 9 22 9 L84 9 Q88 9 92 13 L102 27 L126 30 Q133 32 133 38 L134 44 L132 46 ${ARCHES}`,
    windows: [
      "M14 24 L20 13 L36 13 L36 25 Z",
      "M40 13 L64 13 L64 25.5 L40 25.5 Z",
      "M68 13 L82 13 Q85 13 88 16 L97 26.5 L68 26.5 Z",
      mirror(97, 27.5),
    ],
    lines: ["M46 31 L51 31", "M74 31 L79 31", "M128 37 L133 37"],
  },
  minivan: {
    body: `M8 46 L7 28 Q8 10 20 8 L80 7.5 Q88 7.5 96 14 L112 28 L128 31 Q134 33 134 38 L134 44 L132 46 ${ARCHES}`,
    windows: [
      "M13 26 Q14 14 24 12 L40 12 L40 26 Z",
      "M44 12 L70 11.5 L70 26 L44 26 Z",
      "M74 11.5 L82 11.5 Q88 12 95 17 L104 27 L74 27 Z",
      mirror(104, 28.5),
    ],
    lines: ["M44 29.5 L70 29.5", "M76 32 L81 32", "M129 37 L134 37"],
  },
  truck: {
    body: `M6 46 L6 30 L60 30 L60 12 Q60 9 63 9 L86 9 Q90 9 94 13 L104 27 L128 30 Q134 32 134 38 L135 44 L133 46 ${ARCHES}`,
    windows: [
      "M64 12.5 L74 12.5 L74 26.5 L64 26.5 Z",
      "M78 12.5 L86 12.5 Q89 12.5 92 15.5 L99 26.5 L78 26.5 Z",
      mirror(99, 28),
    ],
    // the bed rail, a tail light, the cab handle and the grille
    lines: ["M6 34 L56 34", "M6 38 L10 38", "M66 32 L71 32", "M129 37 L134 37"],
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
      viewBox="0 4 142 54"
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
      {shape.lines.map((d) => (
        <path key={d} d={d} strokeWidth={1.8} />
      ))}
      {/* the lower side line */}
      <path d="M46 41 Q70 40 95 41.5" strokeWidth={1.6} />
      {[32, 110].map((x) => (
        <g key={x}>
          <circle cx={x} cy="44" r="10" strokeWidth={3.5} />
          <circle cx={x} cy="44" r="3.6" strokeWidth={2.6} />
        </g>
      ))}
    </svg>
  );
}

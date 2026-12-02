// Line drawings of car shapes for "Search by body style" (SPEC 27.1). Our own
// simple outlines, drawn in the current text colour.

const BODIES: Record<string, string> = {
  sedan: "M4 22 L8 16 L18 14 L26 8 L42 8 L50 14 L58 16 L60 22 Z",
  coupe: "M4 22 L8 17 L20 15 L30 9 L42 9 L52 15 L58 17 L60 22 Z",
  hatchback: "M4 22 L8 16 L18 14 L26 8 L48 8 L56 14 L58 22 Z",
  wagon: "M4 22 L8 16 L18 14 L26 8 L54 8 L58 14 L60 22 Z",
  convertible: "M4 22 L8 16 L22 14 L28 10 L31 14 L58 15 L60 22 Z",
  suv: "M4 24 L6 16 L16 14 L22 6 L52 6 L58 13 L60 24 Z",
  minivan: "M4 24 L6 15 L14 6 L56 6 L60 14 L60 24 Z",
  van: "M4 24 L4 12 L10 5 L60 5 L60 24 Z",
  truck: "M4 24 L6 16 L16 14 L22 6 L34 6 L36 14 L60 14 L60 24 Z",
};

// the side window line for each shape
const WINDOWS: Record<string, string> = {
  sedan: "M22 14 L28 10 L40 10 L46 14 Z",
  coupe: "M24 15 L31 11 L40 11 L47 15 Z",
  hatchback: "M22 14 L28 10 L46 10 L52 14 Z",
  wagon: "M22 14 L28 10 L52 10 L55 14 Z",
  convertible: "",
  suv: "M18 13 L24 8 L50 8 L55 13 Z",
  minivan: "M12 13 L17 8 L54 8 L57 13 Z",
  van: "M8 12 L12 7 L22 7 L22 12 Z",
  truck: "M18 13 L24 8 L32 8 L32 13 Z",
};

export function BodyStyleDrawing({
  body,
  className = "h-12 w-24",
}: {
  body: string;
  className?: string;
}) {
  const shape = BODIES[body] ? body : "sedan";
  return (
    <svg
      aria-hidden
      viewBox="0 0 64 32"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinejoin="round"
      className={className}
    >
      <path d={BODIES[shape]} />
      {WINDOWS[shape] && <path d={WINDOWS[shape]} />}
      <circle cx="16" cy="24" r="4.5" fill="var(--background, white)" />
      <circle cx="48" cy="24" r="4.5" fill="var(--background, white)" />
      <circle cx="16" cy="24" r="1.6" />
      <circle cx="48" cy="24" r="1.6" />
    </svg>
  );
}

// Umbral's mark (umbral-app brand/umbral-mark.svg): a doorway, an arch open at the bottom, with
// the three bars of the voice inside it, short, tall, short. `fill` (0 to 1 each) fills the bars
// from the bottom, the way the toll fills them; without it the mark is complete.
type Props = { className?: string; fill?: [number, number, number]; draw?: number };

const BARS = [
  { x: 24, y0: 50, y1: 38 },
  { x: 32, y0: 57, y1: 31 },
  { x: 40, y0: 50, y1: 38 },
];

export function Mark({ className = "mark", fill, draw }: Props) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
      <path
        className="mark-arch"
        d="M13 56V32a19 19 0 0 1 38 0v24"
        fill="none"
        strokeWidth="9"
        strokeLinecap="round"
        pathLength={1}
        style={draw === undefined ? undefined : { strokeDasharray: 1, strokeDashoffset: 1 - draw }}
      />
      {BARS.map((b, i) => {
        const f = fill ? fill[i] : 1;
        const y = b.y0 + (b.y1 - b.y0) * f;
        return (
          <g key={i}>
            {fill ? <path className="mark-ghost" d={`M${b.x} ${b.y0}V${b.y1}`} fill="none" strokeWidth="6" strokeLinecap="round" /> : null}
            {f > 0.001 ? <path className="mark-bar" d={`M${b.x} ${b.y0}V${y.toFixed(2)}`} fill="none" strokeWidth="6" strokeLinecap="round" /> : null}
          </g>
        );
      })}
    </svg>
  );
}

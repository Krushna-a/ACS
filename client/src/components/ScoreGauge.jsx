/**
 * Animated credit score gauge (SVG arc).
 * Score range: 300–900.
 */
export default function ScoreGauge({ score, band, color }) {
  const min = 300;
  const max = 900;
  const pct = (score - min) / (max - min); // 0–1

  // Arc parameters
  const cx = 120,
    cy = 110,
    r = 90;
  const startAngle = -210; // degrees
  const sweepAngle = 240;
  const angle = startAngle + pct * sweepAngle;

  const toRad = (deg) => (deg * Math.PI) / 180;
  const arcX = (deg) => cx + r * Math.cos(toRad(deg));
  const arcY = (deg) => cy + r * Math.sin(toRad(deg));

  const trackStart = { x: arcX(startAngle), y: arcY(startAngle) };
  const trackEnd = {
    x: arcX(startAngle + sweepAngle),
    y: arcY(startAngle + sweepAngle),
  };
  const fillEnd = { x: arcX(angle), y: arcY(angle) };

  const largeArcFill = pct * sweepAngle > 180 ? 1 : 0;

  return (
    <div className="flex flex-col items-center">
      <svg
        width="240"
        height="160"
        viewBox="0 0 240 160"
        aria-label={`Credit score: ${score}, ${band}`}
      >
        {/* Track */}
        <path
          d={`M ${trackStart.x} ${trackStart.y} A ${r} ${r} 0 1 1 ${trackEnd.x} ${trackEnd.y}`}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth="14"
          strokeLinecap="round"
        />
        {/* Fill */}
        {score > min && (
          <path
            d={`M ${trackStart.x} ${trackStart.y} A ${r} ${r} 0 ${largeArcFill} 1 ${fillEnd.x} ${fillEnd.y}`}
            fill="none"
            stroke={color}
            strokeWidth="14"
            strokeLinecap="round"
          />
        )}
        {/* Score text */}
        <text
          x={cx}
          y={cy + 8}
          textAnchor="middle"
          fontSize="32"
          fontWeight="700"
          fill="#111827"
        >
          {score}
        </text>
        <text
          x={cx}
          y={cy + 28}
          textAnchor="middle"
          fontSize="13"
          fill={color}
          fontWeight="600"
        >
          {band}
        </text>
        {/* Min/Max labels */}
        <text
          x={trackStart.x - 4}
          y={trackStart.y + 16}
          fontSize="11"
          fill="#9ca3af"
          textAnchor="middle"
        >
          300
        </text>
        <text
          x={trackEnd.x + 4}
          y={trackEnd.y + 16}
          fontSize="11"
          fill="#9ca3af"
          textAnchor="middle"
        >
          900
        </text>
      </svg>
    </div>
  );
}

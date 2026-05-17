import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

export default function ExplanationChart({ factors }) {
  if (!factors?.length) return null;

  const data = factors.map((f) => ({
    name: f.label,
    value: Math.abs(f.shap_value),
    direction: f.direction,
    impact: f.impact_text,
  }));

  return (
    <div>
      <h3 className="text-sm font-semibold text-gray-700 mb-3">
        Top Factors Influencing Your Score
      </h3>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 24 }}>
          <XAxis
            type="number"
            tick={{ fontSize: 11 }}
            tickFormatter={(v) => v.toFixed(3)}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={180}
            tick={{ fontSize: 11 }}
          />
          <Tooltip
            formatter={(value, _, props) => [
              `Impact: ${value.toFixed(4)}`,
              props.payload.impact,
            ]}
          />
          <Bar dataKey="value" radius={[0, 4, 4, 0]}>
            {data.map((entry, i) => (
              <Cell
                key={i}
                fill={entry.direction === "positive" ? "#22c55e" : "#ef4444"}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <div className="flex gap-4 mt-2 text-xs text-gray-500">
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded-sm bg-green-500 inline-block" />{" "}
          Reduces default risk
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded-sm bg-red-500 inline-block" />{" "}
          Increases default risk
        </span>
      </div>
    </div>
  );
}

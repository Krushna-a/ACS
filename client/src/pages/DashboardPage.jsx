import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import useAuthStore from "../store/authStore";
import api from "../services/api";
import ScoreGauge from "../components/ScoreGauge";

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const [latestScore, setLatestScore] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [scoreRes, histRes] = await Promise.allSettled([
          api.get("/scores/latest"),
          api.get("/scores/history"),
        ]);
        if (scoreRes.status === "fulfilled")
          setLatestScore(scoreRes.value.data);
        if (histRes.status === "fulfilled")
          setHistory(histRes.value.data.history);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">
          Welcome back, {user?.name?.split(" ")[0]}
        </h2>
        <p className="text-gray-500 text-sm mt-1">
          Here's your credit overview
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Score card */}
        <div className="card md:col-span-1 flex flex-col items-center">
          {loading ? (
            <div className="h-40 flex items-center justify-center text-gray-400">
              Loading...
            </div>
          ) : latestScore ? (
            <>
              <ScoreGauge
                score={latestScore.scoreResult.score}
                band={latestScore.scoreResult.band}
                color={latestScore.scoreResult.color}
              />
              <p className="text-xs text-gray-400 mt-2">
                Last assessed{" "}
                {new Date(latestScore.createdAt).toLocaleDateString()}
              </p>
            </>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500 text-sm mb-4">No score yet</p>
              <Link to="/apply" className="btn-primary text-sm">
                Get Your Score
              </Link>
            </div>
          )}
        </div>

        {/* Quick stats */}
        <div className="card md:col-span-2 space-y-4">
          <h3 className="font-semibold text-gray-700">Score History</h3>
          {history.length > 1 ? (
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={history}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d) => new Date(d).toLocaleDateString()}
                  tick={{ fontSize: 10 }}
                />
                <YAxis domain={[300, 900]} tick={{ fontSize: 10 }} />
                <Tooltip
                  formatter={(v) => [v, "Score"]}
                  labelFormatter={(d) => new Date(d).toLocaleDateString()}
                />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-400 text-sm">
              Apply at least twice to see score trends.
            </p>
          )}
        </div>
      </div>

      {/* CTA */}
      <div className="card bg-gradient-to-r from-primary-600 to-blue-500 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-lg">Connect your bank account</h3>
            <p className="text-blue-100 text-sm mt-1">
              Use Account Aggregator to enrich your score with real transaction
              data
            </p>
          </div>
          <Link
            to="/connect-bank"
            className="bg-white text-primary-600 font-medium px-4 py-2 rounded-lg text-sm hover:bg-blue-50 transition-colors whitespace-nowrap"
          >
            Connect Now
          </Link>
        </div>
      </div>
    </div>
  );
}

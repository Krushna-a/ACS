import { useEffect, useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import api from "../services/api";

const BAND_COLORS = {
  Excellent: "#22c55e",
  Good: "#84cc16",
  Fair: "#f59e0b",
  Poor: "#f97316",
  "Very Poor": "#ef4444",
};

export default function AdminPage() {
  const [stats, setStats] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get("/scores/stats"), api.get("/applications?limit=20")])
      .then(([statsRes, appsRes]) => {
        setStats(statsRes.data);
        setApplications(appsRes.data.applications);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleDecision = async (id, decision) => {
    await api.patch(`/applications/${id}/decision`, { decision });
    setApplications((prev) =>
      prev.map((a) =>
        a._id === id
          ? { ...a, status: decision === "approved" ? "approved" : "rejected" }
          : a,
      ),
    );
  };

  if (loading)
    return (
      <div className="text-gray-400 text-center py-12">
        Loading admin data...
      </div>
    );

  const pieData =
    stats?.bandDistribution?.map((b) => ({
      name: b._id || "Unknown",
      value: b.count,
    })) || [];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">Admin Dashboard</h2>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Total Applications", value: stats?.total },
          { label: "Approved", value: stats?.approved },
          { label: "Rejected", value: stats?.rejected },
        ].map(({ label, value }) => (
          <div key={label} className="card text-center">
            <p className="text-3xl font-bold text-gray-900">{value ?? 0}</p>
            <p className="text-sm text-gray-500 mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Score distribution */}
      {pieData.length > 0 && (
        <div className="card">
          <h3 className="font-semibold text-gray-700 mb-4">
            Score Band Distribution
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={pieData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={80}
                label
              >
                {pieData.map((entry) => (
                  <Cell
                    key={entry.name}
                    fill={BAND_COLORS[entry.name] || "#94a3b8"}
                  />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Applications table */}
      <div className="card overflow-hidden p-0">
        <div className="px-6 py-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-700">Recent Applications</h3>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-6 py-3 text-gray-500 font-medium">
                User
              </th>
              <th className="text-left px-6 py-3 text-gray-500 font-medium">
                Score
              </th>
              <th className="text-left px-6 py-3 text-gray-500 font-medium">
                Default Prob.
              </th>
              <th className="text-left px-6 py-3 text-gray-500 font-medium">
                Status
              </th>
              <th className="px-6 py-3" />
            </tr>
          </thead>
          <tbody>
            {applications.map((app) => (
              <tr key={app._id} className="border-b border-gray-50">
                <td className="px-6 py-3 text-gray-700">
                  {app.userId?.name || "—"}
                </td>
                <td className="px-6 py-3 font-semibold">
                  {app.scoreResult?.score ?? "—"}
                </td>
                <td className="px-6 py-3 text-gray-500">
                  {app.scoreResult?.default_probability != null
                    ? `${(app.scoreResult.default_probability * 100).toFixed(1)}%`
                    : "—"}
                </td>
                <td className="px-6 py-3">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      app.status === "approved"
                        ? "bg-green-100 text-green-700"
                        : app.status === "rejected"
                          ? "bg-red-100 text-red-700"
                          : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {app.status}
                  </span>
                </td>
                <td className="px-6 py-3 text-right">
                  {app.status === "scored" && (
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() => handleDecision(app._id, "approved")}
                        className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded hover:bg-green-200"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleDecision(app._id, "rejected")}
                        className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded hover:bg-red-200"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

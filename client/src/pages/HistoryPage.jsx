import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

const STATUS_COLORS = {
  pending: "bg-gray-100 text-gray-600",
  processing: "bg-blue-100 text-blue-600",
  scored: "bg-purple-100 text-purple-600",
  approved: "bg-green-100 text-green-600",
  rejected: "bg-red-100 text-red-600",
};

export default function HistoryPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    api
      .get(`/applications?page=${page}&limit=10`)
      .then((res) => {
        setApplications(res.data.applications);
        setTotalPages(res.data.pages);
      })
      .finally(() => setLoading(false));
  }, [page]);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">Application History</h2>

      {loading ? (
        <div className="text-gray-400 text-center py-12">Loading...</div>
      ) : applications.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-500 mb-4">No applications yet.</p>
          <Link to="/apply" className="btn-primary">
            Apply Now
          </Link>
        </div>
      ) : (
        <div className="card overflow-hidden p-0">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-6 py-3 text-gray-500 font-medium">
                  Date
                </th>
                <th className="text-left px-6 py-3 text-gray-500 font-medium">
                  Score
                </th>
                <th className="text-left px-6 py-3 text-gray-500 font-medium">
                  Band
                </th>
                <th className="text-left px-6 py-3 text-gray-500 font-medium">
                  Status
                </th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody>
              {applications.map((app) => (
                <tr
                  key={app._id}
                  className="border-b border-gray-50 hover:bg-gray-50 transition-colors"
                >
                  <td className="px-6 py-4 text-gray-600">
                    {new Date(app.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 font-semibold text-gray-900">
                    {app.scoreResult?.score ?? "—"}
                  </td>
                  <td className="px-6 py-4">
                    {app.scoreResult?.band ? (
                      <span
                        className="px-2 py-1 rounded-full text-xs font-medium"
                        style={{
                          backgroundColor: app.scoreResult.color + "20",
                          color: app.scoreResult.color,
                        }}
                      >
                        {app.scoreResult.band}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[app.status]}`}
                    >
                      {app.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Link
                      to={`/results/${app._id}`}
                      className="text-primary-600 hover:underline text-xs font-medium"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {totalPages > 1 && (
            <div className="flex justify-center gap-2 p-4">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn-secondary text-xs px-3 py-1"
              >
                Prev
              </button>
              <span className="text-sm text-gray-500 self-center">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="btn-secondary text-xs px-3 py-1"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

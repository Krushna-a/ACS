import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../services/api";
import ScoreGauge from "../components/ScoreGauge";
import ExplanationChart from "../components/ExplanationChart";

export default function ResultPage() {
  const { id } = useParams();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/applications/${id}`)
      .then((res) => setApplication(res.data.application))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading)
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">
        Loading results...
      </div>
    );
  if (!application)
    return <div className="text-red-500">Application not found.</div>;

  const { scoreResult } = application;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Your Credit Score</h2>
        <p className="text-gray-500 text-sm mt-1">
          Assessed on {new Date(application.createdAt).toLocaleString()}
        </p>
      </div>

      {/* Score + summary */}
      <div className="card flex flex-col md:flex-row items-center gap-8">
        <ScoreGauge
          score={scoreResult.score}
          band={scoreResult.band}
          color={scoreResult.color}
        />

        <div className="flex-1 space-y-3">
          <div className="flex items-center gap-2">
            <span
              className="px-3 py-1 rounded-full text-sm font-semibold"
              style={{
                backgroundColor: scoreResult.color + "20",
                color: scoreResult.color,
              }}
            >
              {scoreResult.band}
            </span>
          </div>
          <p className="text-gray-600 text-sm">
            Default probability:{" "}
            <span className="font-semibold">
              {(scoreResult.default_probability * 100).toFixed(1)}%
            </span>
          </p>
          <p className="text-gray-500 text-sm leading-relaxed">
            {scoreResult.band === "Excellent" &&
              "You demonstrate very strong financial reliability. Lenders are likely to offer favorable terms."}
            {scoreResult.band === "Good" &&
              "You show solid financial behavior. Most lenders will view your application positively."}
            {scoreResult.band === "Fair" &&
              "Your financial profile is moderate. Some lenders may require additional documentation."}
            {scoreResult.band === "Poor" &&
              "Your profile shows some risk indicators. Consider improving savings and payment consistency."}
            {scoreResult.band === "Very Poor" &&
              "Your profile indicates high risk. Focus on building consistent income and payment history."}
          </p>
        </div>
      </div>

      {/* XAI Explanation */}
      {scoreResult.explanation?.top_factors?.length > 0 && (
        <div className="card">
          <ExplanationChart factors={scoreResult.explanation.top_factors} />
          <p className="text-xs text-gray-400 mt-4">
            This explanation is powered by SHAP (SHapley Additive exPlanations),
            showing how each factor contributed to your score.
          </p>
        </div>
      )}

      {/* Factor table */}
      {scoreResult.explanation?.top_factors?.length > 0 && (
        <div className="card">
          <h3 className="font-semibold text-gray-700 mb-3">
            Detailed Factor Breakdown
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-2 text-gray-500 font-medium">
                    Factor
                  </th>
                  <th className="text-right py-2 text-gray-500 font-medium">
                    Impact
                  </th>
                  <th className="text-right py-2 text-gray-500 font-medium">
                    Effect
                  </th>
                </tr>
              </thead>
              <tbody>
                {scoreResult.explanation.top_factors.map((f, i) => (
                  <tr key={i} className="border-b border-gray-50">
                    <td className="py-2 text-gray-700">{f.label}</td>
                    <td className="py-2 text-right font-mono text-xs text-gray-500">
                      {f.shap_value.toFixed(4)}
                    </td>
                    <td className="py-2 text-right">
                      <span
                        className={`text-xs font-medium ${f.direction === "positive" ? "text-green-600" : "text-red-500"}`}
                      >
                        {f.direction === "positive"
                          ? "↓ Reduces risk"
                          : "↑ Increases risk"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="flex gap-3">
        <Link to="/apply" className="btn-secondary">
          Apply Again
        </Link>
        <Link to="/dashboard" className="btn-primary">
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  BuildingLibraryIcon,
  CheckCircleIcon,
  BeakerIcon,
  ArrowPathIcon,
} from "@heroicons/react/24/outline";
import api from "../services/api";
import toast from "react-hot-toast";

const STEPS = ["select", "consent", "fetch", "done"];

export default function AAConsentPage() {
  const [step, setStep] = useState("select");
  const [testAccounts, setTestAccounts] = useState([]);
  const [selectedVua, setSelectedVua] = useState("");
  const [customVua, setCustomVua] = useState("");
  const [consentData, setConsentData] = useState(null);
  const [fetchedData, setFetchedData] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get("/aa/test-accounts")
      .then((res) => setTestAccounts(res.data.testAccounts));
  }, []);

  const activeVua = selectedVua || customVua;

  const handleInitiateConsent = async () => {
    if (!activeVua) return toast.error("Select or enter a VUA");
    setLoading(true);
    try {
      const res = await api.post("/aa/consent", { vua: activeVua });
      setConsentData(res.data);
      setStep("consent");
      toast.success("Consent request created");
    } finally {
      setLoading(false);
    }
  };

  const handleFetchData = async () => {
    setLoading(true);
    try {
      const res = await api.post("/aa/data/fetch");
      setFetchedData(res.data);
      setStep("done");
      toast.success(
        `Fetched ${res.data.transactionCount || "mock"} transactions`,
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <h2 className="text-2xl font-bold text-gray-900">
            Connect Your Bank
          </h2>
          <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
            <BeakerIcon className="w-3 h-3" /> Sandbox Mode
          </span>
        </div>
        <p className="text-gray-500 text-sm">
          Using Setu AA sandbox with test bank accounts. No real bank
          credentials needed.
        </p>
      </div>

      {/* Progress bar */}
      <div className="flex items-center gap-2">
        {["Select Account", "Consent", "Fetch Data", "Done"].map((label, i) => {
          const stepKey = STEPS[i];
          const current = STEPS.indexOf(step);
          const isDone = i < current;
          const isActive = i === current;
          return (
            <div key={label} className="flex items-center gap-2 flex-1">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0
                ${isDone ? "bg-green-500 text-white" : isActive ? "bg-primary-600 text-white" : "bg-gray-200 text-gray-400"}`}
              >
                {isDone ? "✓" : i + 1}
              </div>
              <span
                className={`text-xs ${isActive ? "text-primary-600 font-medium" : "text-gray-400"}`}
              >
                {label}
              </span>
              {i < 3 && (
                <div
                  className={`flex-1 h-0.5 ${isDone ? "bg-green-400" : "bg-gray-200"}`}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Step 1: Select test account */}
      {step === "select" && (
        <div className="space-y-4">
          <div className="card space-y-3">
            <h3 className="font-semibold text-gray-700 flex items-center gap-2">
              <BeakerIcon className="w-4 h-4 text-amber-500" />
              Setu Sandbox Test Accounts
            </h3>
            <p className="text-xs text-gray-500">
              These are pre-configured test VUAs provided by Setu for sandbox
              testing.
            </p>
            <div className="space-y-2">
              {testAccounts.map((acc) => (
                <button
                  key={acc.vua}
                  onClick={() => {
                    setSelectedVua(acc.vua);
                    setCustomVua("");
                  }}
                  className={`w-full text-left p-3 rounded-lg border-2 transition-colors ${
                    selectedVua === acc.vua
                      ? "border-primary-500 bg-primary-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-800">
                        {acc.label}
                      </p>
                      <p className="text-xs text-gray-400 font-mono mt-0.5">
                        {acc.vua}
                      </p>
                    </div>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-600 font-medium">
                      {acc.expectedBand}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="card space-y-2">
            <h3 className="font-semibold text-gray-700 text-sm">
              Or enter a custom VUA
            </h3>
            <input
              className="input"
              placeholder="e.g. 9999999999@finvu"
              value={customVua}
              onChange={(e) => {
                setCustomVua(e.target.value);
                setSelectedVua("");
              }}
            />
            <p className="text-xs text-gray-400">
              Format: mobilenumber@finvu — use any Setu sandbox test number
            </p>
          </div>

          <button
            onClick={handleInitiateConsent}
            disabled={loading || !activeVua}
            className="btn-primary w-full"
          >
            <BuildingLibraryIcon className="w-4 h-4 inline mr-2" />
            {loading ? "Initiating..." : "Initiate Consent Request"}
          </button>
        </div>
      )}

      {/* Step 2: Consent created */}
      {step === "consent" && (
        <div className="card space-y-4">
          <div className="flex items-start gap-3 p-3 bg-green-50 rounded-lg">
            <CheckCircleIcon className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-green-800">
                Consent request created
              </p>
              <p className="text-xs text-green-600 mt-0.5">
                Handle:{" "}
                <code className="bg-green-100 px-1 rounded">
                  {consentData?.consentHandle}
                </code>
              </p>
            </div>
          </div>

          <div className="text-sm text-gray-600 space-y-2">
            <p>In a real flow, the user would be redirected to:</p>
            <code className="block bg-gray-100 p-2 rounded text-xs break-all">
              {consentData?.redirectUrl}
            </code>
            <p className="text-gray-500 text-xs">
              In sandbox mode, consent is auto-approved for test VUAs. Click
              below to fetch the data.
            </p>
          </div>

          <button
            onClick={handleFetchData}
            disabled={loading}
            className="btn-primary w-full"
          >
            <ArrowPathIcon
              className={`w-4 h-4 inline mr-2 ${loading ? "animate-spin" : ""}`}
            />
            {loading ? "Fetching data..." : "Fetch Bank Data"}
          </button>
        </div>
      )}

      {/* Step 3: Done */}
      {step === "done" && fetchedData && (
        <div className="space-y-4">
          <div className="card text-center space-y-3">
            <CheckCircleIcon className="w-12 h-12 text-green-500 mx-auto" />
            <h3 className="font-semibold text-gray-800">
              Bank data fetched successfully
            </h3>
            <p className="text-gray-500 text-sm">
              {fetchedData.transactionCount
                ? `${fetchedData.transactionCount} transactions analyzed`
                : "Mock transaction data analyzed"}
            </p>
          </div>

          {/* Extracted features preview */}
          <div className="card space-y-3">
            <h3 className="font-semibold text-gray-700 text-sm">
              Extracted Financial Indicators
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                {
                  label: "Annual Income (est.)",
                  value: `₹${fetchedData.features?.AMT_INCOME_TOTAL?.toLocaleString("en-IN") ?? "—"}`,
                },
                {
                  label: "Savings Ratio",
                  value:
                    fetchedData.features?._savingsRatio != null
                      ? `${(fetchedData.features._savingsRatio * 100).toFixed(0)}%`
                      : "—",
                },
                {
                  label: "Income Regularity",
                  value:
                    fetchedData.features?._incomeRegularity != null
                      ? `${(fetchedData.features._incomeRegularity * 100).toFixed(0)}%`
                      : "—",
                },
                {
                  label: "UPI Transactions",
                  value: fetchedData.features?._upiTransactionCount ?? "—",
                },
              ].map(({ label, value }) => (
                <div key={label} className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">{label}</p>
                  <p className="text-base font-semibold text-gray-800 mt-0.5">
                    {value}
                  </p>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-400">
              These indicators are used to enrich your credit score alongside
              your application data.
            </p>
          </div>

          <button
            onClick={() => navigate("/apply")}
            className="btn-primary w-full"
          >
            Get Your Enriched Credit Score
          </button>
        </div>
      )}
    </div>
  );
}

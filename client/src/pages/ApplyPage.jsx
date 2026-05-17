import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import toast from "react-hot-toast";

const EDUCATION_OPTIONS = [
  "Lower secondary",
  "Secondary / secondary special",
  "Incomplete higher",
  "Higher education",
  "Academic degree",
];
const INCOME_OPTIONS = [
  "Working",
  "Commercial associate",
  "Pensioner",
  "State servant",
  "Student",
  "Businessman",
  "Unemployed",
];
const CONTRACT_OPTIONS = ["Cash loans", "Revolving loans"];

export default function ApplyPage() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      CODE_GENDER: "M",
      NAME_CONTRACT_TYPE: "Cash loans",
      NAME_EDUCATION_TYPE: "Secondary / secondary special",
      NAME_INCOME_TYPE: "Working",
      FLAG_OWN_CAR: "N",
      FLAG_OWN_REALTY: "N",
      CNT_CHILDREN: 0,
      CNT_FAM_MEMBERS: 2,
    },
  });
  const navigate = useNavigate();

  const onSubmit = async (data) => {
    // Convert age/employment to DAYS (negative)
    const payload = {
      ...data,
      AMT_INCOME_TOTAL: parseFloat(data.AMT_INCOME_TOTAL),
      AMT_CREDIT: parseFloat(data.AMT_CREDIT),
      AMT_ANNUITY: parseFloat(data.AMT_ANNUITY) || null,
      AMT_GOODS_PRICE: parseFloat(data.AMT_GOODS_PRICE) || null,
      DAYS_BIRTH: -(parseInt(data.age_years) * 365),
      DAYS_EMPLOYED: data.employed_years
        ? -(parseInt(data.employed_years) * 365)
        : 365243,
      CNT_CHILDREN: parseInt(data.CNT_CHILDREN),
      CNT_FAM_MEMBERS: parseInt(data.CNT_FAM_MEMBERS),
    };
    delete payload.age_years;
    delete payload.employed_years;

    const res = await api.post("/applications", payload);
    toast.success("Score calculated successfully!");
    navigate(`/results/${res.data.application._id}`);
  };

  const Field = ({ label, name, type = "text", rules = {}, children }) => (
    <div>
      <label className="label">{label}</label>
      {children || (
        <input type={type} className="input" {...register(name, rules)} />
      )}
      {errors[name] && (
        <p className="text-red-500 text-xs mt-1">{errors[name].message}</p>
      )}
    </div>
  );

  return (
    <div className="max-w-2xl">
      <h2 className="text-2xl font-bold text-gray-900 mb-1">
        Credit Assessment
      </h2>
      <p className="text-gray-500 text-sm mb-6">
        Fill in your financial details to get your alternate credit score.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Financial */}
        <div className="card space-y-4">
          <h3 className="font-semibold text-gray-700">Financial Information</h3>
          <div className="grid grid-cols-2 gap-4">
            <Field
              label="Annual Income (₹)"
              name="AMT_INCOME_TOTAL"
              type="number"
              rules={{
                required: "Required",
                min: { value: 1, message: "Must be positive" },
              }}
            />
            <Field
              label="Loan Amount Requested (₹)"
              name="AMT_CREDIT"
              type="number"
              rules={{
                required: "Required",
                min: { value: 1, message: "Must be positive" },
              }}
            />
            <Field
              label="Monthly Annuity (₹)"
              name="AMT_ANNUITY"
              type="number"
            />
            <Field
              label="Goods Price (₹)"
              name="AMT_GOODS_PRICE"
              type="number"
            />
          </div>
        </div>

        {/* Personal */}
        <div className="card space-y-4">
          <h3 className="font-semibold text-gray-700">Personal Details</h3>
          <div className="grid grid-cols-2 gap-4">
            <Field
              label="Age (years)"
              name="age_years"
              type="number"
              rules={{
                required: "Required",
                min: { value: 18, message: "Must be 18+" },
                max: { value: 80, message: "Max 80" },
              }}
            />
            <Field label="Years Employed" name="employed_years" type="number" />
            <Field label="Gender" name="CODE_GENDER">
              <select className="input" {...register("CODE_GENDER")}>
                <option value="M">Male</option>
                <option value="F">Female</option>
              </select>
            </Field>
            <Field label="Contract Type" name="NAME_CONTRACT_TYPE">
              <select className="input" {...register("NAME_CONTRACT_TYPE")}>
                {CONTRACT_OPTIONS.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </Field>
            <Field label="Education" name="NAME_EDUCATION_TYPE">
              <select className="input" {...register("NAME_EDUCATION_TYPE")}>
                {EDUCATION_OPTIONS.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </Field>
            <Field label="Income Type" name="NAME_INCOME_TYPE">
              <select className="input" {...register("NAME_INCOME_TYPE")}>
                {INCOME_OPTIONS.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </Field>
            <Field label="Children" name="CNT_CHILDREN" type="number" />
            <Field
              label="Family Members"
              name="CNT_FAM_MEMBERS"
              type="number"
            />
            <Field label="Owns Car?" name="FLAG_OWN_CAR">
              <select className="input" {...register("FLAG_OWN_CAR")}>
                <option value="N">No</option>
                <option value="Y">Yes</option>
              </select>
            </Field>
            <Field label="Owns Property?" name="FLAG_OWN_REALTY">
              <select className="input" {...register("FLAG_OWN_REALTY")}>
                <option value="N">No</option>
                <option value="Y">Yes</option>
              </select>
            </Field>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="btn-primary w-full py-3 text-base"
        >
          {isSubmitting ? "Calculating score..." : "Calculate My Credit Score"}
        </button>
      </form>
    </div>
  );
}

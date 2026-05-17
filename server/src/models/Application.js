const mongoose = require("mongoose");

const applicationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "processing", "scored", "approved", "rejected"],
      default: "pending",
    },

    // Financial inputs
    financialData: {
      AMT_INCOME_TOTAL: { type: Number, required: true },
      AMT_CREDIT: { type: Number, required: true },
      AMT_ANNUITY: Number,
      AMT_GOODS_PRICE: Number,
      CODE_GENDER: String,
      DAYS_BIRTH: Number,
      DAYS_EMPLOYED: Number,
      DAYS_REGISTRATION: Number,
      DAYS_ID_PUBLISH: Number,
      CNT_FAM_MEMBERS: Number,
      CNT_CHILDREN: Number,
      NAME_EDUCATION_TYPE: String,
      NAME_INCOME_TYPE: String,
      NAME_CONTRACT_TYPE: String,
      FLAG_OWN_CAR: String,
      FLAG_OWN_REALTY: String,
      EXT_SOURCE_1: Number,
      EXT_SOURCE_2: Number,
      EXT_SOURCE_3: Number,
      REGION_POPULATION_RELATIVE: Number,
      REGION_RATING_CLIENT: Number,
      HOUR_APPR_PROCESS_START: Number,
      OBS_30_CNT_SOCIAL_CIRCLE: Number,
      DEF_30_CNT_SOCIAL_CIRCLE: Number,
      OBS_60_CNT_SOCIAL_CIRCLE: Number,
      DEF_60_CNT_SOCIAL_CIRCLE: Number,
      AMT_REQ_CREDIT_BUREAU_YEAR: Number,
    },

    // AA-enriched data flag
    aaDataUsed: { type: Boolean, default: false },
    aaConsentId: { type: String, default: null },

    // ML result
    scoreResult: {
      score: Number,
      band: String,
      color: String,
      default_probability: Number,
      explanation: {
        top_factors: [
          {
            feature: String,
            label: String,
            value: Number,
            shap_value: Number,
            direction: String,
            impact_text: String,
          },
        ],
        base_value: Number,
      },
    },

    // Lender decision
    lenderDecision: {
      decision: { type: String, enum: ["approved", "rejected", "review"] },
      decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      decidedAt: Date,
      remarks: String,
    },
  },
  { timestamps: true },
);

applicationSchema.index({ userId: 1, createdAt: -1 });
applicationSchema.index({ status: 1 });

module.exports = mongoose.model("Application", applicationSchema);

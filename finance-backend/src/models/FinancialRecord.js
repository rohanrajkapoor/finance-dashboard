// src/models/FinancialRecord.js
// ---------------------------------------------------------------------------
// Mongoose schema and model for the financial_records collection.
//
// Design decisions:
//   • date is stored as a native JavaScript Date object (not a string).
//     This enables proper date-range queries and MongoDB date operators
//     in the dashboard aggregation pipelines.
//   • isDeleted (soft-delete flag) is indexed so filtering it out is fast.
//   • createdBy is a reference (ObjectId) to the User collection, allowing
//     .populate("createdBy") to join user data in a single query.
//   • Compound index on { type, date } speeds up the most common dashboard
//     queries (totals by type within a date range).
// ---------------------------------------------------------------------------

const mongoose = require("mongoose");

const financialRecordSchema = new mongoose.Schema(
  {
    amount: {
      type:     Number,
      required: [true, "Amount is required"],
      min:      [0.01, "Amount must be greater than 0"],
    },
    type: {
      type:     String,
      required: [true, "Type is required"],
      enum:     {
        values:  ["income", "expense"],
        message: "Type must be 'income' or 'expense'",
      },
    },
    category: {
      type:      String,
      required:  [true, "Category is required"],
      trim:      true,
      maxlength: [50, "Category cannot exceed 50 characters"],
    },
    date: {
      type:     Date,
      required: [true, "Date is required"],
    },
    notes: {
      type:      String,
      trim:      true,
      maxlength: [500, "Notes cannot exceed 500 characters"],
      default:   null,
    },
    isDeleted: {
      type:    Boolean,
      default: false,
      index:   true, // indexed for fast soft-delete filtering
    },
    createdBy: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      "User",
      required: [true, "Creator reference is required"],
    },
  },
  {
    timestamps: true, // auto-adds createdAt and updatedAt
  }
);

// ── Indexes for common query patterns ───────────────────────────────────────
// These speed up the dashboard aggregation pipelines significantly.
financialRecordSchema.index({ type: 1, date: -1 });      // totals by type + date range
financialRecordSchema.index({ category: 1, type: 1 });   // category breakdown
financialRecordSchema.index({ isDeleted: 1, date: -1 }); // all-records listing

const FinancialRecord = mongoose.model("FinancialRecord", financialRecordSchema);

module.exports = FinancialRecord;

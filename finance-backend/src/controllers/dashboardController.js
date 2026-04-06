// src/controllers/dashboardController.js
// ---------------------------------------------------------------------------
// Dashboard analytics using MongoDB Aggregation Pipelines.
//
// The aggregation pipeline is MongoDB's equivalent of SQL GROUP BY + SUM.
// Each pipeline is an array of "stages" that transform documents step by step:
//
//   $match  → filter (like WHERE)
//   $group  → group and aggregate (like GROUP BY + SUM/COUNT)
//   $sort   → order results (like ORDER BY)
//   $project → reshape the output (like SELECT aliases)
//   $limit  → cap results (like LIMIT)
// ---------------------------------------------------------------------------

const FinancialRecord = require("../models/FinancialRecord");

// ── Shared base filter ───────────────────────────────────────────────────────
// All aggregations exclude soft-deleted records.
const ACTIVE = { isDeleted: false };

// ── GET /api/dashboard/summary ───────────────────────────────────────────────
const getSummary = async (req, res, next) => {
  try {
    // Aggregate all records into a single { totalIncome, totalExpenses } object
    const result = await FinancialRecord.aggregate([
      { $match: ACTIVE },
      {
        $group: {
          _id: null,  // _id: null means "group everything together"
          totalIncome: {
            $sum: { $cond: [{ $eq: ["$type", "income"] }, "$amount", 0] },
          },
          totalExpenses: {
            $sum: { $cond: [{ $eq: ["$type", "expense"] }, "$amount", 0] },
          },
        },
      },
      {
        $project: {
          _id:           0,
          totalIncome:   { $round: ["$totalIncome",   2] },
          totalExpenses: { $round: ["$totalExpenses", 2] },
        },
      },
    ]);

    // If there are no records at all, result is []
    const totals      = result[0] || { totalIncome: 0, totalExpenses: 0 };
    const netBalance  = parseFloat((totals.totalIncome - totals.totalExpenses).toFixed(2));

    return res.status(200).json({
      success: true,
      data: {
        total_income:   totals.totalIncome,
        total_expenses: totals.totalExpenses,
        net_balance:    netBalance,
        status:         netBalance >= 0 ? "surplus" : "deficit",
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/dashboard/categories ────────────────────────────────────────────
const getCategoryBreakdown = async (req, res, next) => {
  try {
    const categories = await FinancialRecord.aggregate([
      { $match: ACTIVE },
      {
        $group: {
          _id:   { category: "$category", type: "$type" },
          total: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          _id:      0,
          category: "$_id.category",
          type:     "$_id.type",
          total:    { $round: ["$total", 2] },
          count:    1,
        },
      },
      { $sort: { total: -1 } },
    ]);

    return res.status(200).json({
      success: true,
      data: {
        income:  categories.filter((c) => c.type === "income"),
        expense: categories.filter((c) => c.type === "expense"),
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/dashboard/trends/monthly ────────────────────────────────────────
const getMonthlyTrends = async (req, res, next) => {
  try {
    const months = parseInt(req.query.months) || 6;
    if (months < 1 || months > 24) {
      return res.status(400).json({
        success: false,
        message: "months must be between 1 and 24",
      });
    }

    // Compute the start date: N months ago from today
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);
    startDate.setDate(1);                  // start from the 1st of that month
    startDate.setHours(0, 0, 0, 0);

    const trends = await FinancialRecord.aggregate([
      {
        $match: {
          ...ACTIVE,
          date: { $gte: startDate },
        },
      },
      {
        // $dateToString groups dates into "YYYY-MM" buckets
        $group: {
          _id: {
            month: { $dateToString: { format: "%Y-%m", date: "$date" } },
          },
          income: {
            $sum: { $cond: [{ $eq: ["$type", "income"] }, "$amount", 0] },
          },
          expenses: {
            $sum: { $cond: [{ $eq: ["$type", "expense"] }, "$amount", 0] },
          },
        },
      },
      {
        $project: {
          _id:      0,
          month:    "$_id.month",
          income:   { $round: ["$income",   2] },
          expenses: { $round: ["$expenses", 2] },
        },
      },
      { $sort: { month: 1 } },
    ]);

    return res.status(200).json({
      success: true,
      data: { months, trends },
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/dashboard/trends/weekly ─────────────────────────────────────────
const getWeeklyTrends = async (req, res, next) => {
  try {
    const weeks = parseInt(req.query.weeks) || 4;
    if (weeks < 1 || weeks > 52) {
      return res.status(400).json({
        success: false,
        message: "weeks must be between 1 and 52",
      });
    }

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - weeks * 7);
    startDate.setHours(0, 0, 0, 0);

    const trends = await FinancialRecord.aggregate([
      {
        $match: {
          ...ACTIVE,
          date: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            // ISO year + week number gives a stable weekly bucket
            year: { $isoWeekYear: "$date" },
            week: { $isoWeek:     "$date" },
          },
          income: {
            $sum: { $cond: [{ $eq: ["$type", "income"] }, "$amount", 0] },
          },
          expenses: {
            $sum: { $cond: [{ $eq: ["$type", "expense"] }, "$amount", 0] },
          },
        },
      },
      {
        $project: {
          _id:      0,
          week:     { $concat: [
            { $toString: "$_id.year" }, "-W",
            { $toString: "$_id.week" }
          ]},
          income:   { $round: ["$income",   2] },
          expenses: { $round: ["$expenses", 2] },
        },
      },
      { $sort: { week: 1 } },
    ]);

    return res.status(200).json({
      success: true,
      data: { weeks, trends },
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/dashboard/recent ─────────────────────────────────────────────────
const getRecentActivity = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 5;
    if (limit < 1 || limit > 50) {
      return res.status(400).json({
        success: false,
        message: "limit must be between 1 and 50",
      });
    }

    const records = await FinancialRecord
      .find({ isDeleted: false })
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 })
      .limit(limit);

    return res.status(200).json({
      success: true,
      data: { records },
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/dashboard/overview ───────────────────────────────────────────────
// Single endpoint that returns ALL dashboard data — for the initial page load.
const getOverview = async (req, res, next) => {
  try {
    // Fire all 4 queries in parallel — much faster than sequential awaits
    const [summaryResult, categories, monthly, recent] = await Promise.all([
      FinancialRecord.aggregate([
        { $match: ACTIVE },
        {
          $group: {
            _id:           null,
            totalIncome:   { $sum: { $cond: [{ $eq: ["$type", "income"]  }, "$amount", 0] } },
            totalExpenses: { $sum: { $cond: [{ $eq: ["$type", "expense"] }, "$amount", 0] } },
          },
        },
        {
          $project: {
            _id:           0,
            totalIncome:   { $round: ["$totalIncome",   2] },
            totalExpenses: { $round: ["$totalExpenses", 2] },
          },
        },
      ]),

      FinancialRecord.aggregate([
        { $match: ACTIVE },
        { $group: { _id: { category: "$category", type: "$type" }, total: { $sum: "$amount" }, count: { $sum: 1 } } },
        { $project: { _id: 0, category: "$_id.category", type: "$_id.type", total: { $round: ["$total", 2] }, count: 1 } },
        { $sort: { total: -1 } },
      ]),

      FinancialRecord.aggregate([
        {
          $match: {
            ...ACTIVE,
            date: { $gte: (() => { const d = new Date(); d.setMonth(d.getMonth() - 6); return d; })() },
          },
        },
        { $group: { _id: { month: { $dateToString: { format: "%Y-%m", date: "$date" } } }, income: { $sum: { $cond: [{ $eq: ["$type", "income"] }, "$amount", 0] } }, expenses: { $sum: { $cond: [{ $eq: ["$type", "expense"] }, "$amount", 0] } } } },
        { $project: { _id: 0, month: "$_id.month", income: { $round: ["$income", 2] }, expenses: { $round: ["$expenses", 2] } } },
        { $sort: { month: 1 } },
      ]),

      FinancialRecord.find({ isDeleted: false })
        .populate("createdBy", "name email")
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    const totals     = summaryResult[0] || { totalIncome: 0, totalExpenses: 0 };
    const netBalance = parseFloat((totals.totalIncome - totals.totalExpenses).toFixed(2));

    return res.status(200).json({
      success: true,
      data: {
        summary: {
          total_income:   totals.totalIncome,
          total_expenses: totals.totalExpenses,
          net_balance:    netBalance,
          status:         netBalance >= 0 ? "surplus" : "deficit",
        },
        categories: {
          income:  categories.filter((c) => c.type === "income"),
          expense: categories.filter((c) => c.type === "expense"),
        },
        monthly_trends:  monthly,
        recent_activity: recent,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getSummary,
  getCategoryBreakdown,
  getMonthlyTrends,
  getWeeklyTrends,
  getRecentActivity,
  getOverview,
};

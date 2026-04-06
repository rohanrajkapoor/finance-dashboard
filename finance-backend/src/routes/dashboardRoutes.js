// src/routes/dashboardRoutes.js
// ---------------------------------------------------------------------------
// Dashboard summary routes.
//
// Access control: all authenticated users can view dashboard summaries.
// (viewer, analyst, admin)
// ---------------------------------------------------------------------------

const express = require("express");
const router  = express.Router();

const {
  getSummary,
  getCategoryBreakdown,
  getMonthlyTrends,
  getWeeklyTrends,
  getRecentActivity,
  getOverview,
} = require("../controllers/dashboardController");

const { protect }  = require("../middleware/auth");
const { allRoles } = require("../middleware/rbac");

// All dashboard routes require login; all roles are permitted
router.get("/overview",         protect, allRoles, getOverview);
router.get("/summary",          protect, allRoles, getSummary);
router.get("/categories",       protect, allRoles, getCategoryBreakdown);
router.get("/trends/monthly",   protect, allRoles, getMonthlyTrends);
router.get("/trends/weekly",    protect, allRoles, getWeeklyTrends);
router.get("/recent",           protect, allRoles, getRecentActivity);

module.exports = router;

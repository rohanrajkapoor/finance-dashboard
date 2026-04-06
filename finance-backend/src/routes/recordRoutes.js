// src/routes/recordRoutes.js
// ---------------------------------------------------------------------------
// Financial record routes.
//
// Access control summary:
//   GET    /api/records        → analyst + admin (viewers cannot see raw records)
//   GET    /api/records/:id    → analyst + admin
//   POST   /api/records        → admin only
//   PATCH  /api/records/:id    → admin only
//   DELETE /api/records/:id    → admin only
// ---------------------------------------------------------------------------

const express = require("express");
const router  = express.Router();

const {
  getAllRecords,
  getRecordById,
  createRecord,
  updateRecord,
  deleteRecord,
} = require("../controllers/recordController");

const { protect }          = require("../middleware/auth");
const { adminOnly, analystAndAbove } = require("../middleware/rbac");
const {
  validateCreateRecord,
  validateUpdateRecord,
  validateRecordQuery,
} = require("../middleware/validate");

// Read: analyst and admin
router.get("/",    protect, analystAndAbove, validateRecordQuery, getAllRecords);
router.get("/:id", protect, analystAndAbove, getRecordById);

// Write: admin only
router.post("/",     protect, adminOnly, validateCreateRecord, createRecord);
router.patch("/:id", protect, adminOnly, validateUpdateRecord, updateRecord);
router.delete("/:id", protect, adminOnly, deleteRecord);

module.exports = router;

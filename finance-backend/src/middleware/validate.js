// src/middleware/validate.js
// ---------------------------------------------------------------------------
// Request body and query parameter validation using express-validator.
//
// Change from SQLite version: sortBy values updated to match Mongoose/MongoDB
// field names (camelCase: createdAt instead of created_at).
// ---------------------------------------------------------------------------

const { body, query, validationResult } = require("express-validator");

// ── Error collector ─────────────────────────────────────────────────────────
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array().map((e) => ({
        field:   e.path,
        message: e.msg,
      })),
    });
  }
  next();
};

// ── Auth ─────────────────────────────────────────────────────────────────────

const validateRegister = [
  body("name")
    .trim()
    .notEmpty().withMessage("Name is required")
    .isLength({ min: 2, max: 50 }).withMessage("Name must be 2–50 characters"),
  body("email")
    .trim()
    .notEmpty().withMessage("Email is required")
    .isEmail().withMessage("Must be a valid email address")
    .normalizeEmail(),
  body("password")
    .notEmpty().withMessage("Password is required")
    .isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
  body("role")
    .optional()
    .isIn(["viewer", "analyst", "admin"]).withMessage("Role must be viewer, analyst, or admin"),
  handleValidationErrors,
];

const validateLogin = [
  body("email")
    .trim()
    .notEmpty().withMessage("Email is required")
    .isEmail().withMessage("Must be a valid email"),
  body("password")
    .notEmpty().withMessage("Password is required"),
  handleValidationErrors,
];

// ── Users ────────────────────────────────────────────────────────────────────

const validateUpdateUser = [
  body("name")
    .optional().trim()
    .isLength({ min: 2, max: 50 }).withMessage("Name must be 2–50 characters"),
  body("role")
    .optional()
    .isIn(["viewer", "analyst", "admin"]).withMessage("Role must be viewer, analyst, or admin"),
  body("status")
    .optional()
    .isIn(["active", "inactive"]).withMessage("Status must be active or inactive"),
  handleValidationErrors,
];

// ── Financial Records ─────────────────────────────────────────────────────────

const validateCreateRecord = [
  body("amount")
    .notEmpty().withMessage("Amount is required")
    .isFloat({ gt: 0 }).withMessage("Amount must be a positive number"),
  body("type")
    .notEmpty().withMessage("Type is required")
    .isIn(["income", "expense"]).withMessage("Type must be 'income' or 'expense'"),
  body("category")
    .trim()
    .notEmpty().withMessage("Category is required")
    .isLength({ max: 50 }).withMessage("Category max 50 characters"),
  body("date")
    .notEmpty().withMessage("Date is required")
    .matches(/^\d{4}-\d{2}-\d{2}$/).withMessage("Date must be in YYYY-MM-DD format"),
  body("notes")
    .optional().trim()
    .isLength({ max: 500 }).withMessage("Notes max 500 characters"),
  handleValidationErrors,
];

const validateUpdateRecord = [
  body("amount")
    .optional()
    .isFloat({ gt: 0 }).withMessage("Amount must be a positive number"),
  body("type")
    .optional()
    .isIn(["income", "expense"]).withMessage("Type must be 'income' or 'expense'"),
  body("category")
    .optional().trim()
    .isLength({ max: 50 }).withMessage("Category max 50 characters"),
  body("date")
    .optional()
    .matches(/^\d{4}-\d{2}-\d{2}$/).withMessage("Date must be in YYYY-MM-DD format"),
  body("notes")
    .optional().trim()
    .isLength({ max: 500 }).withMessage("Notes max 500 characters"),
  handleValidationErrors,
];

// ── Record Query Params ───────────────────────────────────────────────────────
// Note: sortBy values are camelCase to match MongoDB / Mongoose field names.

const validateRecordQuery = [
  query("type")
    .optional()
    .isIn(["income", "expense"]).withMessage("Type must be 'income' or 'expense'"),
  query("startDate")
    .optional()
    .matches(/^\d{4}-\d{2}-\d{2}$/).withMessage("startDate must be YYYY-MM-DD"),
  query("endDate")
    .optional()
    .matches(/^\d{4}-\d{2}-\d{2}$/).withMessage("endDate must be YYYY-MM-DD"),
  query("page")
    .optional()
    .isInt({ min: 1 }).withMessage("page must be a positive integer"),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage("limit must be between 1 and 100"),
  query("sortBy")
    .optional()
    .isIn(["date", "amount", "category", "type", "createdAt"])
    .withMessage("sortBy must be one of: date, amount, category, type, createdAt"),
  query("sortOrder")
    .optional()
    .isIn(["ASC", "DESC", "asc", "desc"]).withMessage("sortOrder must be ASC or DESC"),
  handleValidationErrors,
];

module.exports = {
  validateRegister,
  validateLogin,
  validateUpdateUser,
  validateCreateRecord,
  validateUpdateRecord,
  validateRecordQuery,
};

// src/controllers/recordController.js
// ---------------------------------------------------------------------------
// Financial records CRUD with filtering, searching, sorting and pagination.
//
// Soft delete: setting isDeleted = true hides records from all queries
// without removing them (important for audit trails in financial systems).
// ---------------------------------------------------------------------------

const mongoose        = require("mongoose");
const FinancialRecord = require("../models/FinancialRecord");

// ── GET /api/records ─────────────────────────────────────────────────────────
const getAllRecords = async (req, res, next) => {
  try {
    const {
      type,
      category,
      startDate,
      endDate,
      search,
      page      = 1,
      limit     = 10,
      sortBy    = "date",
      sortOrder = "DESC",
    } = req.query;

    const pg  = parseInt(page,  10);
    const lim = parseInt(limit, 10);

    // ── Build filter ─────────────────────────────────────────────────────
    const filter = { isDeleted: false };  // always exclude soft-deleted records

    if (type)      filter.type     = type;
    if (category)  filter.category = category;

    // Date range filter: convert YYYY-MM-DD strings to Date objects
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) {
        // Set endDate to end of day so records ON that date are included
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.date.$lte = end;
      }
    }

    // Full-text search across notes and category (case-insensitive)
    if (search) {
      const regex = new RegExp(search, "i");
      filter.$or = [{ notes: regex }, { category: regex }];
    }

    // ── Sort direction ─────────────────────────────────────────────────────
    // MongoDB sort: 1 = ASC, -1 = DESC
    const sortDir = sortOrder.toUpperCase() === "ASC" ? 1 : -1;

    // Whitelist to prevent injection via the sort field
    const allowedSortFields = ["date", "amount", "category", "type", "createdAt"];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : "date";

    // ── Run count and data queries in parallel ─────────────────────────────
    const [total, rows] = await Promise.all([
      FinancialRecord.countDocuments(filter),
      FinancialRecord.find(filter)
        .populate("createdBy", "name email")  // JOIN equivalent
        .sort({ [safeSortBy]: sortDir })
        .skip((pg - 1) * lim)
        .limit(lim),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        rows,
        total,
        page:       pg,
        limit:      lim,
        totalPages: Math.ceil(total / lim),
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/records/:id ─────────────────────────────────────────────────────
const getRecordById = async (req, res, next) => {
  try {
    const record = await FinancialRecord
      .findOne({ _id: req.params.id, isDeleted: false })
      .populate("createdBy", "name email");

    if (!record) {
      return res.status(404).json({ success: false, message: "Record not found." });
    }

    return res.status(200).json({ success: true, data: { record } });
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({ success: false, message: "Invalid record ID format." });
    }
    next(err);
  }
};

// ── POST /api/records ────────────────────────────────────────────────────────
const createRecord = async (req, res, next) => {
  try {
    const { amount, type, category, date, notes } = req.body;

    const record = await FinancialRecord.create({
      amount:    parseFloat(amount),
      type,
      category,
      date:      new Date(date),    // convert YYYY-MM-DD string to Date
      notes:     notes || null,
      createdBy: req.user._id,      // set from the authenticated user
    });

    // Populate creator name for the response
    await record.populate("createdBy", "name email");

    return res.status(201).json({
      success: true,
      message: "Financial record created successfully.",
      data: { record },
    });
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/records/:id ───────────────────────────────────────────────────
const updateRecord = async (req, res, next) => {
  try {
    const { amount, type, category, date, notes } = req.body;

    // Only include provided fields in the update
    const updates = {};
    if (amount   !== undefined) updates.amount   = parseFloat(amount);
    if (type     !== undefined) updates.type     = type;
    if (category !== undefined) updates.category = category;
    if (date     !== undefined) updates.date     = new Date(date);
    if (notes    !== undefined) updates.notes    = notes;

    const record = await FinancialRecord.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      { $set: updates },
      { new: true, runValidators: true }
    ).populate("createdBy", "name email");

    if (!record) {
      return res.status(404).json({ success: false, message: "Record not found." });
    }

    return res.status(200).json({
      success: true,
      message: "Record updated successfully.",
      data: { record },
    });
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({ success: false, message: "Invalid record ID format." });
    }
    next(err);
  }
};

// ── DELETE /api/records/:id ──────────────────────────────────────────────────
// Soft delete: sets isDeleted = true — the document is NEVER physically removed
const deleteRecord = async (req, res, next) => {
  try {
    const record = await FinancialRecord.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      { $set: { isDeleted: true } },
      { new: true }
    );

    if (!record) {
      return res.status(404).json({
        success: false,
        message: "Record not found or already deleted.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Record deleted successfully.",
    });
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({ success: false, message: "Invalid record ID format." });
    }
    next(err);
  }
};

module.exports = { getAllRecords, getRecordById, createRecord, updateRecord, deleteRecord };

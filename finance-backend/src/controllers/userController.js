// src/controllers/userController.js
// ---------------------------------------------------------------------------
// User management — admin-only CRUD for managing other users.
//
// Uses Mongoose's fluent query API. findById(), find(), findByIdAndUpdate(),
// findByIdAndDelete() all return Promises — always await them.
// ---------------------------------------------------------------------------

const User    = require("../models/User");
const bcrypt  = require("bcryptjs");

// ── GET /api/users ───────────────────────────────────────────────────────────
const getAllUsers = async (req, res, next) => {
  try {
    const { role, status, page = 1, limit = 10 } = req.query;
    const pg  = parseInt(page,  10);
    const lim = parseInt(limit, 10);

    // Build filter object — only add fields that were actually provided
    const filter = {};
    if (role)   filter.role   = role;
    if (status) filter.status = status;

    // Run count and data queries in parallel for speed
    const [total, rows] = await Promise.all([
      User.countDocuments(filter),
      User.find(filter)
        .select("-password")               // never leak password hashes
        .sort({ createdAt: -1 })           // newest first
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

// ── GET /api/users/:id ───────────────────────────────────────────────────────
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select("-password");

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    return res.status(200).json({ success: true, data: { user } });
  } catch (err) {
    // Mongoose throws CastError when the id format is invalid (not a valid ObjectId)
    if (err.name === "CastError") {
      return res.status(400).json({ success: false, message: "Invalid user ID format." });
    }
    next(err);
  }
};

// ── POST /api/users ──────────────────────────────────────────────────────────
// Admin creates a user with an explicit role
const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered.",
      });
    }

    // User.create() triggers the pre-save hook which hashes the password
    const user = await User.create({ name, email, password, role });

    return res.status(201).json({
      success: true,
      message: "User created successfully.",
      data: { user },  // toJSON() strips password
    });
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/users/:id ─────────────────────────────────────────────────────
const updateUser = async (req, res, next) => {
  try {
    // Guard: admin cannot deactivate their own account
    if (
      req.params.id === req.user._id.toString() &&
      req.body.status === "inactive"
    ) {
      return res.status(400).json({
        success: false,
        message: "You cannot deactivate your own account.",
      });
    }

    // Only allow safe fields to be updated (never allow password change here)
    const { name, role, status } = req.body;
    const updates = {};
    if (name   !== undefined) updates.name   = name;
    if (role   !== undefined) updates.role   = role;
    if (status !== undefined) updates.status = status;

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      {
        new:          true,   // return the updated document
        runValidators: true,  // enforce schema validations on the update
      }
    ).select("-password");

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    return res.status(200).json({
      success: true,
      message: "User updated successfully.",
      data: { user },
    });
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({ success: false, message: "Invalid user ID format." });
    }
    next(err);
  }
};

// ── DELETE /api/users/:id ────────────────────────────────────────────────────
const deleteUser = async (req, res, next) => {
  try {
    // Guard: admin cannot delete themselves
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot delete your own account.",
      });
    }

    const user = await User.findByIdAndDelete(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    return res.status(200).json({
      success: true,
      message: "User deleted successfully.",
    });
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({ success: false, message: "Invalid user ID format." });
    }
    next(err);
  }
};

module.exports = { getAllUsers, getUserById, createUser, updateUser, deleteUser };

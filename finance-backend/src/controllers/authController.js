// src/controllers/authController.js
// ---------------------------------------------------------------------------
// Handles user registration, login, and profile retrieval.
//
// All functions are async — Mongoose queries return Promises.
// Passwords are hashed by the User model's pre-save hook, so this
// controller just sets user.password = plaintext and calls .save().
// ---------------------------------------------------------------------------

const jwt  = require("jsonwebtoken");
const User = require("../models/User");

// ── Helper: sign a JWT ───────────────────────────────────────────────────────
const signToken = (id, role) =>
  jwt.sign(
    { id, role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );

// ── POST /api/auth/register ──────────────────────────────────────────────────
const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    // Check for duplicate email before attempting to insert
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered.",
      });
    }

    // Create the user — the pre-save hook in User.js hashes the password
    const user  = await User.create({ name, email, password, role });
    const token = signToken(user._id, user.role);

    // user.toJSON() already strips the password (defined in the model)
    return res.status(201).json({
      success: true,
      message: "Account created successfully.",
      data: { user, token },
    });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/auth/login ─────────────────────────────────────────────────────
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // .select("+password") overrides the { select: false } on the password field
    // so we can compare it — it is NOT returned in the response
    const user = await User.findOne({ email }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      // Generic message — don't reveal which field was wrong
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    if (user.status === "inactive") {
      return res.status(401).json({
        success: false,
        message: "Your account is deactivated. Contact an admin.",
      });
    }

    const token = signToken(user._id, user.role);

    // toJSON() strips the password automatically
    return res.status(200).json({
      success: true,
      message: "Login successful.",
      data: { user, token },
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/auth/me ─────────────────────────────────────────────────────────
const getMe = async (req, res, next) => {
  try {
    // req.user is attached by the protect middleware (already a Mongoose doc)
    return res.status(200).json({
      success: true,
      data: { user: req.user },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, getMe };

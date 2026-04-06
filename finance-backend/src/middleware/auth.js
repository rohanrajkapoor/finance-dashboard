// src/middleware/auth.js
// ---------------------------------------------------------------------------
// JWT authentication middleware.
//
// Runs before every protected route:
//   1. Extracts the Bearer token from the Authorization header
//   2. Verifies the JWT signature
//   3. Loads the CURRENT user from MongoDB (catches role/status changes
//      made after the token was issued — no re-login required)
//   4. Attaches the user document to req.user
//
// Changed from original: now async because MongoDB queries are async.
// ---------------------------------------------------------------------------

const jwt  = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  // ── Step 1: Extract token ───────────────────────────────────────────────
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "No token provided. Please log in.",
    });
  }

  const token = authHeader.split(" ")[1]; // "Bearer <token>" → "<token>"

  // ── Step 2: Verify the token ────────────────────────────────────────────
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    const message =
      err.name === "TokenExpiredError"
        ? "Token has expired. Please log in again."
        : "Invalid token. Please log in.";
    return res.status(401).json({ success: false, message });
  }

  // ── Step 3: Load fresh user data from MongoDB ───────────────────────────
  // We re-fetch on every request so that if an admin deactivates a user or
  // changes their role, it takes effect immediately (no cache lag).
  // password field is excluded by default (select: false in schema).
  try {
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User no longer exists.",
      });
    }

    if (user.status === "inactive") {
      return res.status(401).json({
        success: false,
        message: "Your account has been deactivated. Contact an admin.",
      });
    }

    // ── Step 4: Attach user to request ─────────────────────────────────
    req.user = user;
    next();
  } catch (err) {
    next(err); // pass DB errors to the global error handler
  }
};

module.exports = { protect };

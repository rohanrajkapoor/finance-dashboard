// src/middleware/rbac.js
// ---------------------------------------------------------------------------
// Role-Based Access Control (RBAC) middleware.
//
// Usage in routes:
//   router.post("/users", protect, authorize("admin"), createUser);
//   router.get("/records", protect, authorize("analyst", "admin"), getRecords);
//
// How it works:
//   authorize(...allowedRoles) returns a middleware function.
//   That middleware checks if req.user.role is in the allowedRoles list.
//   If not → 403 Forbidden.
//
// Role hierarchy (highest → lowest):
//   admin    – full access (manage users, records, dashboard)
//   analyst  – read records + dashboard summaries
//   viewer   – only view dashboard summaries
// ---------------------------------------------------------------------------

/**
 * authorize(...roles)
 * Returns an Express middleware that allows only users whose role
 * is included in the given list.
 *
 * Must be used AFTER the `protect` middleware (which sets req.user).
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      // Should not happen if protect runs first, but defensive check
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: [${allowedRoles.join(", ")}]. Your role: ${req.user.role}.`,
      });
    }

    next();
  };
};

// ---------------------------------------------------------------------------
// Convenience shorthand middleware (can be used directly in routes)
// ---------------------------------------------------------------------------

/** Only admins */
const adminOnly = authorize("admin");

/** Admins and analysts */
const analystAndAbove = authorize("admin", "analyst");

/** Everyone who is logged in (viewer, analyst, admin) */
const allRoles = authorize("admin", "analyst", "viewer");

module.exports = { authorize, adminOnly, analystAndAbove, allRoles };

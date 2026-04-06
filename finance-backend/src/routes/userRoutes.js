// src/routes/userRoutes.js
// ---------------------------------------------------------------------------
// User management routes.
//
// Access control summary:
//   GET  /api/users        → admin only
//   GET  /api/users/:id    → admin only
//   POST /api/users        → admin only (create user with specific role)
//   PATCH /api/users/:id   → admin only
//   DELETE /api/users/:id  → admin only
// ---------------------------------------------------------------------------

const express = require("express");
const router  = express.Router();

const {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
} = require("../controllers/userController");

const { protect }       = require("../middleware/auth");
const { adminOnly }     = require("../middleware/rbac");
const { validateRegister, validateUpdateUser } = require("../middleware/validate");

// All user management routes require authentication AND admin role
// protect → checks JWT and loads req.user
// adminOnly → checks req.user.role === 'admin'

router.get("/",    protect, adminOnly, getAllUsers);
router.get("/:id", protect, adminOnly, getUserById);
router.post("/",   protect, adminOnly, validateRegister, createUser);
router.patch("/:id", protect, adminOnly, validateUpdateUser, updateUser);
router.delete("/:id", protect, adminOnly, deleteUser);

module.exports = router;

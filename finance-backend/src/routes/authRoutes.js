// src/routes/authRoutes.js
// ---------------------------------------------------------------------------
// Authentication routes — public (no JWT required)
// ---------------------------------------------------------------------------

const express = require("express");
const router  = express.Router();

const { register, login, getMe } = require("../controllers/authController");
const { protect }                 = require("../middleware/auth");
const { validateRegister, validateLogin } = require("../middleware/validate");

// POST /api/auth/register  → create a new account
router.post("/register", validateRegister, register);

// POST /api/auth/login     → get a JWT token
router.post("/login", validateLogin, login);

// GET  /api/auth/me        → get current logged-in user info (requires token)
router.get("/me", protect, getMe);

module.exports = router;

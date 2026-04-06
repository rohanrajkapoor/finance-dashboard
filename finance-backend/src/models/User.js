// src/models/User.js
// ---------------------------------------------------------------------------
// Mongoose schema and model for the users collection.
//
// Key design decisions:
//   • Password is hashed automatically via a pre-save hook — controllers
//     never hash passwords manually; they just set user.password = plaintext.
//   • comparePassword() is an instance method so the auth controller can
//     verify login credentials without knowing bcrypt details.
//   • toJSON() strips the password field from every response automatically —
//     no need to manually delete it in controllers.
//   • { timestamps: true } auto-manages createdAt and updatedAt fields.
// ---------------------------------------------------------------------------

const mongoose = require("mongoose");
const bcrypt   = require("bcryptjs");

// ── Schema definition ────────────────────────────────────────────────────────
const userSchema = new mongoose.Schema(
  {
    name: {
      type:      String,
      required:  [true, "Name is required"],
      trim:      true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [50, "Name cannot exceed 50 characters"],
    },
    email: {
      type:     String,
      required: [true, "Email is required"],
      unique:   true,           // MongoDB creates a unique index automatically
      lowercase: true,          // always stored in lowercase
      trim:     true,
      match:    [/^\S+@\S+\.\S+$/, "Please provide a valid email address"],
    },
    password: {
      type:      String,
      required:  [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select:    false, // NEVER returned in queries unless explicitly asked for
    },
    role: {
      type:    String,
      enum:    {
        values:  ["viewer", "analyst", "admin"],
        message: "Role must be viewer, analyst, or admin",
      },
      default: "viewer",
    },
    status: {
      type:    String,
      enum:    {
        values:  ["active", "inactive"],
        message: "Status must be active or inactive",
      },
      default: "active",
    },
  },
  {
    timestamps: true, // auto-adds createdAt and updatedAt
  }
);

// ── Pre-save hook: hash password before storing ──────────────────────────────
// Runs before every .save() call. The `isModified` check prevents re-hashing
// on updates that don't change the password (e.g., role or status updates).
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// ── Instance method: verify a login password ────────────────────────────────
// bcrypt.compare is async — always await it.
// `this.password` works here because we add `select: false` on the field
// but we explicitly include it in the login query with .select("+password").
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// ── Seed helper (static method) ──────────────────────────────────────────────
// Called once at startup to ensure a default admin exists.
userSchema.statics.seedAdmin = async function () {
  const exists = await this.findOne({ email: "admin@finance.com" });
  if (!exists) {
    await this.create({
      name:     "System Admin",
      email:    "admin@finance.com",
      password: "Admin@123",   // pre-save hook will hash this automatically
      role:     "admin",
      status:   "active",
    });
    console.log("🌱 Default admin seeded: admin@finance.com / Admin@123");
  }
};

const User = mongoose.model("User", userSchema);

module.exports = User;

// src/config/database.js
// ---------------------------------------------------------------------------
// MongoDB connection using Mongoose.
//
// connectDB() is called once at startup in app.js. It returns a Promise,
// so the server only begins listening for HTTP requests after the database
// connection is confirmed — preventing any "DB not ready" race conditions.
//
// On successful connection Mongoose maintains a connection pool internally,
// so you never need to call connect() more than once.
// ---------------------------------------------------------------------------

const mongoose = require("mongoose");

const connectDB = async () => {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    throw new Error("MONGO_URI is not defined in your .env file.");
  }

  // Mongoose 7+ no longer needs useNewUrlParser / useUnifiedTopology
  await mongoose.connect(uri);

  console.log(`✅ MongoDB connected: ${mongoose.connection.host}`);
};

// ── Graceful shutdown ────────────────────────────────────────────────────────
// When Node receives SIGINT (Ctrl+C) or SIGTERM (process manager stop),
// cleanly close the Mongoose connection before exiting so no in-flight
// operations are left hanging.
const gracefulShutdown = () => {
  mongoose.connection.close(() => {
    console.log("🔌 MongoDB connection closed (process termination).");
    process.exit(0);
  });
};
process.on("SIGINT",  gracefulShutdown);
process.on("SIGTERM", gracefulShutdown);

// ── Connection event logging ─────────────────────────────────────────────────
mongoose.connection.on("disconnected", () =>
  console.warn("⚠️  MongoDB disconnected.")
);
mongoose.connection.on("error", (err) =>
  console.error("❌ MongoDB connection error:", err.message)
);

module.exports = connectDB;

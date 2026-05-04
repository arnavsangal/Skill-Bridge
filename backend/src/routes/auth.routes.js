const express = require("express");
const { authRequired } = require("../middleware/auth");
const {
  createSession,
  createUser,
  deleteSession,
  getProfileByUserId,
  getNextUserId,
  getUserByEmail,
} = require("../db");
const { generateToken } = require("../utils/token");

const router = express.Router();

router.post("/register", async (req, res) => {
  const name = (req.body.name || "").trim();
  const email = (req.body.email || "").trim().toLowerCase();
  const password = req.body.password || "";

  if (!name || !email || !password) {
    return res.status(400).json({ message: "Name, email, and password are required." });
  }

  const existing = await getUserByEmail(email);
  if (existing) {
    return res.status(409).json({ message: "Email is already registered." });
  }

  const userId = await getNextUserId();
  await createUser({
    id: userId,
    name,
    email,
    password,
    timezone: "Asia/Kolkata",
  });

  const token = generateToken();
  await createSession(token, userId);

  return res.status(201).json({
    token,
    user: {
      id: userId,
      name,
      email,
      timezone: "Asia/Kolkata",
    },
    profile: null,
  });
});

router.post("/login", async (req, res) => {
  const email = (req.body.email || "").trim().toLowerCase();
  const password = req.body.password || "";

  const user = await getUserByEmail(email);
  if (!user) {
    return res.status(401).json({ message: "Invalid email or password." });
  }

  if (user.password !== password) {
    return res.status(401).json({ message: "Invalid email or password." });
  }

  const token = generateToken();
  await createSession(token, user.id);
  const profile = await getProfileByUserId(user.id);

  return res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      timezone: user.timezone,
    },
    profile,
  });
});

router.get("/me", authRequired, (req, res) => {
  const user = req.user;
  return res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      timezone: user.timezone,
    },
    profile: req.profile,
  });
});

router.post("/logout", authRequired, async (req, res) => {
  await deleteSession(req.token);
  return res.status(204).send();
});

module.exports = router;

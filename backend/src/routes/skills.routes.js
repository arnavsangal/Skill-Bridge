const express = require("express");
const { skills } = require("../data/store");

const router = express.Router();

router.get("/", (_req, res) => {
  res.json({ skills });
});

module.exports = router;
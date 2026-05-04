const express = require("express");
const { authRequired } = require("../middleware/auth");
const { getProfileByUserId, upsertProfile } = require("../db");

const router = express.Router();

router.use(authRequired);

router.get("/", async (req, res) => {
  const profile = await getProfileByUserId(req.user.id);
  return res.json({ profile });
});

router.put("/", async (req, res) => {
  const { primaryField, teachSkills, learnSkills, teachRatings } = req.body || {};

  if (!primaryField || !Array.isArray(teachSkills) || !Array.isArray(learnSkills)) {
    return res.status(400).json({
      message: "primaryField, teachSkills, and learnSkills are required.",
    });
  }

  const missingRating = teachSkills.some((skill) => {
    const rating = Number(teachRatings?.[skill]);
    return !Number.isInteger(rating) || rating < 1 || rating > 5;
  });
  if (missingRating) {
    return res.status(400).json({
      message: "Please provide rating (1-5) for each teachable skill.",
    });
  }

  const profile = await upsertProfile(req.user.id, {
    primaryField,
    teachSkills,
    learnSkills,
    teachRatings,
  });

  return res.json({ profile });
});

module.exports = router;

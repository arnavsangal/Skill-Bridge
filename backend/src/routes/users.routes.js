const express = require("express");
const { listUsersWithProfiles } = require("../db");

const router = express.Router();

router.get("/", async (req, res) => {
  const skillQuery = (req.query.skill || "").toString().trim().toLowerCase();

  const mapped = (await listUsersWithProfiles()).map((item) => ({
    id: item.id,
    name: item.name,
    timezone: item.timezone,
    avatar: item.profile?.avatar || "",
    canTeach: item.profile?.teachSkills || [],
    wantsToLearn: item.profile?.learnSkills || [],
    ratings: item.ratings || {
      callAverage: 0,
      callCount: 0,
      connectionAverage: 0,
      connectionCount: 0,
    },
  }));

  const filtered = skillQuery
    ? mapped.filter((item) =>
        item.canTeach.some((skill) => skill.toLowerCase().includes(skillQuery))
      )
    : mapped;

  res.json({ users: filtered, total: filtered.length });
});

module.exports = router;

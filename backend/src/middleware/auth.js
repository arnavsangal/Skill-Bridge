const { getProfileByUserId, getSessionUserId, getUserById } = require("../db");

async function authRequired(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    const [scheme, token] = authHeader.split(" ");

    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({ message: "Missing or invalid auth token." });
    }

    const userId = await getSessionUserId(token);
    if (!userId) {
      return res.status(401).json({ message: "Session expired or invalid token." });
    }

    const user = await getUserById(userId);
    if (!user) {
      return res.status(401).json({ message: "User not found for this token." });
    }

    req.user = user;
    req.token = token;
    req.profile = await getProfileByUserId(userId);
    next();
  } catch (error) {
    return res.status(500).json({ message: "Auth failed. Try again." });
  }
}

module.exports = {
  authRequired,
};

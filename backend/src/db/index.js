const { Pool } = require("pg");

const connectionString = process.env.DATABASE_URL || "";
const useSSL = process.env.DB_SSL !== "false";

const pool = new Pool({
  connectionString,
  ssl: useSSL ? { rejectUnauthorized: false } : false,
});

function parseJson(value, fallback) {
  if (value === null || value === undefined) {
    return fallback;
  }
  if (typeof value === "object") {
    return value;
  }
  try {
    return JSON.parse(value);
  } catch (_error) {
    return fallback;
  }
}

function normalizeProfile(row) {
  if (!row) {
    return null;
  }
  return {
    primaryField: row.primary_field || "",
    avatar: row.avatar || "",
    teachSkills: parseJson(row.teach_skills, []),
    learnSkills: parseJson(row.learn_skills, []),
    teachRatings: parseJson(row.teach_ratings, {}),
  };
}

function normalizeUserRating(row) {
  return {
    callAverage: Number(row.call_rating_average || 0),
    callCount: Number(row.call_rating_count || 0),
    connectionAverage: Number(row.connection_rating_average || 0),
    connectionCount: Number(row.connection_rating_count || 0),
  };
}

function normalizeVideoSession(row) {
  if (!row) {
    return null;
  }
  return {
    id: row.id,
    swapId: row.swap_id,
    startedBy: row.started_by,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    endedBy: row.ended_by,
    durationSeconds: row.duration_seconds,
    creditsAwarded: row.credits_awarded,
  };
}

function normalizeCallInvite(row) {
  if (!row) {
    return null;
  }
  return {
    id: row.id,
    swapId: row.swap_id,
    fromUserId: row.from_user_id,
    toUserId: row.to_user_id,
    status: row.status,
    createdAt: row.created_at,
    respondedAt: row.responded_at,
    fromUserName: row.from_user_name,
    toUserName: row.to_user_name,
    offerSkill: row.offer_skill,
    wantSkill: row.want_skill,
  };
}

async function getUserByEmail(email) {
  const result = await pool.query(
    "SELECT id, name, email, password, timezone FROM users WHERE email = $1 LIMIT 1",
    [email]
  );
  return result.rows[0] || null;
}

async function getUserById(id) {
  const result = await pool.query(
    "SELECT id, name, email, timezone FROM users WHERE id = $1 LIMIT 1",
    [id]
  );
  return result.rows[0] || null;
}

async function getProfileByUserId(userId) {
  const result = await pool.query(
    "SELECT user_id, primary_field, avatar, teach_skills, learn_skills, teach_ratings FROM profiles WHERE user_id = $1 LIMIT 1",
    [userId]
  );
  return normalizeProfile(result.rows[0]);
}

async function upsertProfile(userId, profile) {
  const payload = {
    primaryField: profile.primaryField || "",
    avatar: profile.avatar || "",
    teachSkills: Array.isArray(profile.teachSkills) ? profile.teachSkills : [],
    learnSkills: Array.isArray(profile.learnSkills) ? profile.learnSkills : [],
    teachRatings:
      profile.teachRatings && typeof profile.teachRatings === "object"
        ? profile.teachRatings
        : {},
  };

  await pool.query(
    `
    INSERT INTO profiles (user_id, primary_field, avatar, teach_skills, learn_skills, teach_ratings)
    VALUES ($1, $2, $3, $4, $5, $6)
    ON CONFLICT (user_id)
    DO UPDATE SET
      primary_field = EXCLUDED.primary_field,
      avatar = EXCLUDED.avatar,
      teach_skills = EXCLUDED.teach_skills,
      learn_skills = EXCLUDED.learn_skills,
      teach_ratings = EXCLUDED.teach_ratings,
      updated_at = CURRENT_TIMESTAMP
    `,
    [
      userId,
      payload.primaryField,
      payload.avatar,
      JSON.stringify(payload.teachSkills),
      JSON.stringify(payload.learnSkills),
      JSON.stringify(payload.teachRatings),
    ]
  );

  return payload;
}

async function createUser({ id, name, email, password, timezone }) {
  await pool.query(
    "INSERT INTO users (id, name, email, password, timezone) VALUES ($1, $2, $3, $4, $5)",
    [id, name, email, password, timezone || "Asia/Kolkata"]
  );
}

async function createSession(token, userId) {
  await pool.query("INSERT INTO sessions (token, user_id) VALUES ($1, $2)", [
    token,
    userId,
  ]);
}

async function deleteSession(token) {
  await pool.query("DELETE FROM sessions WHERE token = $1", [token]);
}

async function getSessionUserId(token) {
  const result = await pool.query(
    "SELECT user_id FROM sessions WHERE token = $1 LIMIT 1",
    [token]
  );
  return result.rows[0]?.user_id || null;
}

async function listUsersWithProfiles() {
  const result = await pool.query(
    `
    SELECT u.id, u.name, u.timezone,
           p.primary_field, p.avatar, p.teach_skills, p.learn_skills, p.teach_ratings,
           COALESCE(call_stats.avg_rating, 0) AS call_rating_average,
           COALESCE(call_stats.rating_count, 0) AS call_rating_count,
           COALESCE(connection_stats.avg_rating, 0) AS connection_rating_average,
           COALESCE(connection_stats.rating_count, 0) AS connection_rating_count
    FROM users u
    LEFT JOIN profiles p ON p.user_id = u.id
    LEFT JOIN (
      SELECT ratee_user_id,
             ROUND(AVG(stars)::numeric, 2) AS avg_rating,
             COUNT(*) AS rating_count
      FROM (
        SELECT DISTINCT ON (session_id, rater_user_id)
               ratee_user_id, stars, session_id, rater_user_id, created_at
        FROM call_ratings
        ORDER BY session_id, rater_user_id, created_at DESC
      ) call_rating_latest
      GROUP BY ratee_user_id
    ) AS call_stats ON call_stats.ratee_user_id = u.id
    LEFT JOIN (
      SELECT ratee_user_id,
             ROUND(AVG(stars)::numeric, 2) AS avg_rating,
             COUNT(*) AS rating_count
      FROM (
        SELECT DISTINCT ON (swap_id, rater_user_id)
               ratee_user_id, stars, swap_id, rater_user_id, created_at
        FROM connection_ratings
        ORDER BY swap_id, rater_user_id, created_at DESC
      ) connection_rating_latest
      GROUP BY ratee_user_id
    ) AS connection_stats ON connection_stats.ratee_user_id = u.id
    ORDER BY u.name ASC
    `
  );

  return result.rows.map((row) => ({
    id: row.id,
    name: row.name,
    timezone: row.timezone,
    profile: normalizeProfile(row),
    ratings: normalizeUserRating(row),
  }));
}

async function getNextUserId() {
  const result = await pool.query(
    "SELECT id FROM users WHERE id LIKE 'u%' ORDER BY CAST(SUBSTRING(id FROM 2) AS INTEGER) DESC LIMIT 1"
  );
  const lastId = result.rows[0]?.id || "";
  const lastNum = Number.parseInt(lastId.replace(/^u/, ""), 10);
  const nextNum = Number.isFinite(lastNum) ? lastNum + 1 : 1;
  return `u${nextNum}`;
}

async function createSwap({ fromUserId, toUserId, offerSkill, wantSkill, message }) {
  const result = await pool.query(
    `
    INSERT INTO swaps (from_user_id, to_user_id, offer_skill, want_skill, message, status)
    VALUES ($1, $2, $3, $4, $5, 'pending')
    RETURNING id, from_user_id, to_user_id, offer_skill, want_skill, message, status,
              completed_by_from, completed_by_to, completed_at, created_at, updated_at
    `,
    [fromUserId, toUserId, offerSkill, wantSkill, message || ""]
  );
  const row = result.rows[0];
  return {
    id: row.id,
    fromUserId: row.from_user_id,
    toUserId: row.to_user_id,
    offerSkill: row.offer_skill,
    wantSkill: row.want_skill,
    message: row.message,
    status: row.status,
    completedByFrom: row.completed_by_from,
    completedByTo: row.completed_by_to,
    completedAt: row.completed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function getSwapsForUser(userId) {
  const result = await pool.query(
    `
    SELECT id, from_user_id, to_user_id, offer_skill, want_skill, message, status,
           completed_by_from, completed_by_to, completed_at, created_at, updated_at
    FROM swaps
    WHERE from_user_id = $1 OR to_user_id = $1
    ORDER BY created_at DESC
    `,
    [userId]
  );

  return result.rows.map((row) => ({
    id: row.id,
    fromUserId: row.from_user_id,
    toUserId: row.to_user_id,
    offerSkill: row.offer_skill,
    wantSkill: row.want_skill,
    message: row.message,
    status: row.status,
    completedByFrom: row.completed_by_from,
    completedByTo: row.completed_by_to,
    completedAt: row.completed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

async function getSwapById(swapId) {
  const result = await pool.query(
    `
    SELECT id, from_user_id, to_user_id, offer_skill, want_skill, message, status,
           completed_by_from, completed_by_to, completed_at, created_at, updated_at
    FROM swaps
    WHERE id = $1
    LIMIT 1
    `,
    [swapId]
  );
  const row = result.rows[0];
  if (!row) {
    return null;
  }
  return {
    id: row.id,
    fromUserId: row.from_user_id,
    toUserId: row.to_user_id,
    offerSkill: row.offer_skill,
    wantSkill: row.want_skill,
    message: row.message,
    status: row.status,
    completedByFrom: row.completed_by_from,
    completedByTo: row.completed_by_to,
    completedAt: row.completed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function updateSwapStatus(swapId, status) {
  const result = await pool.query(
    `
    UPDATE swaps
    SET status = $2, updated_at = CURRENT_TIMESTAMP
    WHERE id = $1
    RETURNING id, from_user_id, to_user_id, offer_skill, want_skill, message, status,
              completed_by_from, completed_by_to, completed_at, created_at, updated_at
    `,
    [swapId, status]
  );
  const row = result.rows[0];
  if (!row) {
    return null;
  }
  return {
    id: row.id,
    fromUserId: row.from_user_id,
    toUserId: row.to_user_id,
    offerSkill: row.offer_skill,
    wantSkill: row.want_skill,
    message: row.message,
    status: row.status,
    completedByFrom: row.completed_by_from,
    completedByTo: row.completed_by_to,
    completedAt: row.completed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function markSwapCompletion(swapId, userId) {
  const updateResult = await pool.query(
    `
    UPDATE swaps
    SET completed_by_from = CASE WHEN from_user_id = $2 THEN true ELSE completed_by_from END,
        completed_by_to = CASE WHEN to_user_id = $2 THEN true ELSE completed_by_to END,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = $1
    RETURNING id, from_user_id, to_user_id, offer_skill, want_skill, message, status,
              completed_by_from, completed_by_to, completed_at, created_at, updated_at
    `,
    [swapId, userId]
  );

  const row = updateResult.rows[0];
  if (!row) {
    return null;
  }

  if (row.status === "accepted" && row.completed_by_from && row.completed_by_to) {
    const finalize = await pool.query(
      `
      UPDATE swaps
      SET status = 'completed',
          completed_at = COALESCE(completed_at, CURRENT_TIMESTAMP),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id, from_user_id, to_user_id, offer_skill, want_skill, message, status,
                completed_by_from, completed_by_to, completed_at, created_at, updated_at
      `,
      [swapId]
    );
    return {
      id: finalize.rows[0].id,
      fromUserId: finalize.rows[0].from_user_id,
      toUserId: finalize.rows[0].to_user_id,
      offerSkill: finalize.rows[0].offer_skill,
      wantSkill: finalize.rows[0].want_skill,
      message: finalize.rows[0].message,
      status: finalize.rows[0].status,
      completedByFrom: finalize.rows[0].completed_by_from,
      completedByTo: finalize.rows[0].completed_by_to,
      completedAt: finalize.rows[0].completed_at,
      createdAt: finalize.rows[0].created_at,
      updatedAt: finalize.rows[0].updated_at,
    };
  }

  return {
    id: row.id,
    fromUserId: row.from_user_id,
    toUserId: row.to_user_id,
    offerSkill: row.offer_skill,
    wantSkill: row.want_skill,
    message: row.message,
    status: row.status,
    completedByFrom: row.completed_by_from,
    completedByTo: row.completed_by_to,
    completedAt: row.completed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function getSwapMessages(swapId) {
  const result = await pool.query(
    `
    SELECT id, swap_id, sender_id, text, created_at
    FROM swap_messages
    WHERE swap_id = $1
    ORDER BY created_at ASC
    `,
    [swapId]
  );
  return result.rows.map((row) => ({
    id: row.id,
    swapId: row.swap_id,
    senderId: row.sender_id,
    text: row.text,
    createdAt: row.created_at,
  }));
}

async function addSwapMessage({ swapId, senderId, text }) {
  const result = await pool.query(
    `
    INSERT INTO swap_messages (swap_id, sender_id, text)
    VALUES ($1, $2, $3)
    RETURNING id, swap_id, sender_id, text, created_at
    `,
    [swapId, senderId, text]
  );
  const row = result.rows[0];
  return {
    id: row.id,
    swapId: row.swap_id,
    senderId: row.sender_id,
    text: row.text,
    createdAt: row.created_at,
  };
}

async function getChatSummaries(userId) {
  const result = await pool.query(
    `
    SELECT s.id,
           CASE WHEN s.from_user_id = $1 THEN s.to_user_id ELSE s.from_user_id END AS other_user_id,
           u.name AS other_user_name,
           p.avatar AS other_user_avatar,
           CASE
             WHEN s.from_user_id = $1 THEN s.want_skill
             ELSE s.offer_skill
           END AS teaching_you,
           CASE
             WHEN s.from_user_id = $1 THEN s.offer_skill
             ELSE s.want_skill
           END AS learning_from_you,
           s.status,
           MAX(m.created_at) AS last_message_at,
           s.updated_at,
           s.created_at
    FROM swaps s
    JOIN users u ON u.id = CASE WHEN s.from_user_id = $1 THEN s.to_user_id ELSE s.from_user_id END
    LEFT JOIN profiles p ON p.user_id = u.id
    LEFT JOIN swap_messages m ON m.swap_id = s.id
    WHERE (s.from_user_id = $1 OR s.to_user_id = $1)
      AND s.status IN ('accepted', 'completed')
    GROUP BY s.id, other_user_id, other_user_name, other_user_avatar,
             teaching_you, learning_from_you, s.status, s.updated_at, s.created_at
    ORDER BY MAX(m.created_at) DESC NULLS LAST, s.updated_at DESC NULLS LAST, s.created_at DESC
    `,
    [userId]
  );

  return result.rows.map((row) => ({
    id: row.id,
    otherUserId: row.other_user_id,
    name: row.other_user_name,
    avatar: row.other_user_avatar || "",
    teachingYou: row.teaching_you,
    learningFromYou: row.learning_from_you,
    status: row.status,
    lastMessageAt: row.last_message_at,
    updatedAt: row.updated_at,
    createdAt: row.created_at,
  }));
}

async function getActiveVideoSessionBySwapId(swapId) {
  const result = await pool.query(
    `
    SELECT id, swap_id, started_by, started_at, ended_at, duration_seconds, credits_awarded
    FROM video_sessions
    WHERE swap_id = $1 AND ended_at IS NULL
    ORDER BY started_at DESC
    LIMIT 1
    `,
    [swapId]
  );
  const row = result.rows[0];
  if (!row) {
    return null;
  }
  return normalizeVideoSession(row);
}

async function createVideoSession({ swapId, startedBy }) {
  const result = await pool.query(
    `
    INSERT INTO video_sessions (swap_id, started_by)
    VALUES ($1, $2)
    RETURNING id, swap_id, started_by, started_at, ended_at, duration_seconds, credits_awarded
    `,
    [swapId, startedBy]
  );
  const row = result.rows[0];
  return normalizeVideoSession(row);
}

async function endVideoSession(sessionId, endedBy = null) {
  const result = await pool.query(
    `
    UPDATE video_sessions
    SET ended_at = CURRENT_TIMESTAMP,
        ended_by = COALESCE($2, ended_by),
        duration_seconds = GREATEST(
          FLOOR(EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - started_at)))::INTEGER,
          0
        ),
        credits_awarded = GREATEST(
          FLOOR(EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - started_at)) / 300)::INTEGER,
          0
        )
    WHERE id = $1 AND ended_at IS NULL
    RETURNING id, swap_id, started_by, started_at, ended_at, ended_by, duration_seconds, credits_awarded
    `,
    [sessionId, endedBy]
  );
  const row = result.rows[0];
  if (!row) {
    return null;
  }
  return normalizeVideoSession(row);
}

async function getVideoSummaryForSwap(swapId) {
  const sessionsResult = await pool.query(
    `
    SELECT id, swap_id, started_by, started_at, ended_at, duration_seconds, credits_awarded
    FROM video_sessions
    WHERE swap_id = $1
    ORDER BY started_at DESC
    `,
    [swapId]
  );
  const totalsResult = await pool.query(
    `
    SELECT COALESCE(SUM(duration_seconds), 0) AS total_seconds,
           COALESCE(SUM(credits_awarded), 0) AS total_credits
    FROM video_sessions
    WHERE swap_id = $1
    `,
    [swapId]
  );

  const totals = totalsResult.rows[0] || { total_seconds: 0, total_credits: 0 };
  return {
    totalSeconds: Number(totals.total_seconds || 0),
    totalCredits: Number(totals.total_credits || 0),
    sessions: sessionsResult.rows.map((row) => ({
      ...normalizeVideoSession(row),
    })),
  };
}

async function getVideoCreditsForUser(userId) {
  const result = await pool.query(
    `
    SELECT COALESCE(SUM(vs.credits_awarded), 0) AS total_credits,
           COALESCE(SUM(vs.duration_seconds), 0) AS total_seconds
    FROM video_sessions vs
    JOIN swaps s ON s.id = vs.swap_id
    WHERE s.from_user_id = $1 OR s.to_user_id = $1
    `,
    [userId]
  );
  const row = result.rows[0] || { total_credits: 0, total_seconds: 0 };
  return {
    totalCredits: Number(row.total_credits || 0),
    totalSeconds: Number(row.total_seconds || 0),
  };
}

async function getLatestCallInviteBySwapId(swapId) {
  const result = await pool.query(
    `
    SELECT ci.id, ci.swap_id, ci.from_user_id, ci.to_user_id, ci.status, ci.created_at, ci.responded_at,
           fu.name AS from_user_name, tu.name AS to_user_name,
           s.offer_skill, s.want_skill
    FROM call_invites ci
    JOIN users fu ON fu.id = ci.from_user_id
    JOIN users tu ON tu.id = ci.to_user_id
    JOIN swaps s ON s.id = ci.swap_id
    WHERE ci.swap_id = $1
    ORDER BY ci.created_at DESC
    LIMIT 1
    `,
    [swapId]
  );
  return normalizeCallInvite(result.rows[0]);
}

async function createCallInvite({ swapId, fromUserId, toUserId }) {
  const result = await pool.query(
    `
    INSERT INTO call_invites (swap_id, from_user_id, to_user_id, status)
    VALUES ($1, $2, $3, 'waiting')
    RETURNING id, swap_id, from_user_id, to_user_id, status, created_at, responded_at
    `,
    [swapId, fromUserId, toUserId]
  );
  return normalizeCallInvite(result.rows[0]);
}

async function updateCallInviteStatus(inviteId, status) {
  const result = await pool.query(
    `
    UPDATE call_invites
    SET status = $2,
        responded_at = CURRENT_TIMESTAMP
    WHERE id = $1
    RETURNING id, swap_id, from_user_id, to_user_id, status, created_at, responded_at
    `,
    [inviteId, status]
  );
  return normalizeCallInvite(result.rows[0]);
}

async function listWaitingCallInvitesForUser(userId) {
  const result = await pool.query(
    `
    SELECT ci.id, ci.swap_id, ci.from_user_id, ci.to_user_id, ci.status, ci.created_at, ci.responded_at,
           fu.name AS from_user_name, tu.name AS to_user_name,
           s.offer_skill, s.want_skill
    FROM call_invites ci
    JOIN users fu ON fu.id = ci.from_user_id
    JOIN users tu ON tu.id = ci.to_user_id
    JOIN swaps s ON s.id = ci.swap_id
    WHERE ci.to_user_id = $1 AND ci.status = 'waiting'
    ORDER BY ci.created_at DESC
    `,
    [userId]
  );
  return result.rows.map(normalizeCallInvite);
}

async function createCallRating({ sessionId, swapId, raterUserId, rateeUserId, stars, comment }) {
  const result = await pool.query(
    `
    INSERT INTO call_ratings (session_id, swap_id, rater_user_id, ratee_user_id, stars, comment)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING id, session_id, swap_id, rater_user_id, ratee_user_id, stars, comment, created_at
    `,
    [sessionId, swapId, raterUserId, rateeUserId, stars, comment || ""]
  );
  return result.rows[0];
}

async function createConnectionRating({ swapId, raterUserId, rateeUserId, stars, comment }) {
  const result = await pool.query(
    `
    INSERT INTO connection_ratings (swap_id, rater_user_id, ratee_user_id, stars, comment)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id, swap_id, rater_user_id, ratee_user_id, stars, comment, created_at
    `,
    [swapId, raterUserId, rateeUserId, stars, comment || ""]
  );
  return result.rows[0];
}

async function getConnectionRatingBySwapAndUser(swapId, raterUserId) {
  const result = await pool.query(
    `
    SELECT id, swap_id, rater_user_id, ratee_user_id, stars, comment, created_at
    FROM connection_ratings
    WHERE swap_id = $1 AND rater_user_id = $2
    LIMIT 1
    `,
    [swapId, raterUserId]
  );
  return result.rows[0] || null;
}

async function getCallRatingBySessionAndUser(sessionId, raterUserId) {
  const result = await pool.query(
    `
    SELECT id, session_id, swap_id, rater_user_id, ratee_user_id, stars, comment, created_at
    FROM call_ratings
    WHERE session_id = $1 AND rater_user_id = $2
    LIMIT 1
    `,
    [sessionId, raterUserId]
  );
  return result.rows[0] || null;
}

async function getLatestSessionForSwap(swapId) {
  const result = await pool.query(
    `
    SELECT id, swap_id, started_by, started_at, ended_at, ended_by, duration_seconds, credits_awarded
    FROM video_sessions
    WHERE swap_id = $1
    ORDER BY started_at DESC
    LIMIT 1
    `,
    [swapId]
  );
  return normalizeVideoSession(result.rows[0]);
}

module.exports = {
  pool,
  getUserByEmail,
  getUserById,
  getProfileByUserId,
  upsertProfile,
  createUser,
  getNextUserId,
  createSession,
  deleteSession,
  getSessionUserId,
  listUsersWithProfiles,
  createSwap,
  getSwapsForUser,
  getSwapById,
  updateSwapStatus,
  getSwapMessages,
  addSwapMessage,
  getChatSummaries,
  markSwapCompletion,
  getActiveVideoSessionBySwapId,
  createVideoSession,
  endVideoSession,
  getVideoSummaryForSwap,
  getVideoCreditsForUser,
  getLatestCallInviteBySwapId,
  createCallInvite,
  updateCallInviteStatus,
  listWaitingCallInvitesForUser,
  createCallRating,
  createConnectionRating,
  getConnectionRatingBySwapAndUser,
  getCallRatingBySessionAndUser,
  getLatestSessionForSwap,
};

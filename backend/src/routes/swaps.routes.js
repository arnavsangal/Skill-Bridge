const express = require("express");
const {
  getUserById,
  createSwap,
  getSwapsForUser,
  getSwapById,
  updateSwapStatus,
  getSwapMessages,
  addSwapMessage,
  getChatSummaries,
  markSwapCompletion,
  getVideoSummaryForSwap,
  getVideoCreditsForUser,
  listWaitingCallInvitesForUser,
  createCallRating,
  createConnectionRating,
  getConnectionRatingBySwapAndUser,
  getCallRatingBySessionAndUser,
  getLatestSessionForSwap,
  getLatestCallInviteBySwapId,
  updateCallInviteStatus,
} = require("../db");

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const isUuid = (value) => UUID_RE.test(value || "");
const { authRequired } = require("../middleware/auth");

const router = express.Router();

router.use(authRequired);

router.get("/mine", async (req, res) => {
  const mine = await getSwapsForUser(req.user.id);
  res.json({ swaps: mine });
});

router.get("/chats", async (req, res) => {
  const chats = await getChatSummaries(req.user.id);
  res.json({ chats });
});

router.get("/credits/summary", async (req, res) => {
  const credits = await getVideoCreditsForUser(req.user.id);
  res.json(credits);
});

router.get("/notifications", async (req, res) => {
  const swaps = await getSwapsForUser(req.user.id);
  const waitingCalls = await listWaitingCallInvitesForUser(req.user.id);
  const pendingSwaps = swaps.filter(
    (swap) => swap.toUserId === req.user.id && swap.status === "pending"
  );
  const acceptedSwaps = swaps.filter(
    (swap) =>
      (swap.toUserId === req.user.id || swap.fromUserId === req.user.id) &&
      swap.status === "accepted"
  );

  res.json({
    pendingSwapCount: pendingSwaps.length,
    waitingCallCount: waitingCalls.length,
    activeSwapCount: acceptedSwaps.length,
    waitingCalls,
  });
});

router.get("/:swapId", async (req, res) => {
  const { swapId } = req.params;
  if (!isUuid(swapId)) {
    return res.status(400).json({ message: "Invalid swap id." });
  }
  const swap = await getSwapById(swapId);
  if (!swap) {
    return res.status(404).json({ message: "Swap request not found." });
  }
  if (swap.fromUserId !== req.user.id && swap.toUserId !== req.user.id) {
    return res.status(403).json({ message: "Not authorized for this swap." });
  }
  return res.json(swap);
});

router.post("/", async (req, res) => {
  const { toUserId, offerSkill, wantSkill, message = "" } = req.body;

  if (!toUserId || !offerSkill || !wantSkill) {
    return res.status(400).json({
      message: "toUserId, offerSkill, and wantSkill are required.",
    });
  }

  const target = await getUserById(toUserId);
  if (!target) {
    return res.status(404).json({ message: "Target user not found." });
  }

  if (toUserId === req.user.id) {
    return res.status(400).json({ message: "Cannot create swap with yourself." });
  }

  const nextSwap = await createSwap({
    fromUserId: req.user.id,
    toUserId,
    offerSkill,
    wantSkill,
    message,
  });
  const io = req.app.get("io");
  if (io) {
    io.emit("swaps:updated", { swapId: nextSwap.id, type: "created" });
  }
  return res.status(201).json(nextSwap);
});

router.patch("/:swapId", async (req, res) => {
  const { swapId } = req.params;
  const { status } = req.body;
  if (!isUuid(swapId)) {
    return res.status(400).json({ message: "Invalid swap id." });
  }

  if (!["accepted", "rejected"].includes(status)) {
    return res.status(400).json({ message: "Status must be accepted or rejected." });
  }

  const swap = await getSwapById(swapId);
  if (!swap) {
    return res.status(404).json({ message: "Swap request not found." });
  }

  if (swap.toUserId !== req.user.id) {
    return res.status(403).json({ message: "Only receiver can update this request." });
  }

  if (swap.status !== "pending") {
    return res.status(409).json({ message: "This request is already finalized." });
  }

  const updated = await updateSwapStatus(swapId, status);
  if (!updated) {
    return res.status(404).json({ message: "Swap request not found." });
  }
  const io = req.app.get("io");
  if (io) {
    io.emit("swaps:updated", { swapId: swap.id, type: "status" });
  }
  return res.json(updated);
});

router.patch("/:swapId/complete", async (req, res) => {
  const { swapId } = req.params;
  if (!isUuid(swapId)) {
    return res.status(400).json({ message: "Invalid swap id." });
  }

  const swap = await getSwapById(swapId);
  if (!swap) {
    return res.status(404).json({ message: "Swap request not found." });
  }

  if (swap.fromUserId !== req.user.id && swap.toUserId !== req.user.id) {
    return res.status(403).json({ message: "Not authorized for this swap." });
  }

  if (swap.status !== "accepted") {
    return res.status(409).json({ message: "Swap must be accepted before completion." });
  }

  const updated = await markSwapCompletion(swapId, req.user.id);
  if (!updated) {
    return res.status(404).json({ message: "Swap request not found." });
  }

  const io = req.app.get("io");
  if (io) {
    io.emit("swaps:updated", { swapId: updated.id, type: "completed" });
  }
  return res.json(updated);
});

router.get("/:swapId/video-summary", async (req, res) => {
  const { swapId } = req.params;
  if (!isUuid(swapId)) {
    return res.status(400).json({ message: "Invalid swap id." });
  }

  const swap = await getSwapById(swapId);
  if (!swap) {
    return res.status(404).json({ message: "Swap request not found." });
  }

  if (swap.fromUserId !== req.user.id && swap.toUserId !== req.user.id) {
    return res.status(403).json({ message: "Not authorized for this swap." });
  }

  const summary = await getVideoSummaryForSwap(swapId);
  const latestInvite = await getLatestCallInviteBySwapId(swapId);
  const latestSession = await getLatestSessionForSwap(swapId);
  const myCallRating = latestSession
    ? await getCallRatingBySessionAndUser(latestSession.id, req.user.id)
    : null;
  const myConnectionRating = await getConnectionRatingBySwapAndUser(swapId, req.user.id);
  return res.json({
    ...summary,
    latestInvite,
    latestSession,
    myCallRating,
    myConnectionRating,
  });
});

router.post("/:swapId/call-rating", async (req, res) => {
  const { swapId } = req.params;
  const { sessionId, stars, comment = "" } = req.body || {};
  if (!isUuid(swapId) || !isUuid(sessionId)) {
    return res.status(400).json({ message: "Invalid swap or session id." });
  }

  const swap = await getSwapById(swapId);
  if (!swap) {
    return res.status(404).json({ message: "Swap request not found." });
  }
  if (swap.fromUserId !== req.user.id && swap.toUserId !== req.user.id) {
    return res.status(403).json({ message: "Not authorized for this swap." });
  }

  const ratingValue = Number(stars);
  if (!Number.isInteger(ratingValue) || ratingValue < 1 || ratingValue > 5) {
    return res.status(400).json({ message: "Stars must be between 1 and 5." });
  }

  const rateeUserId = swap.fromUserId === req.user.id ? swap.toUserId : swap.fromUserId;
  const existingRating = await getCallRatingBySessionAndUser(sessionId, req.user.id);
  if (existingRating) {
    return res.status(409).json({ message: "You have already rated this call." });
  }
  const rating = await createCallRating({
    sessionId,
    swapId,
    raterUserId: req.user.id,
    rateeUserId,
    stars: ratingValue,
    comment,
  });
  return res.status(201).json({ rating });
});

router.post("/:swapId/connection-rating", async (req, res) => {
  const { swapId } = req.params;
  const { stars, comment = "" } = req.body || {};
  if (!isUuid(swapId)) {
    return res.status(400).json({ message: "Invalid swap id." });
  }

  const swap = await getSwapById(swapId);
  if (!swap) {
    return res.status(404).json({ message: "Swap request not found." });
  }
  if (swap.fromUserId !== req.user.id && swap.toUserId !== req.user.id) {
    return res.status(403).json({ message: "Not authorized for this swap." });
  }
  if (swap.status !== "completed") {
    return res.status(409).json({ message: "Connection rating is available after completion." });
  }

  const ratingValue = Number(stars);
  if (!Number.isInteger(ratingValue) || ratingValue < 1 || ratingValue > 5) {
    return res.status(400).json({ message: "Stars must be between 1 and 5." });
  }

  const rateeUserId = swap.fromUserId === req.user.id ? swap.toUserId : swap.fromUserId;
  const existingRating = await getConnectionRatingBySwapAndUser(swapId, req.user.id);
  if (existingRating) {
    return res.status(409).json({ message: "You have already rated this connection." });
  }
  const rating = await createConnectionRating({
    swapId,
    raterUserId: req.user.id,
    rateeUserId,
    stars: ratingValue,
    comment,
  });
  return res.status(201).json({ rating });
});

router.patch("/:swapId/call-invite/reject", async (req, res) => {
  const { swapId } = req.params;
  if (!isUuid(swapId)) {
    return res.status(400).json({ message: "Invalid swap id." });
  }
  const invite = await getLatestCallInviteBySwapId(swapId);
  if (!invite || invite.status !== "waiting") {
    return res.status(404).json({ message: "No waiting call invite found." });
  }
  if (invite.toUserId !== req.user.id) {
    return res.status(403).json({ message: "Only the invited user can reject this call." });
  }
  const updated = await updateCallInviteStatus(invite.id, "rejected");
  const io = req.app.get("io");
  if (io) {
    io.emit("notifications:updated", { userId: invite.fromUserId });
    io.emit("notifications:updated", { userId: invite.toUserId });
    io.to(`video:${swapId}`).emit("video:invite-status", {
      status: "rejected",
      swapId,
    });
  }
  return res.json({ invite: updated });
});

router.get("/:swapId/messages", async (req, res) => {
  const { swapId } = req.params;
  if (!isUuid(swapId)) {
    return res.status(400).json({ message: "Invalid swap id." });
  }
  const swap = await getSwapById(swapId);
  if (!swap) {
    return res.status(404).json({ message: "Swap request not found." });
  }

  if (swap.fromUserId !== req.user.id && swap.toUserId !== req.user.id) {
    return res.status(403).json({ message: "Not authorized for this swap." });
  }

  if (swap.status !== "accepted" && swap.status !== "completed") {
    return res.status(409).json({ message: "Chat is available only for accepted swaps." });
  }

  const messages = await getSwapMessages(swapId);
  return res.json({ messages });
});

router.post("/:swapId/messages", async (req, res) => {
  const { swapId } = req.params;
  const { text } = req.body || {};
  if (!isUuid(swapId)) {
    return res.status(400).json({ message: "Invalid swap id." });
  }
  const messageText = (text || "").toString().trim();

  if (!messageText) {
    return res.status(400).json({ message: "Message text is required." });
  }

  const swap = await getSwapById(swapId);
  if (!swap) {
    return res.status(404).json({ message: "Swap request not found." });
  }

  if (swap.fromUserId !== req.user.id && swap.toUserId !== req.user.id) {
    return res.status(403).json({ message: "Not authorized for this swap." });
  }

  if (swap.status !== "accepted") {
    return res.status(409).json({ message: "Chat is available only for accepted swaps." });
  }

  const nextMessage = await addSwapMessage({
    swapId,
    senderId: req.user.id,
    text: messageText,
  });
  return res.status(201).json(nextMessage);
});

module.exports = router;

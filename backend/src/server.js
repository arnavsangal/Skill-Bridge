const express = require("express");
require("dotenv").config();
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");

const authRoutes = require("./routes/auth.routes");
const skillsRoutes = require("./routes/skills.routes");
const usersRoutes = require("./routes/users.routes");
const swapsRoutes = require("./routes/swaps.routes");
const profileRoutes = require("./routes/profile.routes");
const {
  getSessionUserId,
  getUserById,
  getSwapById,
  addSwapMessage,
  getActiveVideoSessionBySwapId,
  createVideoSession,
  endVideoSession,
  getLatestCallInviteBySwapId,
  createCallInvite,
  updateCallInviteStatus,
} = require("./db");

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        callback(null, true);
        return;
      }

      const isLocalhost = /^https?:\/\/localhost:\d+$/.test(origin);
      if (origin === CLIENT_ORIGIN || isLocalhost) {
        callback(null, true);
        return;
      }

      callback(null, true);
    },
  })
);
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin(origin, callback) {
      if (!origin) {
        callback(null, true);
        return;
      }

      const isLocalhost = /^https?:\/\/localhost:\d+$/.test(origin);
      if (origin === CLIENT_ORIGIN || isLocalhost) {
        callback(null, true);
        return;
      }

      callback(null, true);
    },
  },
});

app.set("io", io);

const videoParticipants = new Map();

function getVideoRoomKey(swapId) {
  return `video:${swapId}`;
}

function getChatRoomKey(swapId) {
  return `swap:${swapId}`;
}

function getUserRoomKey(userId) {
  return `user:${userId}`;
}

function getParticipantSnapshot(swapId) {
  const participants = videoParticipants.get(swapId);
  if (!participants) {
    return [];
  }
  return Array.from(participants.values()).map((participant) => ({
    userId: participant.userId,
    name: participant.name,
  }));
}

async function maybeStartVideoSession(swapId, userId) {
  const participants = videoParticipants.get(swapId);
  if (!participants || participants.size < 2) {
    return null;
  }

  const activeSession = await getActiveVideoSessionBySwapId(swapId);
  if (activeSession) {
    return activeSession;
  }

  return createVideoSession({ swapId, startedBy: userId });
}

async function emitNotifications(ioInstance, userIds) {
  for (const userId of userIds) {
    ioInstance.emit("notifications:updated", { userId });
  }
}

async function maybeEndVideoSession(swapId) {
  const participants = videoParticipants.get(swapId);
  if (participants && participants.size >= 2) {
    return null;
  }

  const activeSession = await getActiveVideoSessionBySwapId(swapId);
  if (!activeSession) {
    return null;
  }

  return endVideoSession(activeSession.id);
}

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) {
      return next(new Error("Missing auth token."));
    }

    const userId = await getSessionUserId(token);
    if (!userId) {
      return next(new Error("Invalid session."));
    }

    const user = await getUserById(userId);
    if (!user) {
      return next(new Error("User not found."));
    }

    socket.user = user;
    return next();
  } catch (err) {
    return next(new Error("Socket auth failed."));
  }
});

io.on("connection", (socket) => {
  const isUuid = (value) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value || ""
    );

  socket.join(getUserRoomKey(socket.user.id));

  socket.on("join", async (swapId) => {
    if (!isUuid(swapId)) {
      socket.emit("error", { message: "Invalid swap id." });
      return;
    }
    const swap = await getSwapById(swapId);
    if (!swap) {
      socket.emit("error", { message: "Swap not found." });
      return;
    }

    if (swap.status !== "accepted") {
      socket.emit("error", { message: "Chat available only for accepted swaps." });
      return;
    }

    if (swap.fromUserId !== socket.user.id && swap.toUserId !== socket.user.id) {
      socket.emit("error", { message: "Not authorized for this swap." });
      return;
    }

    socket.join(getChatRoomKey(swapId));
  });

  socket.on("chat:send", async ({ swapId, text }) => {
    const messageText = (text || "").toString().trim();
    if (!swapId || !messageText) {
      return;
    }
    if (!isUuid(swapId)) {
      socket.emit("error", { message: "Invalid swap id." });
      return;
    }

    const swap = await getSwapById(swapId);
    if (!swap) {
      socket.emit("error", { message: "Swap not found." });
      return;
    }

    if (swap.status !== "accepted") {
      socket.emit("error", { message: "Chat available only for accepted swaps." });
      return;
    }

    if (swap.fromUserId !== socket.user.id && swap.toUserId !== socket.user.id) {
      socket.emit("error", { message: "Not authorized for this swap." });
      return;
    }

    const nextMessage = await addSwapMessage({
      swapId,
      senderId: socket.user.id,
      text: messageText,
    });

    io.to(getChatRoomKey(swapId)).emit("chat:message", nextMessage);
    const recipientUserId =
      swap.fromUserId === socket.user.id ? swap.toUserId : swap.fromUserId;
    io.to(getUserRoomKey(recipientUserId)).emit("notification:new", {
      id: nextMessage.id,
      kind: "message",
      swapId,
      fromUserId: socket.user.id,
      fromUserName: socket.user.name,
      text: messageText,
      createdAt: nextMessage.createdAt,
    });
  });

  socket.on("video:join", async ({ swapId }) => {
    if (!isUuid(swapId)) {
      socket.emit("error", { message: "Invalid swap id." });
      return;
    }

    const swap = await getSwapById(swapId);
    if (!swap) {
      socket.emit("error", { message: "Swap not found." });
      return;
    }

    if (swap.status !== "accepted") {
      socket.emit("error", { message: "Video call available only for accepted swaps." });
      return;
    }

    if (swap.fromUserId !== socket.user.id && swap.toUserId !== socket.user.id) {
      socket.emit("error", { message: "Not authorized for this swap." });
      return;
    }

    socket.join(getVideoRoomKey(swapId));
    socket.data.activeVideoSwapId = swapId;

    const participants = videoParticipants.get(swapId) || new Map();
    participants.set(socket.id, {
      socketId: socket.id,
      userId: socket.user.id,
      name: socket.user.name,
    });
    videoParticipants.set(swapId, participants);

    const latestInvite = await getLatestCallInviteBySwapId(swapId);
    if (!latestInvite || latestInvite.status === "ended" || latestInvite.status === "rejected") {
      const targetUserId = swap.fromUserId === socket.user.id ? swap.toUserId : swap.fromUserId;
      const invite = await createCallInvite({
        swapId,
        fromUserId: socket.user.id,
        toUserId: targetUserId,
      });
      io.to(getUserRoomKey(targetUserId)).emit("notification:new", {
        id: invite.id,
        kind: "call",
        swapId,
        fromUserId: socket.user.id,
        fromUserName: socket.user.name,
        offerSkill: swap.offerSkill,
        createdAt: invite.createdAt,
      });
      emitNotifications(io, [targetUserId, socket.user.id]);
    } else if (latestInvite.status === "waiting" && latestInvite.toUserId === socket.user.id) {
      await updateCallInviteStatus(latestInvite.id, "accepted");
      emitNotifications(io, [latestInvite.fromUserId, latestInvite.toUserId]);
    }

    const snapshot = getParticipantSnapshot(swapId);
    io.to(getVideoRoomKey(swapId)).emit("video:state", {
      swapId,
      participants: snapshot,
    });

    const session = await maybeStartVideoSession(swapId, socket.user.id);
    if (session) {
      io.to(getVideoRoomKey(swapId)).emit("video:session-status", {
        active: true,
        sessionId: session.id,
        startedAt: session.startedAt,
      });
    }
  });

  socket.on("video:leave", async ({ swapId }) => {
    const currentSwapId = swapId || socket.data.activeVideoSwapId;
    if (!currentSwapId) {
      return;
    }

    socket.leave(getVideoRoomKey(currentSwapId));
    const participants = videoParticipants.get(currentSwapId);
    if (participants) {
      participants.delete(socket.id);
      if (participants.size === 0) {
        videoParticipants.delete(currentSwapId);
      }
    }

    const snapshot = getParticipantSnapshot(currentSwapId);
    io.to(getVideoRoomKey(currentSwapId)).emit("video:state", {
      swapId: currentSwapId,
      participants: snapshot,
    });

    const endedSession = await maybeEndVideoSession(currentSwapId);
    const latestInvite = await getLatestCallInviteBySwapId(currentSwapId);
    if (latestInvite && ["waiting", "accepted"].includes(latestInvite.status)) {
      await updateCallInviteStatus(
        latestInvite.id,
        endedSession ? "ended" : latestInvite.status === "waiting" ? "ended" : latestInvite.status
      );
      emitNotifications(io, [latestInvite.fromUserId, latestInvite.toUserId]);
    }
    if (endedSession) {
      io.to(getVideoRoomKey(currentSwapId)).emit("video:session-status", {
        active: false,
        sessionId: endedSession.id,
        startedAt: endedSession.startedAt,
        endedAt: endedSession.endedAt,
        durationSeconds: endedSession.durationSeconds,
        creditsAwarded: endedSession.creditsAwarded,
      });
    }

    socket.data.activeVideoSwapId = null;
  });

  socket.on("video:reject", async ({ swapId }) => {
    if (!isUuid(swapId)) {
      socket.emit("error", { message: "Invalid swap id." });
      return;
    }
    const latestInvite = await getLatestCallInviteBySwapId(swapId);
    if (!latestInvite || latestInvite.status !== "waiting") {
      return;
    }
    if (latestInvite.toUserId !== socket.user.id) {
      socket.emit("error", { message: "Only the invited user can reject this call." });
      return;
    }

    await updateCallInviteStatus(latestInvite.id, "rejected");
    io.to(getVideoRoomKey(swapId)).emit("video:invite-status", {
      status: "rejected",
      swapId,
    });
    emitNotifications(io, [latestInvite.fromUserId, latestInvite.toUserId]);
  });

  socket.on("video:end", async ({ swapId }) => {
    if (!isUuid(swapId)) {
      socket.emit("error", { message: "Invalid swap id." });
      return;
    }
    const session = await getActiveVideoSessionBySwapId(swapId);
    if (!session) {
      return;
    }
    const endedSession = await endVideoSession(session.id, socket.user.id);
    const latestInvite = await getLatestCallInviteBySwapId(swapId);
    if (latestInvite && ["waiting", "accepted"].includes(latestInvite.status)) {
      await updateCallInviteStatus(latestInvite.id, "ended");
      emitNotifications(io, [latestInvite.fromUserId, latestInvite.toUserId]);
    }
    io.to(getVideoRoomKey(swapId)).emit("video:session-status", {
      active: false,
      sessionId: endedSession.id,
      startedAt: endedSession.startedAt,
      endedAt: endedSession.endedAt,
      durationSeconds: endedSession.durationSeconds,
      creditsAwarded: endedSession.creditsAwarded,
      endedBy: endedSession.endedBy,
    });
  });

  socket.on("video:offer", ({ swapId, offer }) => {
    if (!swapId || !offer) {
      return;
    }
    socket.to(getVideoRoomKey(swapId)).emit("video:offer", {
      fromUserId: socket.user.id,
      offer,
    });
  });

  socket.on("video:answer", ({ swapId, answer }) => {
    if (!swapId || !answer) {
      return;
    }
    socket.to(getVideoRoomKey(swapId)).emit("video:answer", {
      fromUserId: socket.user.id,
      answer,
    });
  });

  socket.on("video:ice-candidate", ({ swapId, candidate }) => {
    if (!swapId || !candidate) {
      return;
    }
    socket.to(getVideoRoomKey(swapId)).emit("video:ice-candidate", {
      fromUserId: socket.user.id,
      candidate,
    });
  });

  socket.on("disconnect", async () => {
    const currentSwapId = socket.data.activeVideoSwapId;
    if (!currentSwapId) {
      return;
    }

    const participants = videoParticipants.get(currentSwapId);
    if (participants) {
      participants.delete(socket.id);
      if (participants.size === 0) {
        videoParticipants.delete(currentSwapId);
      }
    }

    const snapshot = getParticipantSnapshot(currentSwapId);
    io.to(getVideoRoomKey(currentSwapId)).emit("video:state", {
      swapId: currentSwapId,
      participants: snapshot,
    });

    const endedSession = await maybeEndVideoSession(currentSwapId);
    const latestInvite = await getLatestCallInviteBySwapId(currentSwapId);
    if (latestInvite && ["waiting", "accepted"].includes(latestInvite.status)) {
      await updateCallInviteStatus(latestInvite.id, "ended");
      emitNotifications(io, [latestInvite.fromUserId, latestInvite.toUserId]);
    }
    if (endedSession) {
      io.to(getVideoRoomKey(currentSwapId)).emit("video:session-status", {
        active: false,
        sessionId: endedSession.id,
        startedAt: endedSession.startedAt,
        endedAt: endedSession.endedAt,
        durationSeconds: endedSession.durationSeconds,
        creditsAwarded: endedSession.creditsAwarded,
      });
    }
  });
});

app.get("/", (_req, res) => {
  res.send("the backend is working");
});

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    project: "SkillBridge Backend",
    mode: "partial-demo",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/skills", skillsRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/swaps", swapsRoutes);

app.use((_req, res) => {
  res.status(404).json({ message: "Route not found" });
});

server.listen(PORT, () => {
  console.log(`SkillBridge Backend running on http://localhost:${PORT}`);
});

import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { io } from "socket.io-client";
import useReveal from "../hooks/useReveal";
import { API_BASE_URL, useAuth } from "../context/AuthContext";

function ChatPage() {
  useReveal();
  const { swapId } = useParams();
  const { user, authorizedRequest } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [swap, setSwap] = useState(null);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [socketReady, setSocketReady] = useState(false);
  const socketRef = useRef(null);
  const endRef = useRef(null);
  const [userMap, setUserMap] = useState({});

  const socketBaseUrl = useMemo(() => {
    return API_BASE_URL.replace(/\/api\/?$/, "");
  }, []);

  useEffect(() => {
    let active = true;

    const load = async () => {
      if (!swapId) {
        setError("Invalid swap.");
        setLoading(false);
        return;
      }

      const [swapResult, messagesResult] = await Promise.all([
        authorizedRequest(`/swaps/${swapId}`, { method: "GET" }),
        authorizedRequest(`/swaps/${swapId}/messages`, { method: "GET" }),
      ]);

      if (!active) {
        return;
      }

      if (!swapResult.ok) {
        setError(swapResult.error || "Unable to load swap.");
        setSwap(null);
      } else {
        setSwap(swapResult.data || null);
      }

      if (!messagesResult.ok) {
        setError(messagesResult.error || "Unable to load chat messages.");
        setMessages([]);
      } else {
        setMessages(messagesResult.data?.messages || []);
      }
      setLoading(false);
    };

    load();
    return () => {
      active = false;
    };
  }, [authorizedRequest, swapId]);

  useEffect(() => {
    if (endRef.current) {
      endRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages.length]);

  useEffect(() => {
    let active = true;

    const loadUsers = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/users`);
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Failed to load users");
        }
        if (active) {
          const map = (data.users || []).reduce((acc, item) => {
            acc[item.id] = { name: item.name, avatar: item.avatar || "🙂" };
            return acc;
          }, {});
          setUserMap(map);
        }
      } catch (_err) {
        if (active) {
          setUserMap({});
        }
      }
    };

    loadUsers();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!swapId) {
      return () => {};
    }

    const token = localStorage.getItem("skillswap_auth_token");
    const socket = io(socketBaseUrl, {
      auth: { token },
      transports: ["polling"],
      upgrade: false,
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("join", swapId);
      setSocketReady(true);
    });

    socket.on("chat:message", (message) => {
      setMessages((prev) => {
        if (prev.some((item) => item.id === message.id)) {
          return prev;
        }
        return [...prev, message];
      });
    });

    socket.on("error", (payload) => {
      if (payload?.message) {
        setError(payload.message);
      }
    });

    socket.on("connect_error", (err) => {
      if (err?.message) {
        setError("Unable to connect to chat. Retrying...");
      }
    });

    return () => {
      setSocketReady(false);
      socket.disconnect();
    };
  }, [socketBaseUrl, swapId]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || !swapId || swap?.status === "completed") {
      return;
    }
    setError("");

    if (socketRef.current && socketReady) {
      socketRef.current.emit("chat:send", { swapId, text });
      setInput("");
      return;
    }

    const result = await authorizedRequest(`/swaps/${swapId}/messages`, {
      method: "POST",
      body: JSON.stringify({ text }),
    });

    if (!result.ok) {
      setError(result.error || "Unable to send message.");
      return;
    }

    setMessages((prev) => [...prev, result.data]);
    setInput("");
  };

  const requestCompletion = async () => {
    if (!swapId) {
      return;
    }
    setShowCompleteModal(false);
    const result = await authorizedRequest(`/swaps/${swapId}/complete`, {
      method: "PATCH",
    });

    if (!result.ok) {
      setError(result.error || "Unable to mark swap complete.");
      return;
    }

    setSwap(result.data || null);
  };

  const completionStatus = useMemo(() => {
    if (!swap) {
      return "";
    }
    if (swap.status === "completed") {
      return "Completed by both users.";
    }
    if (swap.status !== "accepted") {
      return "";
    }
    const isFrom = swap.fromUserId === user?.id;
    const didComplete = isFrom ? swap.completedByFrom : swap.completedByTo;
    const otherComplete = isFrom ? swap.completedByTo : swap.completedByFrom;
    if (didComplete && otherComplete) {
      return "Completed by both users.";
    }
    if (didComplete) {
      return "You marked this swap complete. Waiting for the other user.";
    }
    if (otherComplete) {
      return "The other user is ready to complete. Confirm to finish.";
    }
    return "When the swap is done, both users must confirm completion.";
  }, [swap, user]);

  const isReadOnly = swap?.status === "completed";

  return (
    <section className="chat-page reveal">
      <div className="chat-panel">
        <div className="chat-panel-header">
          <div>
            <p className="eyebrow">Chat</p>
            <h1>Swap conversation</h1>
          </div>
          <Link className="btn btn-ghost" to="/matches">
            Back to requests
          </Link>
        </div>

        {loading ? <p className="page-status">Loading chat...</p> : null}
        {error ? <p className="error-text">{error}</p> : null}
        {completionStatus ? <p className="swap-note">{completionStatus}</p> : null}
        <div className="chat-top-actions">
          {swap?.status === "accepted" ? (
            <Link className="btn btn-primary" to={`/call/${swapId}`}>
              Join video call
            </Link>
          ) : null}
          {swap?.status === "accepted" ? (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setShowCompleteModal(true)}
              disabled={
                (swap.fromUserId === user?.id && swap.completedByFrom) ||
                (swap.toUserId === user?.id && swap.completedByTo)
              }
            >
              {swap.fromUserId === user?.id && swap.completedByFrom
                ? "Marked complete"
                : swap.toUserId === user?.id && swap.completedByTo
                ? "Marked complete"
                : "Mark swap complete"}
            </button>
          ) : null}
        </div>

        <div className="chat-messages">
          {messages.length === 0 && !loading ? (
            <p className="page-status">No messages yet.</p>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={
                  message.senderId === user?.id
                    ? "chat-message outgoing"
                    : "chat-message incoming"
                }
              >
                <div className="chat-message-header">
                  <span className="avatar">
                    {userMap[message.senderId]?.avatar || "🙂"}
                  </span>
                  <strong>{userMap[message.senderId]?.name || "SkillBridge user"}</strong>
                </div>
                <p>{message.text}</p>
                <span>{new Date(message.createdAt).toLocaleString()}</span>
                </div>
              ))
            )}
          <div ref={endRef} />
        </div>

        {isReadOnly ? (
          <p className="swap-note">This swap is completed. Chat is read-only.</p>
        ) : null}
        <div className="chat-input">
          <input
            type="text"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Type a message"
            disabled={isReadOnly}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                sendMessage();
              }
            }}
          />
          <button type="button" onClick={sendMessage} disabled={isReadOnly}>
            Send
          </button>
        </div>
      </div>
      {showCompleteModal ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <h3>Confirm completion</h3>
            <p>
              Once you confirm, the other user must also confirm to finish this swap.
              You will both receive credits only after both confirmations.
            </p>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setShowCompleteModal(false)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={requestCompletion}>
                Confirm completion
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

export default ChatPage;

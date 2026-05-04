import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import useReveal from "../hooks/useReveal";
import { API_BASE_URL, useAuth } from "../context/AuthContext";

function MatchesPage() {
  useReveal();
  const navigate = useNavigate();
  const { user, authorizedRequest } = useAuth();
  const [swaps, setSwaps] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [ratingTarget, setRatingTarget] = useState(null);
  const [connectionStars, setConnectionStars] = useState(5);
  const [connectionComment, setConnectionComment] = useState("");
  const [ratedConnectionIds, setRatedConnectionIds] = useState([]);

  const load = useCallback(async (isInitial = false) => {
    if (isInitial) {
      setLoading(true);
    }
    setError("");

    const [swapResult, usersResult] = await Promise.all([
      authorizedRequest("/swaps/mine", { method: "GET" }),
      fetch(`${API_BASE_URL}/users`).then((res) => res.json().catch(() => ({}))),
    ]);

    if (!swapResult.ok) {
      setError(swapResult.error || "Unable to load swap requests.");
      setSwaps([]);
    } else {
      setSwaps(swapResult.data?.swaps || []);
    }

    if (usersResult?.users) {
      setUsers(usersResult.users);
    }

    if (isInitial) {
      setLoading(false);
    }
  }, [authorizedRequest]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      if (!active) {
        return;
      }
      await load(true);
    };
    run();
    return () => {
      active = false;
    };
  }, [load]);

  useEffect(() => {
    const token = localStorage.getItem("skillswap_auth_token");
    if (!token) {
      return () => {};
    }

    const socketBaseUrl = API_BASE_URL.replace(/\/api\/?$/, "");
    const socket = io(socketBaseUrl, {
      auth: { token },
      transports: ["polling"],
      upgrade: false,
    });

    socket.on("swaps:updated", () => {
      load(false);
    });

    return () => {
      socket.disconnect();
    };
  }, [load]);

  const userMap = useMemo(() => {
    return users.reduce((acc, item) => {
      acc[item.id] = { name: item.name, avatar: item.avatar || "🙂" };
      return acc;
    }, {});
  }, [users]);

  const incoming = swaps.filter(
    (swap) => swap.toUserId === user?.id && swap.status === "pending"
  );
  const outgoing = swaps.filter(
    (swap) => swap.fromUserId === user?.id && swap.status === "pending"
  );
  const activeSwaps = swaps.filter(
    (swap) =>
      swap.status === "accepted" &&
      (swap.fromUserId === user?.id || swap.toUserId === user?.id)
  );
  const completedSwaps = swaps.filter(
    (swap) =>
      swap.status === "completed" &&
      (swap.fromUserId === user?.id || swap.toUserId === user?.id)
  );
  const rejected = swaps.filter(
    (swap) =>
      swap.status === "rejected" &&
      (swap.fromUserId === user?.id || swap.toUserId === user?.id)
  );

  const [activeTab, setActiveTab] = useState("incoming");

  const updateSwapStatus = async (swapId, status) => {
    const result = await authorizedRequest(`/swaps/${swapId}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });

    if (!result.ok) {
      setError(result.error || "Unable to update swap.");
      return;
    }

    setSwaps((prev) =>
      prev.map((swap) => (swap.id === swapId ? result.data : swap))
    );
  };

  const requestCompletion = async (swapId) => {
    const result = await authorizedRequest(`/swaps/${swapId}/complete`, {
      method: "PATCH",
    });

    if (!result.ok) {
      setError(result.error || "Unable to mark swap complete.");
      return;
    }

    setSwaps((prev) =>
      prev.map((swap) => (swap.id === swapId ? result.data : swap))
    );
  };

  const submitConnectionRating = async () => {
    if (!ratingTarget) {
      return;
    }
    const result = await authorizedRequest(`/swaps/${ratingTarget.id}/connection-rating`, {
      method: "POST",
      body: JSON.stringify({
        stars: connectionStars,
        comment: connectionComment,
      }),
    });
    if (!result.ok) {
      setError(result.error || "Unable to submit connection rating.");
      return;
    }
    setRatedConnectionIds((prev) => [...prev, ratingTarget.id]);
    setRatingTarget(null);
    setConnectionStars(5);
    setConnectionComment("");
  };

  return (
    <>
      <section className="page-title reveal">
        <p className="eyebrow">Swaps</p>
        <h1>Manage your swap requests</h1>
        <p>Review incoming requests and track the swaps you initiated.</p>
      </section>

      {loading ? <p className="page-status">Loading swap requests...</p> : null}
      {error ? <p className="error-text">{error}</p> : null}

      <section className="active-swaps reveal">
        <div className="active-swaps-header">
          <h2>Active requests</h2>
          <span className="tab-badge">{activeSwaps.length}</span>
        </div>
        {activeSwaps.length === 0 ? (
          <p className="page-status">No active requests yet.</p>
        ) : (
          <div className="swap-request-grid">
            {activeSwaps.map((swap) => (
              <article key={swap.id} className="swap-card swap-request-card">
                <div className="card-header">
                  <span className="avatar">
                    {swap.fromUserId === user?.id
                      ? userMap[swap.toUserId]?.avatar || "🙂"
                      : userMap[swap.fromUserId]?.avatar || "🙂"}
                  </span>
                  <h3>
                    {swap.fromUserId === user?.id
                      ? userMap[swap.toUserId]?.name || "SkillBridge user"
                      : userMap[swap.fromUserId]?.name || "SkillBridge user"}
                  </h3>
                </div>
                <p>
                  Offer: <strong>{swap.offerSkill}</strong>
                </p>
                <p>
                  Want: <strong>{swap.wantSkill}</strong>
                </p>
                <p className="swap-note">
                  {swap.completedByFrom && swap.completedByTo
                    ? "Completed by both."
                    : swap.fromUserId === user?.id
                    ? swap.completedByFrom
                      ? "You marked this swap complete. Waiting on the other user."
                      : "Waiting for completion confirmation."
                    : swap.completedByTo
                    ? "You marked this swap complete. Waiting on the other user."
                    : "Waiting for completion confirmation."}
                </p>
                {swap.message ? <p className="swap-note">{swap.message}</p> : null}
                <div className="swap-request-actions">
                  <button type="button" onClick={() => navigate(`/chat/${swap.id}`)}>
                    Open Chat
                  </button>
                  <button type="button" onClick={() => navigate(`/call/${swap.id}`)}>
                    Join Call
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => requestCompletion(swap.id)}
                    disabled={
                      (swap.fromUserId === user?.id && swap.completedByFrom) ||
                      (swap.toUserId === user?.id && swap.completedByTo)
                    }
                  >
                    {(swap.fromUserId === user?.id && swap.completedByFrom) ||
                    (swap.toUserId === user?.id && swap.completedByTo)
                      ? "Marked complete"
                      : "Mark complete"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <div className="swap-tabs reveal">
        <button
          type="button"
          className={activeTab === "incoming" ? "active" : ""}
          onClick={() => setActiveTab("incoming")}
        >
          Incoming
          <span className="tab-badge">{incoming.length}</span>
        </button>
        <button
          type="button"
          className={activeTab === "sent" ? "active" : ""}
          onClick={() => setActiveTab("sent")}
        >
          Sent
          <span className="tab-badge">{outgoing.length}</span>
        </button>
        <button
          type="button"
          className={activeTab === "completed" ? "active" : ""}
          onClick={() => setActiveTab("completed")}
        >
          Completed
          <span className="tab-badge">{completedSwaps.length}</span>
        </button>
        <button
          type="button"
          className={activeTab === "history" ? "active" : ""}
          onClick={() => setActiveTab("history")}
        >
          History
          <span className="tab-badge">{rejected.length}</span>
        </button>
      </div>

      <section className="swap-tab-panel reveal">
        {activeTab === "incoming" ? (
          incoming.length === 0 ? (
            <p className="page-status">No incoming requests yet.</p>
          ) : (
            <div className="swap-request-grid">
              {incoming.map((swap) => (
                <article key={swap.id} className="swap-card swap-request-card">
                <div className="card-header">
                  <span className="avatar">
                    {userMap[swap.fromUserId]?.avatar || "🙂"}
                  </span>
                  <h3>{userMap[swap.fromUserId]?.name || "SkillBridge user"}</h3>
                </div>
                  <p>
                    Wants to learn: <strong>{swap.wantSkill}</strong>
                  </p>
                  <p>
                    Offers: <strong>{swap.offerSkill}</strong>
                  </p>
                  {swap.message ? <p className="swap-note">{swap.message}</p> : null}
                  <div className="swap-request-actions">
                    <button type="button" onClick={() => updateSwapStatus(swap.id, "accepted")}>
                      Accept
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => updateSwapStatus(swap.id, "rejected")}
                    >
                      Reject
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )
        ) : activeTab === "sent" ? (
          outgoing.length === 0 ? (
            <p className="page-status">No outgoing requests yet.</p>
          ) : (
            <div className="swap-request-grid">
              {outgoing.map((swap) => (
                <article key={swap.id} className="swap-card swap-request-card">
                <div className="card-header">
                  <span className="avatar">
                    {userMap[swap.toUserId]?.avatar || "🙂"}
                  </span>
                  <h3>{userMap[swap.toUserId]?.name || "SkillBridge user"}</h3>
                </div>
                  <p>
                    You offered: <strong>{swap.offerSkill}</strong>
                  </p>
                  <p>
                    You want: <strong>{swap.wantSkill}</strong>
                  </p>
                  {swap.message ? <p className="swap-note">{swap.message}</p> : null}
                </article>
              ))}
            </div>
          )
        ) : activeTab === "completed" ? (
          completedSwaps.length === 0 ? (
            <p className="page-status">No completed swaps yet.</p>
          ) : (
            <div className="swap-request-grid">
              {completedSwaps.map((swap) => (
                <article key={swap.id} className="swap-card swap-request-card">
                  <div className="card-header">
                    <span className="avatar">
                      {swap.fromUserId === user?.id
                        ? userMap[swap.toUserId]?.avatar || "ðŸ™‚"
                        : userMap[swap.fromUserId]?.avatar || "ðŸ™‚"}
                    </span>
                    <h3>
                      {swap.fromUserId === user?.id
                        ? userMap[swap.toUserId]?.name || "SkillBridge user"
                        : userMap[swap.fromUserId]?.name || "SkillBridge user"}
                    </h3>
                  </div>
                  <p>
                    Offer: <strong>{swap.offerSkill}</strong>
                  </p>
                  <p>
                    Want: <strong>{swap.wantSkill}</strong>
                  </p>
                  <p className="swap-note">Completed by both users.</p>
                  <div className="swap-request-actions">
                    <button type="button" onClick={() => navigate(`/chat/${swap.id}`)}>
                      Open Chat
                    </button>
                    {!ratedConnectionIds.includes(swap.id) ? (
                      <button type="button" className="btn btn-ghost" onClick={() => setRatingTarget(swap)}>
                        Rate Connection
                      </button>
                    ) : (
                      <span className="swap-note">Connection rated</span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )
        ) : rejected.length === 0 ? (
          <p className="page-status">No rejected requests yet.</p>
        ) : (
          <div className="swap-request-grid">
            {rejected.map((swap) => (
              <article key={swap.id} className="swap-card swap-request-card">
                <div className="card-header">
                  <span className="avatar">
                    {userMap[swap.toUserId]?.avatar ||
                      userMap[swap.fromUserId]?.avatar ||
                      "🙂"}
                  </span>
                  <h3>
                    {userMap[swap.toUserId]?.name ||
                      userMap[swap.fromUserId]?.name ||
                      "SkillBridge user"}
                  </h3>
                </div>
                <p>
                  Offer: <strong>{swap.offerSkill}</strong>
                </p>
                <p>
                  Want: <strong>{swap.wantSkill}</strong>
                </p>
                <p className="swap-note">
                  {swap.status === "completed" ? "Completed swap." : "Rejected request."}
                </p>
                {swap.message ? <p className="swap-note">{swap.message}</p> : null}
              </article>
            ))}
          </div>
        )}
      </section>

      {ratingTarget ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <h3>Rate the connection</h3>
            <p>Share how the full swap experience was with this user.</p>
            <select
              value={connectionStars}
              onChange={(event) => setConnectionStars(Number(event.target.value))}
            >
              {[5, 4, 3, 2, 1].map((value) => (
                <option key={value} value={value}>
                  {value} Star
                </option>
              ))}
            </select>
            <textarea
              rows="3"
              value={connectionComment}
              onChange={(event) => setConnectionComment(event.target.value)}
              placeholder="Optional feedback"
            />
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setRatingTarget(null)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={submitConnectionRating}>
                Submit rating
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

export default MatchesPage;

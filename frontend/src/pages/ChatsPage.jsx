import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import useReveal from "../hooks/useReveal";
import { useAuth } from "../context/AuthContext";

function formatActivity(chat) {
  const value = chat.lastMessageAt || chat.updatedAt || chat.createdAt;
  if (!value) {
    return "No recent activity";
  }
  return new Date(value).toLocaleString();
}

function ChatsPage() {
  useReveal();
  const { authorizedRequest } = useAuth();
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("active");

  useEffect(() => {
    let active = true;

    const loadChats = async () => {
      setLoading(true);
      setError("");
      const result = await authorizedRequest("/swaps/chats", { method: "GET" });

      if (!active) {
        return;
      }

      if (!result.ok) {
        setError(result.error || "Unable to load chats.");
        setChats([]);
      } else {
        setChats(result.data?.chats || []);
      }

      setLoading(false);
    };

    loadChats();
    return () => {
      active = false;
    };
  }, [authorizedRequest]);

  const activeChats = chats.filter((chat) => chat.status === "accepted");
  const completedChats = chats.filter((chat) => chat.status === "completed");
  const visibleChats = activeTab === "completed" ? completedChats : activeChats;

  return (
    <>
      <section className="page-title reveal">
        <p className="eyebrow">Chats</p>
        <h1>All your conversations</h1>
        <p>
          Open any chat you have started so far and see the topic the other person
          is teaching you.
        </p>
      </section>

      {loading ? <p className="page-status">Loading conversations...</p> : null}
      {error ? <p className="error-text">{error}</p> : null}

      <div className="swap-tabs reveal">
        <button
          type="button"
          className={activeTab === "active" ? "active" : ""}
          onClick={() => setActiveTab("active")}
        >
          Active
          <span className="tab-badge">{activeChats.length}</span>
        </button>
        <button
          type="button"
          className={activeTab === "completed" ? "active" : ""}
          onClick={() => setActiveTab("completed")}
        >
          Completed
          <span className="tab-badge">{completedChats.length}</span>
        </button>
      </div>

      <section className="chat-list-grid reveal">
        {loading ? null : visibleChats.length === 0 ? (
          <article className="chat-list-card">
            <h3>{activeTab === "completed" ? "No completed chats yet" : "No active chats yet"}</h3>
            <p>
              {activeTab === "completed"
                ? "Completed conversations will show up here."
                : "Accept a swap and start a conversation to see it here."}
            </p>
          </article>
        ) : (
          visibleChats.map((chat) => (
            <article key={chat.id} className="chat-list-card">
              <div className="chat-list-header">
                <div className="profile-title-row">
                  <span className="avatar avatar-lg">{chat.avatar || "🙂"}</span>
                  <div>
                    <h3>{chat.name}</h3>
                    <p className="chat-topic-label">
                      Teaching you: <strong>{chat.teachingYou}</strong>
                    </p>
                  </div>
                </div>
                <span
                  className={`chat-status-badge ${
                    chat.status === "completed" ? "completed" : "active"
                  }`}
                >
                  {chat.status}
                </span>
              </div>

              <div className="chat-topic-grid">
                <p>
                  They teach you: <strong>{chat.teachingYou}</strong>
                </p>
                <p>
                  You teach them: <strong>{chat.learningFromYou}</strong>
                </p>
              </div>

              <p className="chat-activity">
                Last activity: <strong>{formatActivity(chat)}</strong>
              </p>

              <div className="swap-request-actions">
                <Link className="btn btn-primary" to={`/chat/${chat.id}`}>
                  Open chat
                </Link>
                {chat.status === "accepted" ? (
                  <Link className="btn btn-ghost" to={`/call/${chat.id}`}>
                    Join call
                  </Link>
                ) : null}
              </div>
            </article>
          ))
        )}
      </section>
    </>
  );
}

export default ChatsPage;

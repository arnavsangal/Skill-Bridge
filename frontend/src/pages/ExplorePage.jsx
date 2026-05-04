import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { API_BASE_URL, useAuth } from "../context/AuthContext";
import useReveal from "../hooks/useReveal";

function ExplorePage() {
  useReveal();
  const { profile, user, authorizedRequest } = useAuth();

  const [allUsers, setAllUsers] = useState([]);
  const [requestingId, setRequestingId] = useState("");
  const [requestOffer, setRequestOffer] = useState("");
  const [requestWant, setRequestWant] = useState("");
  const [requestMessage, setRequestMessage] = useState("");
  const [requestError, setRequestError] = useState("");
  const [requestStatus, setRequestStatus] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(0);

  useEffect(() => {
    let active = true;

    const loadAllUsers = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(`${API_BASE_URL}/users`);
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Failed to load users");
        }
        if (active) {
          setAllUsers(data.users || []);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Could not load users");
          setAllUsers([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadAllUsers();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setPage(0);
  }, [allUsers.length]);

  const visibleUsers = useMemo(() => {
    const base = user?.id ? allUsers.filter((item) => item.id !== user.id) : allUsers;
    return base;
  }, [allUsers, user]);

  const PAGE_SIZE = 3;
  const pageCount = Math.max(1, Math.ceil(visibleUsers.length / PAGE_SIZE));
  const pagedUsers = visibleUsers.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const recommendations = useMemo(() => {
    if (!profile?.learnSkills?.length) {
      return [];
    }

    const source = allUsers;

    const scored = source
      .filter((item) => item.id !== user?.id)
      .map((item) => {
        const teach = (item.canTeach || []).map((skillName) => skillName.toLowerCase());
        const matched = profile.learnSkills.filter((skillName) =>
          teach.some((t) => t.includes(skillName.toLowerCase()))
        );
        return {
          ...item,
          matchCount: matched.length,
          matchedSkills: matched,
        };
      })
      .filter((item) => item.matchCount > 0)
      .sort((a, b) => b.matchCount - a.matchCount || a.name.localeCompare(b.name));

    return scored.slice(0, 4);
  }, [allUsers, profile, user]);

  const beginRequest = (target) => {
    setRequestError("");
    setRequestingId(target.id);
    setRequestMessage("");

    const offerSkill = profile?.teachSkills?.[0] || "";
    const matched = (profile?.learnSkills || []).find((skillName) =>
      (target.canTeach || []).some((teach) =>
        teach.toLowerCase().includes(skillName.toLowerCase())
      )
    );
    const wantSkill = matched || target.canTeach?.[0] || "";

    setRequestOffer(offerSkill);
    setRequestWant(wantSkill);
  };

  const cancelRequest = () => {
    setRequestingId("");
    setRequestMessage("");
    setRequestError("");
  };

  const submitRequest = async (target) => {
    setRequestError("");

    if (!profile?.teachSkills?.length) {
      setRequestError("Add teachable skills in your profile before requesting a swap.");
      return;
    }
    if (!requestOffer || !requestWant) {
      setRequestError("Select both offer and desired skills.");
      return;
    }

    const result = await authorizedRequest("/swaps", {
      method: "POST",
      body: JSON.stringify({
        toUserId: target.id,
        offerSkill: requestOffer,
        wantSkill: requestWant,
        message: requestMessage.trim(),
      }),
    });

    if (!result.ok) {
      setRequestError(result.error || "Unable to send swap request.");
      return;
    }

    setRequestStatus((prev) => ({ ...prev, [target.id]: "sent" }));
    setRequestingId("");
  };

  return (
    <>
      <section className="page-title reveal">
        <p className="eyebrow">Browse</p>
        <h1>Open skill exchange requests</h1>
        <p>
          Live demo data from backend users. Find someone teaching what you need
          and learning what you already know.
        </p>
        
      </section>

      {profile ? (
        <section className="recommendation-section reveal">
          <div className="recommendation-header">
            <div>
              <p className="eyebrow">Recommended</p>
              <h2>People who can teach what you want to learn</h2>
              <p className="recommendation-note">
                Based on your learning goals, these are the best matches right now.
              </p>
            </div>
            <Link className="btn btn-ghost" to="/profile">
              Update skills
            </Link>
          </div>

          {recommendations.length === 0 ? (
            <p className="page-status">
              No recommendations yet. Update your learning skills to get matches.
            </p>
          ) : (
            <div className="card-grid recommendation-grid">
              {recommendations.map((rec) => (
                <article className="swap-card recommendation-card" key={rec.id}>
                  <span className="recommendation-badge">Recommended</span>
                  <div className="card-header">
                    <span className="avatar">{rec.avatar || "🙂"}</span>
                    <h3>{rec.name}</h3>
                  </div>
                  <p>
                    Matches:{" "}
                    <strong>{(rec.matchedSkills || []).join(", ")}</strong>
                  </p>
                  <p>
                    Teaches:{" "}
                    <strong>{(rec.canTeach || []).join(", ") || "N/A"}</strong>
                  </p>
                  <p>
                    Call rating:{" "}
                    <strong>
                      {rec.ratings?.callCount
                        ? `${rec.ratings.callAverage}/5 (${rec.ratings.callCount})`
                        : "Not rated yet"}
                    </strong>
                  </p>
                  <p>
                    Connection rating:{" "}
                    <strong>
                      {rec.ratings?.connectionCount
                        ? `${rec.ratings.connectionAverage}/5 (${rec.ratings.connectionCount})`
                        : "Not rated yet"}
                    </strong>
                  </p>
                  <p>Timezone: {rec.timezone || "N/A"}</p>
                  {requestStatus[rec.id] === "sent" ? (
                    <p className="swap-status success">Request sent</p>
                  ) : (
                    <>
                      {requestingId === rec.id ? (
                        <div className="swap-request-form">
                          <label>
                            Offer skill
                            <select
                              value={requestOffer}
                              onChange={(event) => setRequestOffer(event.target.value)}
                            >
                              {(profile?.teachSkills || []).map((skillName) => (
                                <option key={skillName} value={skillName}>
                                  {skillName}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label>
                            Want to learn
                            <select
                              value={requestWant}
                              onChange={(event) => setRequestWant(event.target.value)}
                            >
                              {(rec.canTeach || []).map((skillName) => (
                                <option key={skillName} value={skillName}>
                                  {skillName}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label>
                            Message (optional)
                            <textarea
                              rows="3"
                              value={requestMessage}
                              onChange={(event) => setRequestMessage(event.target.value)}
                              placeholder="Share your goal or availability"
                            />
                          </label>
                          {requestError ? (
                            <p className="error-text">{requestError}</p>
                          ) : null}
                          <div className="swap-request-actions">
                            <button type="button" onClick={() => submitRequest(rec)}>
                              Send Request
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost"
                              onClick={cancelRequest}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button type="button" onClick={() => beginRequest(rec)}>
                          Request Swap
                        </button>
                      )}
                    </>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      ) : null}

      <div className="section-divider" />
      <section className="all-users-header reveal">
        <p className="eyebrow">All users</p>
        <h2>Explore everyone offering skills</h2>
        <p className="recommendation-note">
          Browse all users or use search to filter by teaching skills.
        </p>
      </section>

      {loading ? <p className="page-status">Loading users from backend...</p> : null}
      {error ? <p className="error-text">{error}</p> : null}
      {!loading && !error && visibleUsers.length === 0 ? (
        <p className="page-status">No one is teaching this skill right now.</p>
      ) : null}

      <section className="card-grid reveal">
        {pagedUsers.map((user) => (
          <article className="swap-card" key={user.id}>
            <div className="card-header">
              <span className="avatar">{user.avatar || "🙂"}</span>
              <h3>{user.name}</h3>
            </div>
            <p>
              Teach: <strong>{(user.canTeach || []).join(", ") || "N/A"}</strong>
            </p>
            <p>
              Wants to learn: <strong>{(user.wantsToLearn || []).join(", ") || "N/A"}</strong>
            </p>
            <p>
              Call rating:{" "}
              <strong>
                {user.ratings?.callCount
                  ? `${user.ratings.callAverage}/5 (${user.ratings.callCount})`
                  : "Not rated yet"}
              </strong>
            </p>
            <p>
              Connection rating:{" "}
              <strong>
                {user.ratings?.connectionCount
                  ? `${user.ratings.connectionAverage}/5 (${user.ratings.connectionCount})`
                  : "Not rated yet"}
              </strong>
            </p>
            <p>Timezone: {user.timezone || "N/A"}</p>
            {requestStatus[user.id] === "sent" ? (
              <p className="swap-status success">Request sent</p>
            ) : (
              <>
                {requestingId === user.id ? (
                  <div className="swap-request-form">
                    <label>
                      Offer skill
                      <select
                        value={requestOffer}
                        onChange={(event) => setRequestOffer(event.target.value)}
                      >
                        {(profile?.teachSkills || []).map((skillName) => (
                          <option key={skillName} value={skillName}>
                            {skillName}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Want to learn
                      <select
                        value={requestWant}
                        onChange={(event) => setRequestWant(event.target.value)}
                      >
                        {(user.canTeach || []).map((skillName) => (
                          <option key={skillName} value={skillName}>
                            {skillName}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Message (optional)
                      <textarea
                        rows="3"
                        value={requestMessage}
                        onChange={(event) => setRequestMessage(event.target.value)}
                        placeholder="Share your goal or availability"
                      />
                    </label>
                    {requestError ? (
                      <p className="error-text">{requestError}</p>
                    ) : null}
                    <div className="swap-request-actions">
                      <button type="button" onClick={() => submitRequest(user)}>
                        Send Request
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={cancelRequest}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button type="button" onClick={() => beginRequest(user)}>
                    Request Swap
                  </button>
                )}
              </>
            )}
          </article>
        ))}
      </section>

      {!loading && !error && visibleUsers.length > 0 ? (
        <div className="pagination reveal">
          <button
            type="button"
            className="nav"
            disabled={page === 0}
            onClick={() => setPage((prev) => Math.max(0, prev - 1))}
          >
            &#8592;
          </button>
          {Array.from({ length: pageCount }).map((_, index) => (
            <button
              key={`page-${index}`}
              type="button"
              className={page === index ? "active" : ""}
              onClick={() => setPage(index)}
            >
              {index + 1}
            </button>
          ))}
          <button
            type="button"
            className="nav"
            disabled={page >= pageCount - 1}
            onClick={() => setPage((prev) => Math.min(pageCount - 1, prev + 1))}
          >
            &#8594;
          </button>
        </div>
      ) : null}
    </>
  );
}

export default ExplorePage;

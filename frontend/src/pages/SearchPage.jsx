import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import useReveal from "../hooks/useReveal";
import { API_BASE_URL, useAuth } from "../context/AuthContext";

function SearchPage() {
  useReveal();
  const { user, profile, authorizedRequest } = useAuth();
  const [searchParams] = useSearchParams();
  const skillQuery = (searchParams.get("skill") || "").trim();

  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [requestingId, setRequestingId] = useState("");
  const [requestOffer, setRequestOffer] = useState("");
  const [requestWant, setRequestWant] = useState("");
  const [requestMessage, setRequestMessage] = useState("");
  const [requestError, setRequestError] = useState("");
  const [requestStatus, setRequestStatus] = useState({});

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(`${API_BASE_URL}/users`);
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Failed to load users");
        }

        const query = skillQuery.toLowerCase();
        const filtered = (data.users || []).filter((item) =>
          (item.canTeach || []).some((skill) =>
            skill.toLowerCase().includes(query)
          )
        );

        if (active) {
          setResults(
            user?.id ? filtered.filter((item) => item.id !== user.id) : filtered
          );
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Could not load search results");
          setResults([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [skillQuery, user]);

  const resultLabel = useMemo(() => {
    if (!skillQuery) {
      return "Search results";
    }
    return `Results for "${skillQuery}"`;
  }, [skillQuery]);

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
        <p className="eyebrow">Search</p>
        <h1>{resultLabel}</h1>
        <p>
          Showing users who are teaching the skill you searched for.
        </p>
        <Link className="btn btn-ghost" to="/explore">
          Back to Explore
        </Link>
      </section>

      {loading ? <p className="page-status">Loading results...</p> : null}
      {error ? <p className="error-text">{error}</p> : null}

      {!loading && !error && results.length === 0 ? (
        <p className="page-status">No one is teaching this skill yet.</p>
      ) : null}

      <section className="card-grid reveal">
        {results.map((item) => (
          <article key={item.id} className="swap-card">
            <div className="card-header">
              <span className="avatar">{item.avatar || "🙂"}</span>
              <h3>{item.name}</h3>
            </div>
            <p>
              Teach: <strong>{(item.canTeach || []).join(", ") || "N/A"}</strong>
            </p>
            <p>
              Wants to learn:{" "}
              <strong>{(item.wantsToLearn || []).join(", ") || "N/A"}</strong>
            </p>
            <p>Timezone: {item.timezone || "N/A"}</p>
            {requestStatus[item.id] === "sent" ? (
              <p className="swap-status success">Request sent</p>
            ) : (
              <>
                {requestingId === item.id ? (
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
                        {(item.canTeach || []).map((skillName) => (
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
                    {requestError ? <p className="error-text">{requestError}</p> : null}
                    <div className="swap-request-actions">
                      <button type="button" onClick={() => submitRequest(item)}>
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
                  <button type="button" onClick={() => beginRequest(item)}>
                    Request Swap
                  </button>
                )}
              </>
            )}
          </article>
        ))}
      </section>
    </>
  );
}

export default SearchPage;

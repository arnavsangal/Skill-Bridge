import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import useReveal from "../hooks/useReveal";

function HomePage() {
  const { profile, user, authorizedRequest, isAuthenticated, isBootstrapping } = useAuth();
  const [swaps, setSwaps] = useState([]);
  const [chatSummaries, setChatSummaries] = useState([]);
  const [creditSummary, setCreditSummary] = useState({ totalCredits: 0, totalSeconds: 0 });
  const [loading, setLoading] = useState(true);
  useReveal([isBootstrapping, isAuthenticated, loading]);

  const learningSkills = useMemo(
    () => (profile?.learnSkills || []).slice(0, 3),
    [profile]
  );
  const incomingCount = useMemo(
    () => swaps.filter((swap) => swap.toUserId === user?.id && swap.status === "pending").length,
    [swaps, user]
  );
  const activeCount = useMemo(
    () =>
      swaps.filter(
        (swap) =>
          (swap.fromUserId === user?.id || swap.toUserId === user?.id) &&
          swap.status === "accepted"
      ).length,
    [swaps, user]
  );
  const credits = creditSummary.totalCredits;

  useEffect(() => {
    let active = true;

    const load = async () => {
      if (!isAuthenticated) {
        setSwaps([]);
        setChatSummaries([]);
        setCreditSummary({ totalCredits: 0, totalSeconds: 0 });
        setLoading(false);
        return;
      }

      setLoading(true);
      const [swapResult, chatResult, creditsResult] = await Promise.all([
        authorizedRequest("/swaps/mine", { method: "GET" }),
        authorizedRequest("/swaps/chats", { method: "GET" }),
        authorizedRequest("/swaps/credits/summary", { method: "GET" }),
      ]);

      if (!active) {
        return;
      }

      if (swapResult.ok) {
        setSwaps(swapResult.data?.swaps || []);
      }

      if (chatResult.ok) {
        setChatSummaries(chatResult.data?.chats || []);
      }

      if (creditsResult.ok) {
        setCreditSummary({
          totalCredits: creditsResult.data?.totalCredits || 0,
          totalSeconds: creditsResult.data?.totalSeconds || 0,
        });
      }

      setLoading(false);
    };

    load();
    return () => {
      active = false;
    };
  }, [authorizedRequest, isAuthenticated]);

  if (isBootstrapping) {
    return (
      <section className="member-hero reveal">
        <div className="member-hero-copy">
          <p className="eyebrow">Loading</p>
          <h1>Preparing your SkillBridge home</h1>
          <p className="lead">
            Restoring your session and loading your dashboard.
          </p>
        </div>

        <div className="member-hero-panel">
          <div className="member-hero-grid">
            <article>
              <span className="member-hero-label">Active swaps</span>
              <strong>...</strong>
              <p>Checking your current connections.</p>
            </article>
            <article>
              <span className="member-hero-label">Learning focus</span>
              <strong>...</strong>
              <p>Loading your profile goals.</p>
            </article>
            <article>
              <span className="member-hero-label">Video credits</span>
              <strong>...</strong>
              <p>Calculating your earned credits.</p>
            </article>
            <article>
              <span className="member-hero-label">Recent momentum</span>
              <strong>...</strong>
              <p>Fetching your latest chat activity.</p>
            </article>
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      {!isAuthenticated ? (
        <section className="hero reveal">
          <div>
            <p className="eyebrow">No fees. No classrooms. Just people.</p>
            <h1>Trade Intelligence, Not Just Time</h1>
            <p className="lead">
              SkillBridge connects creators, freelancers, students, and curious people
              who teach each other directly in one-on-one exchanges.
            </p>
            <div className="cta-group">
              <Link className="btn btn-primary" to="/explore">
                Find Skill Partners
              </Link>
              <Link className="btn btn-ghost" to="/matches">
                See How Matching Works
              </Link>
            </div>
          </div>

          <div className="hero-card float">
            <h2>Live swap board</h2>
            <ul>
              <li>
                <span>Guitar basics</span> <strong>for</strong>{" "}
                <span>Video editing</span>
              </li>
              <li>
                <span>React mentoring</span> <strong>for</strong>{" "}
                <span>Public speaking</span>
              </li>
              <li>
                <span>Excel automation</span> <strong>for</strong>{" "}
                <span>UI illustration</span>
              </li>
            </ul>
          </div>
        </section>
      ) : (
        <section className="member-hero reveal">
          <div className="member-hero-copy">
            <p className="eyebrow">Welcome back</p>
            <h1>{user?.name ? `${user.name}, your SkillBridge desk is live` : "Your SkillBridge desk is live"}</h1>
            <p className="lead">
              Track what matters now: pending requests, waiting calls, credits earned,
              and the topics you are actively building through swaps.
            </p>
            <div className="cta-group">
              <Link className="btn btn-primary" to="/explore">
                Find New Partners
              </Link>
              <Link className="btn btn-ghost" to="/chats">
                Open My Chats
              </Link>
            </div>
          </div>

          <div className="member-hero-panel">
            <div className="member-hero-grid">
              <article>
                <span className="member-hero-label">Active swaps</span>
                <strong>{activeCount}</strong>
                <p>Your currently live learning and teaching connections.</p>
              </article>
              <article>
                <span className="member-hero-label">Learning focus</span>
                <strong>{learningSkills[0] || "Set your next target"}</strong>
                <p>
                  {learningSkills.length > 1
                    ? `Also learning ${learningSkills.slice(1).join(", ")}.`
                    : "Update your profile to get sharper recommendations."}
                </p>
              </article>
              <article>
                <span className="member-hero-label">Video credits</span>
                <strong>{credits}</strong>
                <p>Earned from live sessions and teaching time.</p>
              </article>
              <article>
                <span className="member-hero-label">Recent momentum</span>
                <strong>{chatSummaries[0]?.name || "No recent chat yet"}</strong>
                <p>
                  {chatSummaries[0]?.teachingYou
                    ? `Latest topic: ${chatSummaries[0].teachingYou}`
                    : "Start a conversation from Matches or Explore."}
                </p>
              </article>
            </div>
          </div>
        </section>
      )}

      <section className="info-grid reveal">
        <article>
          <h3>Active swaps</h3>
          <p>
            {loading
              ? "Loading your swap activity..."
              : `${activeCount} active swaps in progress.`}
          </p>
        </article>
        <article>
          <h3>Incoming requests</h3>
          <p>
            {loading
              ? "Checking your inbox..."
              : `${incomingCount} new incoming requests.`}
          </p>
        </article>
        <article>
          <h3>Credits earned</h3>
          <p>
            {loading
              ? "Calculating credits..."
              : credits > 0
              ? `${credits} video-call credits earned so far.`
              : "No credits yet - join a video call to start earning."}
          </p>
        </article>
      </section>

      <section className="split reveal">
        <div>
          <h2>Designed for momentum</h2>
          <p>
            Most learning apps are one-way. SkillBridge is reciprocal: everyone
            teaches and everyone learns. This creates accountability and fast
            progress loops.
          </p>
          {learningSkills.length ? (
            <p>
              Learning now: <strong>{learningSkills.join(", ")}</strong>
            </p>
          ) : null}
        </div>
        <div className="stats-card">
          <h3>Recent chats</h3>
          {loading ? (
            <p>Loading chats...</p>
          ) : chatSummaries.length === 0 ? (
            <p>No active chats yet.</p>
          ) : (
            <ul>
              {chatSummaries.slice(0, 3).map((chat) => (
                <li key={chat.id}>
                  <Link to={`/chat/${chat.id}`}>
                    {chat.name} - {chat.teachingYou}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

    </>
  );
}

export default HomePage;

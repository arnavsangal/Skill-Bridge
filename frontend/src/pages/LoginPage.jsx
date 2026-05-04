import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import useReveal from "../hooks/useReveal";

function LoginPage() {
  useReveal();

  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, login, isBootstrapping } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!isBootstrapping && isAuthenticated) {
    return <Navigate to="/explore" replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    const result = await login(email, password);

    if (!result.ok) {
      setError(result.error);
      setSubmitting(false);
      return;
    }

    const destination = location.state?.from || "/explore";
    navigate(destination, { replace: true });
  };

  return (
    <section className="auth-layout reveal">
      <form className="auth-form" onSubmit={handleSubmit}>
        <p className="eyebrow">Welcome back</p>
        <h1>Login to SkillBridge</h1>

        <label htmlFor="loginEmail">Email</label>
        <input
          id="loginEmail"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          required
        />

        <label htmlFor="loginPassword">Password</label>
        <input
          id="loginPassword"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Enter password"
          required
        />

        {error ? <p className="error-text">{error}</p> : null}

        <button type="submit" disabled={submitting}>
          {submitting ? "Logging in..." : "Login"}
        </button>
        <p className="auth-link">
          New here? <Link to="/signup">Create an account</Link>
        </p>
      </form>

      <aside className="auth-panel">
        <h2>Learn and teach in one place</h2>
        <p>
          Track your swap credits, schedule sessions, and build long-term learning
          partners.
        </p>
      </aside>
    </section>
  );
}

export default LoginPage;

import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import useReveal from "../hooks/useReveal";
import { useAuth } from "../context/AuthContext";

function SignupPage() {
  useReveal();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { register } = useAuth();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const form = event.currentTarget;
    const name = form.signupName.value.trim();
    const email = form.signupEmail.value.trim().toLowerCase();
    const password = form.signupPassword.value;

    const result = await register(name, email, password);
    if (!result.ok) {
      setError(result.error || "Unable to create account. Try again.");
      setIsSubmitting(false);
      return;
    }

    navigate("/profile", { replace: true });
    setIsSubmitting(false);
  };

  return (
    <section className="auth-layout reveal">
      <form className="auth-form" onSubmit={handleSubmit}>
        <p className="eyebrow">Get started</p>
        <h1>Create your SkillBridge account</h1>

        <label htmlFor="signupName">Full name</label>
        <input id="signupName" type="text" placeholder="Your full name" required />

        <label htmlFor="signupEmail">Email</label>
        <input id="signupEmail" type="email" placeholder="you@example.com" required />

        <label htmlFor="signupPassword">Password</label>
        <input id="signupPassword" type="password" placeholder="Create password" required />

        {error ? <p className="error-text">{error}</p> : null}
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Creating..." : "Create Account"}
        </button>
        <p className="auth-link">
          Already registered? <Link to="/login">Login</Link>
        </p>
      </form>

      <aside className="auth-panel">
        <h2>Start your first swap this week</h2>
        <p>
          Share what you can teach, choose what you want to learn, and get matched
          with compatible partners.
        </p>
      </aside>
    </section>
  );
}

export default SignupPage;

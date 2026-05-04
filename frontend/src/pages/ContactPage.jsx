import useReveal from "../hooks/useReveal";

function ContactPage() {
  useReveal();

  const handleSubmit = (event) => {
    event.preventDefault();
  };

  return (
    <>
      <section className="page-title reveal">
        <p className="eyebrow">Let us help</p>
        <h1>Start your first swap in less than 5 minutes</h1>
        <p>
          Send a message and our onboarding team will help you set up your first
          exchange.
        </p>
      </section>

      <section className="contact-layout reveal">
        <form className="contact-form" onSubmit={handleSubmit}>
          <label htmlFor="name">Name</label>
          <input id="name" type="text" placeholder="Your name" required />

          <label htmlFor="email">Email</label>
          <input id="email" type="email" placeholder="you@example.com" required />

          <label htmlFor="message">Message</label>
          <textarea id="message" rows="4" placeholder="Share your goals" />

          <button type="submit">Send Request</button>
        </form>

        <aside className="contact-card">
          <h2>Community support</h2>
          <p>
            Need immediate help? Join our weekly onboarding room every Tuesday and
            Friday.
          </p>
          <p>
            <strong>Email:</strong> help@skillswap.com
          </p>
          <p>
            <strong>Hours:</strong> 9:00 AM - 8:00 PM IST
          </p>
        </aside>
      </section>
    </>
  );
}

export default ContactPage;

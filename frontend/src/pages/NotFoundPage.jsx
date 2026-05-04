import { Link } from "react-router-dom";

function NotFoundPage() {
  return (
    <main className="page-shell">
      <section className="page-title">
        <p className="eyebrow">404</p>
        <h1>Page not found</h1>
        <p>This route does not exist. Go back to the homepage.</p>
        <Link className="btn btn-primary" to="/">
          Back Home
        </Link>
      </section>
    </main>
  );
}

export default NotFoundPage;

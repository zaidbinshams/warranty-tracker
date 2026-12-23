import { Link } from "react-router-dom";

function NotFound() {
  return (
    <section className="page-section">
      <div className="empty-state">
        <h4>Page not found</h4>

        <p>
          This address doesn't exist. It may
          have been typed incorrectly.
        </p>

        <Link
          to="/"
          className="primary-button link-button"
        >
          Back to Dashboard
        </Link>
      </div>
    </section>
  );
}

export default NotFound;

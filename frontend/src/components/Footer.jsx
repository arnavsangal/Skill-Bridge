import { useEffect, useState } from "react";
import { API_BASE_URL } from "../context/AuthContext";

function Footer() {
  const [totalUsers, setTotalUsers] = useState(0);

  useEffect(() => {
    let active = true;

    const loadTotalUsers = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/users`);
        const data = await response.json().catch(() => ({}));
        if (!active || !response.ok) {
          return;
        }
        setTotalUsers(data.total || 0);
      } catch (_error) {
        if (active) {
          setTotalUsers(0);
        }
      }
    };

    loadTotalUsers();
    return () => {
      active = false;
    };
  }, []);

  return (
    <footer className="site-footer">
      <p>Trade Intelligence, Not Just Time</p>
      <span className="site-footer-metric">
        <strong>{totalUsers}</strong> users joined
      </span>
    </footer>
  );
}

export default Footer;

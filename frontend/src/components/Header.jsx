import { NavLink, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { API_BASE_URL, useAuth } from "../context/AuthContext";
import brandLogo from "../assets/skillbridge-logo.png";

const getNotificationStorageKey = (userId) =>
  userId ? `skillbridge_live_notifications_${userId}` : "";

const baseLinks = [
  { to: "/", label: "Home" },
  { to: "/explore", label: "Explore" },
  { to: "/matches", label: "Matches" },
  { to: "/contact", label: "Contact" },
];

function Header() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [logoHidden, setLogoHidden] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [skillQuery, setSkillQuery] = useState("");
  const [notifications, setNotifications] = useState({
    pendingSwapCount: 0,
    waitingCallCount: 0,
    waitingCalls: [],
  });
  const [liveNotifications, setLiveNotifications] = useState([]);
  const notificationRef = useRef(null);
  const { isAuthenticated, logout, authorizedRequest, user } = useAuth();
  const socketBaseUrl = API_BASE_URL.replace(/\/api\/?$/, "");

  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setIsScrolled(y > 24);
      setLogoHidden(y > 120);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleSearch = (event) => {
    event.preventDefault();
    const query = skillQuery.trim();
    if (!query) {
      navigate("/search");
      setShowSearch(false);
      return;
    }

    navigate(`/search?skill=${encodeURIComponent(query)}`);
    setShowSearch(false);
    setSkillQuery("");
    closeMenu();
  };

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (!notificationRef.current?.contains(event.target)) {
        setShowNotifications(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    if (!user?.id) {
      setLiveNotifications([]);
      return;
    }

    const storageKey = getNotificationStorageKey(user.id);
    const raw = sessionStorage.getItem(storageKey);
    if (!raw) {
      setLiveNotifications([]);
      return;
    }

    try {
      setLiveNotifications(JSON.parse(raw));
    } catch (_error) {
      setLiveNotifications([]);
    }
  }, [user]);

  useEffect(() => {
    if (!user?.id) {
      return;
    }

    const storageKey = getNotificationStorageKey(user.id);
    sessionStorage.setItem(storageKey, JSON.stringify(liveNotifications));
  }, [liveNotifications, user]);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      setNotifications({
        pendingSwapCount: 0,
        waitingCallCount: 0,
        waitingCalls: [],
      });
      return () => {};
    }

    let active = true;
    const token = localStorage.getItem("skillswap_auth_token");

    const loadNotifications = async () => {
      const result = await authorizedRequest("/swaps/notifications", { method: "GET" });
      if (!active || !result.ok) {
        return;
      }
      setNotifications({
        pendingSwapCount: result.data?.pendingSwapCount || 0,
        waitingCallCount: result.data?.waitingCallCount || 0,
        waitingCalls: result.data?.waitingCalls || [],
      });
    };

    loadNotifications();

    if (!token) {
      return () => {
        active = false;
      };
    }

    const socket = io(socketBaseUrl, {
      auth: { token },
      transports: ["polling"],
      upgrade: false,
    });

    socket.on("notifications:updated", (payload) => {
      if (payload?.userId && payload.userId !== user.id) {
        return;
      }
      loadNotifications();
    });

    socket.on("notification:new", (payload) => {
      if (!payload?.id) {
        return;
      }

      setLiveNotifications((current) => {
        if (current.some((item) => item.id === payload.id)) {
          return current;
        }
        return [payload, ...current].slice(0, 12);
      });
    });

    return () => {
      active = false;
      socket.disconnect();
    };
  }, [authorizedRequest, isAuthenticated, socketBaseUrl, user]);

  const removeLiveNotification = (notificationId) => {
    setLiveNotifications((current) =>
      current.filter((item) => item.id !== notificationId)
    );
  };

  const unreadCount =
    notifications.pendingSwapCount +
    notifications.waitingCallCount +
    liveNotifications.length;

  return (
    <header
      className={`site-header ${menuOpen ? "menu-open" : ""} ${
        isScrolled ? "scrolled" : ""
      } ${logoHidden ? "logo-hidden" : ""}`}
    >
      <NavLink to="/" className="brand" onClick={closeMenu}>
        {!logoFailed ? (
          <img
            src={brandLogo}
            alt="SkillBridge"
            className="brand-logo"
            onError={() => setLogoFailed(true)}
          />
        ) : null}
        <span className={logoFailed ? "brand-text" : "brand-text brand-text-hidden"}>
          SkillBridge
        </span>
      </NavLink>

      <div className="header-right">
        {isAuthenticated ? (
          <div className="search-wrap">
            <button
              type="button"
              className="skill-search-btn"
              aria-label="Search skills"
              onClick={() => setShowSearch((state) => !state)}
            >
              <span className="search-icon" aria-hidden="true">&#128269;</span>
            </button>
            {showSearch ? (
              <form className="skill-search-form" onSubmit={handleSearch}>
                <input
                  type="text"
                  value={skillQuery}
                  onChange={(event) => setSkillQuery(event.target.value)}
                  placeholder="Search skill to learn"
                />
                <button type="submit">Go</button>
              </form>
            ) : null}
          </div>
        ) : null}

        {isAuthenticated ? (
          <div className="notification-wrap" ref={notificationRef}>
            <button
              type="button"
              className="skill-search-btn notification-btn"
              aria-label="Notifications"
              aria-expanded={showNotifications}
              onClick={() => setShowNotifications((state) => !state)}
            >
              <span className="notification-icon" aria-hidden="true">&#128276;</span>
              {unreadCount > 0 ? (
                <span className="notification-count">{unreadCount}</span>
              ) : null}
            </button>
            {showNotifications ? (
              <div className="notification-dropdown">
                <div className="notification-dropdown-header">
                  <strong>Notifications</strong>
                  {unreadCount > 0 ? <span>{unreadCount} unread</span> : null}
                </div>
                {unreadCount === 0 ? (
                  <p className="notification-empty">No unread notifications.</p>
                ) : (
                  <>
                    {liveNotifications.map((item) => (
                      <div key={item.id} className="notification-item notification-item-live">
                        <strong>
                          {item.kind === "message"
                            ? `${item.fromUserName} sent a message`
                            : `${item.fromUserName} is calling you`}
                        </strong>
                        <span>
                          {item.kind === "message"
                            ? item.text
                            : `Incoming video call for ${item.offerSkill || "your skill swap"}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            removeLiveNotification(item.id);
                            navigate(
                              item.kind === "message"
                                ? `/chat/${item.swapId}`
                                : `/call/${item.swapId}`
                            );
                            setShowNotifications(false);
                            closeMenu();
                          }}
                        >
                          {item.kind === "message" ? "Open chat" : "Join"}
                        </button>
                      </div>
                    ))}
                    {notifications.waitingCalls.map((call) => (
                      <div key={call.id} className="notification-item">
                        <strong>{call.fromUserName}</strong>
                        <span>Waiting on call for {call.offerSkill}</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigate(`/call/${call.swapId}`);
                            setShowNotifications(false);
                            closeMenu();
                          }}
                        >
                          Join
                        </button>
                      </div>
                    ))}
                    {notifications.pendingSwapCount > 0 ? (
                      <div className="notification-item">
                        <strong>New swap requests</strong>
                        <span>{notifications.pendingSwapCount} pending request(s)</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigate("/matches");
                            setShowNotifications(false);
                            closeMenu();
                          }}
                        >
                          Open
                        </button>
                      </div>
                    ) : null}
                  </>
                )}
              </div>
            ) : null}
          </div>
        ) : null}

        <nav className="main-nav" aria-label="Primary navigation">
          {baseLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={closeMenu}
              className={({ isActive }) => (isActive ? "active" : "")}
              end={link.to === "/"}
            >
              {link.label}
            </NavLink>
          ))}
          {isAuthenticated ? (
            <>
              <NavLink to="/chats" onClick={closeMenu}>
                Chats
              </NavLink>
              <NavLink to="/profile" onClick={closeMenu}>
                Profile
              </NavLink>
            </>
          ) : null}
          {!isAuthenticated ? (
            <>
              <NavLink to="/login" onClick={closeMenu}>
                Login
              </NavLink>
              <NavLink to="/signup" onClick={closeMenu}>
                Signup
              </NavLink>
            </>
          ) : (
            <button
              type="button"
              className="logout-btn"
              onClick={() => {
                logout();
                closeMenu();
              }}
            >
              Logout
            </button>
          )}
        </nav>
      </div>

      <button
        className="menu-btn"
        aria-label="Toggle menu"
        onClick={() => setMenuOpen((state) => !state)}
      >
        Menu
      </button>
    </header>
  );
}

export default Header;

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { API_BASE_URL, useAuth } from "../context/AuthContext";
import useReveal from "../hooks/useReveal";

const PRIMARY_FIELDS = [
  "Software Development",
  "Design",
  "Data & Analytics",
  "Marketing",
  "Business",
  "Education",
  "Other",
];

const AVATARS = ["🙂", "😎", "🤓", "🧑‍💻", "👩‍🎨", "🧠", "🚀", "🌟", "🎯", "📚", "🎨", "⚡"];

function ProfilePage() {
  useReveal();

  const navigate = useNavigate();
  const location = useLocation();
  const { profile, profileComplete, updateProfile, user } = useAuth();

  const defaultAvatar = useMemo(
    () =>
      profile?.avatar || AVATARS[Math.floor(Math.random() * AVATARS.length)],
    [profile?.avatar]
  );
  const [primaryField, setPrimaryField] = useState(profile?.primaryField || "");
  const [avatar, setAvatar] = useState(defaultAvatar);
  const [teachInput, setTeachInput] = useState("");
  const [learnInput, setLearnInput] = useState("");
  const [teachSkills, setTeachSkills] = useState(profile?.teachSkills || []);
  const [learnSkills, setLearnSkills] = useState(profile?.learnSkills || []);
  const [teachRatings, setTeachRatings] = useState(profile?.teachRatings || {});
  const [error, setError] = useState("");
  const [isEditing, setIsEditing] = useState(!profileComplete);
  const [ratings, setRatings] = useState(null);
  const avatarSavedRef = useRef(false);

  const destination = useMemo(
    () => location.state?.from || "/explore",
    [location.state]
  );

  useEffect(() => {
    if (
      avatarSavedRef.current ||
      !profileComplete ||
      profile?.avatar ||
      !profile
    ) {
      return;
    }

    avatarSavedRef.current = true;
    updateProfile({
      primaryField: profile.primaryField,
      avatar,
      teachSkills: profile.teachSkills,
      learnSkills: profile.learnSkills,
      teachRatings: profile.teachRatings,
    });
  }, [avatar, profile, profileComplete, updateProfile]);

  useEffect(() => {
    let active = true;

    const loadRatings = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/users`);
        const data = await response.json();
        if (!response.ok || !active) {
          return;
        }
        const currentUser = (data.users || []).find((item) => item.id === user?.id);
        setRatings(currentUser?.ratings || null);
      } catch (_error) {
        if (active) {
          setRatings(null);
        }
      }
    };

    if (user?.id) {
      loadRatings();
    }
    return () => {
      active = false;
    };
  }, [user?.id]);

  const addTeachSkill = () => {
    const value = teachInput.trim();
    if (!value || teachSkills.includes(value)) {
      return;
    }
    setTeachSkills((prev) => [...prev, value]);
    setTeachRatings((prev) => ({ ...prev, [value]: 3 }));
    setTeachInput("");
  };

  const addLearnSkill = () => {
    const value = learnInput.trim();
    if (!value || learnSkills.includes(value)) {
      return;
    }
    setLearnSkills((prev) => [...prev, value]);
    setLearnInput("");
  };

  const removeTeachSkill = (skill) => {
    setTeachSkills((prev) => prev.filter((item) => item !== skill));
    setTeachRatings((prev) => {
      const next = { ...prev };
      delete next[skill];
      return next;
    });
  };

  const removeLearnSkill = (skill) => {
    setLearnSkills((prev) => prev.filter((item) => item !== skill));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    const wasComplete = profileComplete;

    if (!primaryField) {
      setError("Please select your primary field.");
      return;
    }
    if (teachSkills.length === 0) {
      setError("Please add at least one teachable skill.");
      return;
    }
    if (learnSkills.length === 0) {
      setError("Please add at least one skill you want to learn.");
      return;
    }

    const missingRating = teachSkills.some((skill) => {
      const rating = Number(teachRatings[skill]);
      return !Number.isInteger(rating) || rating < 1 || rating > 5;
    });
    if (missingRating) {
      setError("Please give a rating (1-5) for each teachable skill.");
      return;
    }

    const result = await updateProfile({
      primaryField,
      avatar,
      teachSkills,
      learnSkills,
      teachRatings,
    });

    if (!result.ok) {
      setError(result.error || "Unable to save profile. Please try again.");
      return;
    }

    if (wasComplete) {
      setIsEditing(false);
    } else {
      navigate(destination, { replace: true });
    }
  };

  return (
    <section className="profile-layout reveal">
      {!isEditing && profileComplete ? (
        <div className="profile-summary profile-view">
          <p className="eyebrow">Profile</p>
          <div className="profile-title-row">
            <span className="avatar avatar-lg">{profile?.avatar || avatar || "🙂"}</span>
            <h1>{user?.name || "Your Profile"}</h1>
          </div>
          <p>
            Primary field: <strong>{profile?.primaryField || "N/A"}</strong>
          </p>
          <p>
            Teaches:{" "}
            <strong>{(profile?.teachSkills || []).join(", ") || "N/A"}</strong>
          </p>
          <p>
            Wants to learn:{" "}
            <strong>{(profile?.learnSkills || []).join(", ") || "N/A"}</strong>
          </p>
          <p>
            Call rating:{" "}
            <strong>
              {ratings?.callCount
                ? `${ratings.callAverage}/5 (${ratings.callCount})`
                : "Not rated yet"}
            </strong>
          </p>
          <p>
            Connection rating:{" "}
            <strong>
              {ratings?.connectionCount
                ? `${ratings.connectionAverage}/5 (${ratings.connectionCount})`
                : "Not rated yet"}
            </strong>
          </p>
          <div className="profile-view-actions">
            <button type="button" className="btn btn-primary" onClick={() => setIsEditing(true)}>
              Edit Profile
            </button>
          </div>
        </div>
      ) : (
        <form className="profile-form" onSubmit={handleSubmit}>
          <p className="eyebrow">Complete profile</p>
          <h1>{user?.name || "Tell us what you teach and want to learn"}</h1>

          <label>Choose your avatar</label>
          <div className="avatar-grid">
            {AVATARS.map((item) => (
              <button
                key={item}
                type="button"
                className={`avatar-option ${avatar === item ? "active" : ""}`}
                onClick={() => setAvatar(item)}
              >
                <span className="avatar">{item}</span>
              </button>
            ))}
          </div>

          <label htmlFor="primaryField">Primary Field</label>
          <select
            id="primaryField"
            value={primaryField}
            onChange={(event) => setPrimaryField(event.target.value)}
            required
          >
            <option value="">Select a field</option>
            {PRIMARY_FIELDS.map((field) => (
              <option key={field} value={field}>
                {field}
              </option>
            ))}
          </select>

          <label htmlFor="teachSkillInput">Skills you can teach</label>
          <div className="skill-input-row">
            <input
              id="teachSkillInput"
              type="text"
              value={teachInput}
              onChange={(event) => setTeachInput(event.target.value)}
              placeholder="Add a teachable skill"
            />
            <button type="button" onClick={addTeachSkill}>
              Add
            </button>
          </div>
          <div className="skill-chips">
            {teachSkills.map((skill) => (
              <div className="skill-chip" key={skill}>
                <span>{skill}</span>
                <button type="button" onClick={() => removeTeachSkill(skill)}>
                  x
                </button>
              </div>
            ))}
          </div>

          {teachSkills.length > 0 ? (
            <div className="rating-list">
              <p className="rating-title">Rate each teachable skill</p>
              {teachSkills.map((skill) => (
                <div className="rating-row" key={skill}>
                  <span>{skill}</span>
                  <select
                    value={teachRatings[skill] || 3}
                    onChange={(event) =>
                      setTeachRatings((prev) => ({
                        ...prev,
                        [skill]: Number(event.target.value),
                      }))
                    }
                  >
                    {[1, 2, 3, 4, 5].map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          ) : null}

          <label htmlFor="learnSkillInput">Skills you want to learn</label>
          <div className="skill-input-row">
            <input
              id="learnSkillInput"
              type="text"
              value={learnInput}
              onChange={(event) => setLearnInput(event.target.value)}
              placeholder="Add a learning skill"
            />
            <button type="button" onClick={addLearnSkill}>
              Add
            </button>
          </div>
          <div className="skill-chips">
            {learnSkills.map((skill) => (
              <div className="skill-chip" key={skill}>
                <span>{skill}</span>
                <button type="button" onClick={() => removeLearnSkill(skill)}>
                  x
                </button>
              </div>
            ))}
          </div>

          {error ? <p className="error-text">{error}</p> : null}

          <button type="submit">Save Profile</button>
        </form>
      )}
    </section>
  );
}

export default ProfilePage;


import { createContext, useContext, useEffect, useMemo, useState } from "react";

const AUTH_TOKEN_KEY = "skillswap_auth_token";
const PROFILE_STORAGE_KEY = "skillswap_profile";
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

export const DEMO_CREDENTIALS = {
  email: "aryan0606@skillswap.com",
  password: "aryan123",
};

const AuthContext = createContext(null);

function clearAuthStorage() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(PROFILE_STORAGE_KEY);
}

function getStoredToken() {
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

function getStoredProfile() {
  const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveProfile(profile) {
  localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
}

function isProfileComplete(profile) {
  if (!profile) {
    return false;
  }
  const { primaryField, teachSkills, learnSkills, teachRatings } = profile;
  if (!primaryField || !Array.isArray(teachSkills) || teachSkills.length === 0) {
    return false;
  }
  if (!Array.isArray(learnSkills) || learnSkills.length === 0) {
    return false;
  }
  if (!teachRatings || typeof teachRatings !== "object") {
    return false;
  }
  return teachSkills.every((skill) => {
    const rating = Number(teachRatings[skill]);
    return Number.isInteger(rating) && rating >= 1 && rating <= 5;
  });
}

async function authRequest(path, options = {}, token) {
  try {
    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });

    if (response.status === 204) {
      return { ok: true, data: null };
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return {
        ok: false,
        error: data.message || "Request failed. Please try again.",
      };
    }

    return { ok: true, data };
  } catch (_error) {
    return {
      ok: false,
      error:
        "Cannot reach backend server. Start backend and check API URL/CORS settings.",
    };
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(getStoredProfile);
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const token = getStoredToken();

    if (!token) {
      setIsBootstrapping(false);
      return () => {};
    }

    const restoreSession = async () => {
      const result = await authRequest("/auth/me", { method: "GET" }, token);
      if (!isMounted) {
        return;
      }

      if (!result.ok || !result.data) {
        clearAuthStorage();
        setUser(null);
        setProfile(null);
      } else {
        setUser(result.data.user);
        if (result.data.profile) {
          saveProfile(result.data.profile);
          setProfile(result.data.profile);
        } else {
          setProfile(null);
        }
      }

      setIsBootstrapping(false);
    };

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = async (email, password) => {
    const result = await authRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        password,
      }),
    });

    if (!result.ok || !result.data?.token || !result.data?.user) {
      return { ok: false, error: result.error || "Invalid email or password." };
    }

    localStorage.setItem(AUTH_TOKEN_KEY, result.data.token);
    setUser(result.data.user);
    if (result.data.profile) {
      saveProfile(result.data.profile);
      setProfile(result.data.profile);
    } else {
      setProfile(null);
    }
    return { ok: true };
  };

  const authorizedRequest = async (path, options = {}) => {
    const token = getStoredToken();
    if (!token) {
      return { ok: false, error: "Missing auth session. Please login again." };
    }
    return authRequest(path, options, token);
  };

  const register = async (name, email, password) => {
    const result = await authRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      }),
    });

    if (!result.ok || !result.data?.token || !result.data?.user) {
      return { ok: false, error: result.error || "Unable to create account." };
    }

    localStorage.setItem(AUTH_TOKEN_KEY, result.data.token);
    setUser(result.data.user);
    if (result.data.profile) {
      saveProfile(result.data.profile);
      setProfile(result.data.profile);
    } else {
      setProfile(null);
    }

    return { ok: true };
  };

  const updateProfile = async (nextProfile) => {
    const token = getStoredToken();
    if (!token) {
      return { ok: false, error: "Missing auth session. Please login again." };
    }

    const result = await authRequest(
      "/profile",
      {
        method: "PUT",
        body: JSON.stringify(nextProfile),
      },
      token
    );

    if (!result.ok) {
      return { ok: false, error: result.error };
    }

    saveProfile(result.data.profile);
    setProfile(result.data.profile);
    return { ok: true };
  };

  const logout = async () => {
    const token = getStoredToken();
    if (token) {
      await authRequest("/auth/logout", { method: "POST" }, token);
    }

    clearAuthStorage();
    setUser(null);
    setProfile(null);
  };

  const profileComplete = isProfileComplete(profile);

  const value = useMemo(
    () => ({
      user,
      profile,
      profileComplete,
      isAuthenticated: Boolean(user),
      isBootstrapping,
      login,
      authorizedRequest,
      register,
      updateProfile,
      logout,
    }),
    [user, profile, profileComplete, isBootstrapping]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}

export { API_BASE_URL };

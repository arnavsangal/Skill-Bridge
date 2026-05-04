import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import ContactPage from "./pages/ContactPage";
import ExplorePage from "./pages/ExplorePage";
import ChatsPage from "./pages/ChatsPage";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import MatchesPage from "./pages/MatchesPage";
import NotFoundPage from "./pages/NotFoundPage";
import ProfilePage from "./pages/ProfilePage";
import SignupPage from "./pages/SignupPage";
import ChatPage from "./pages/ChatPage";
import SearchPage from "./pages/SearchPage";
import VideoCallPage from "./pages/VideoCallPage";

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route
          path="/explore"
          element={
            <ProtectedRoute requireProfile={false}>
              <ExplorePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/search"
          element={
            <ProtectedRoute requireProfile={false}>
              <SearchPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute requireProfile={false}>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/matches"
          element={
            <ProtectedRoute requireProfile={false}>
              <MatchesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/chats"
          element={
            <ProtectedRoute requireProfile={false}>
              <ChatsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/chat/:swapId"
          element={
            <ProtectedRoute requireProfile={false}>
              <ChatPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/call/:swapId"
          element={
            <ProtectedRoute requireProfile={false}>
              <VideoCallPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/contact"
          element={
            <ProtectedRoute requireProfile={false}>
              <ContactPage />
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/home" element={<Navigate to="/" replace />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;

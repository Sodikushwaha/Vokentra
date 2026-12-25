
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import InterviewWelcome from "./pages/InterviewWelcome";
import Footer from "./pages/Footer";
import { clearAuth, getAuth } from "./utils/auth";
import "./App.css";

function ProtectedProfile() {
  const auth = getAuth();
  const navigate = useNavigate();

  if (!auth) return <Navigate to="/login" replace />;

  const handleLogout = () => {
    clearAuth();
    navigate("/login", { replace: true });
  };

  return <Profile auth={auth} onLogout={handleLogout} />;
}

function ProtectedInterviewWelcome() {
  const auth = getAuth();
  const navigate = useNavigate();

  if (!auth) return <Navigate to="/login" replace />;

  return (
    <InterviewWelcome
      auth={auth}
      user={auth.user}
      onBack={() => navigate("/profile")}
    />
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/profile" element={<ProtectedProfile />} />
      <Route path="/interview/welcome" element={<ProtectedInterviewWelcome />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <main className="app-content">
          <AppRoutes />
        </main>
        {/* <Footer /> */}
      </div>
    </BrowserRouter>
  );
}

export default App;

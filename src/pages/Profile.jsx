
import { useEffect, useState } from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import { useNavigate } from "react-router-dom";
import { getDepartments, getInterviewHistory, updateProfile } from "../services/authApi";
import { saveAuth } from "../utils/auth";

function formatDate(value) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default function VokentraUserProfile({ auth, onLogout }) {
  const { user, token } = auth;
  const navigate = useNavigate();
  const [profileUser, setProfileUser] = useState(user);
  const [departments, setDepartments] = useState([]);
  const [departmentsLoading, setDepartmentsLoading] = useState(true);
  const [departmentError, setDepartmentError] = useState("");
  const [preferences, setPreferences] = useState({
    preferredDepartment: user.preferredDepartment?._id || user.preferredDepartment || "",
    preferredLanguage: user.preferredLanguage || "English",
  });
  const [savingPreferences, setSavingPreferences] = useState(false);
  const [preferencesError, setPreferencesError] = useState("");
  const [preferencesSaved, setPreferencesSaved] = useState(false);
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    getInterviewHistory(token)
      .then((history) => {
        if (active) setInterviews(history);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || "Could not load interview history");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    let active = true;
    getDepartments()
      .then((items) => {
        if (active) setDepartments(items.filter((department) => department.isActive));
      })
      .catch((requestError) => {
        if (active) setDepartmentError(requestError.message || "Could not load departments");
      })
      .finally(() => {
        if (active) setDepartmentsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handlePreferencesChange = (event) => {
    setPreferences((current) => ({ ...current, [event.target.name]: event.target.value }));
    setPreferencesSaved(false);
  };

  const handlePreferencesSave = async (event) => {
    event.preventDefault();
    setSavingPreferences(true);
    setPreferencesError("");
    setPreferencesSaved(false);

    try {
      const updatedUser = await updateProfile(token, preferences);
      saveAuth({ ...auth, user: updatedUser });
      setProfileUser(updatedUser);
      setPreferences({
        preferredDepartment: updatedUser.preferredDepartment?._id || updatedUser.preferredDepartment || "",
        preferredLanguage: updatedUser.preferredLanguage,
      });
      setPreferencesSaved(true);
    } catch (requestError) {
      setPreferencesError(requestError.message || "Could not save your preferences");
    } finally {
      setSavingPreferences(false);
    }
  };

  const departmentNames = [...new Set(
    interviews.map((interview) => interview.departmentId?.departmentName).filter(Boolean)
  )];
  const completedInterviews = interviews.filter((interview) => interview.status === "Completed").length;
  const completedResults = interviews
    .map((interview) => interview.resultSummary)
    .filter(Boolean);
  const totalCorrect = completedResults.reduce((total, result) => total + (result.correctQuestions || 0), 0);
  const totalMissed = completedResults.reduce((total, result) => total + (result.missedQuestions || 0), 0);
  const scoredResults = completedResults.filter((result) => result.score > 0);
  const averageScore = scoredResults.length
    ? Math.round(scoredResults.reduce((total, result) => total + result.score, 0) / scoredResults.length)
    : 0;
  const stats = [
    { label: "Interviews taken", value: loading ? "…" : interviews.length },
    { label: "Completed interviews", value: loading ? "…" : completedInterviews },
    { label: "Average score", value: loading ? "…" : `${averageScore}%` },
    { label: "Correct answers", value: loading ? "…" : totalCorrect },
    { label: "Missed/skipped", value: loading ? "…" : totalMissed },
    { label: "Departments selected", value: loading ? "…" : departmentNames.length },
  ];

  const initials = profileUser.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const memberSince = profileUser.createdAt
    ? new Date(profileUser.createdAt).toLocaleDateString("en-IN", { month: "long", year: "numeric" })
    : "Unknown";

  return (
    <div className="min-vh-100" style={{ background: "#f8eded" }}>
      {/* Top bar */}
      <nav className="navbar bg-dark navbar-dark px-3 px-md-5">
        <a href="/" className="navbar-brand fw-bold fs-4">Vokentra</a>
        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-outline-light btn-sm rounded-pill px-3"
            onClick={() => navigate("/interview/welcome")}
          >
            Start interview
          </button>
          <button className="btn btn-light btn-sm rounded-pill px-3" onClick={onLogout}>Log out</button>
        </div>
      </nav>

      <div className="container py-4 py-md-5">
        <h1 className="fw-bold mb-4">My profile</h1>

        <div className="row g-4">
          {/* Left sidebar: identity + personal details and preferences */}
          <div className="col-lg-4">
            <div className="card border-0 rounded-4 shadow-sm text-center p-4 mb-4">
              <div className="mx-auto mb-3">
                {profileUser.profileImage ? (
                  <img
                    src={profileUser.profileImage}
                    alt={`${profileUser.name} profile`}
                    className="rounded-circle object-fit-cover border border-3 border-primary"
                    width="120"
                    height="120"
                  />
                ) : (
                  <div
                    className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold fs-1 mx-auto"
                    style={{ width: 120, height: 120 }}
                    aria-label={`${profileUser.name} initials`}
                  >
                    {initials}
                  </div>
                )}
              </div>

              <h2 className="h4 fw-bold mb-1">{profileUser.name}</h2>
              <p className="text-secondary mb-3">{profileUser.email}</p>

              <div className="d-flex justify-content-center gap-2 flex-wrap mb-3">
                <span className="badge rounded-pill text-bg-dark px-3 py-2">{profileUser.experience}</span>
                <span className="badge rounded-pill px-3 py-2 text-white" style={{ background: "#8b4fe0" }}>
                  {profileUser.preferredLanguage}
                </span>
              </div>

              <p className="small text-secondary mb-0">Member since {memberSince}</p>
            </div>

            <form className="card border-0 rounded-4 shadow-sm p-4" onSubmit={handlePreferencesSave}>
              <h2 className="h5 fw-bold mb-3">Personal details and preferences</h2>
              <div className="row g-3">
                <div className="col-12"><span className="text-secondary small">Full name</span><div className="fw-semibold">{profileUser.name}</div></div>
                <div className="col-12"><span className="text-secondary small">Email</span><div className="fw-semibold text-break">{profileUser.email}</div></div>
                <div className="col-12"><span className="text-secondary small">Experience</span><div className="fw-semibold">{profileUser.experience}</div></div>
                <div className="col-12">
                  <label htmlFor="preferredLanguage" className="form-label text-secondary small">Interview language</label>
                  <select
                    id="preferredLanguage"
                    name="preferredLanguage"
                    className="form-select rounded-4"
                    value={preferences.preferredLanguage}
                    onChange={handlePreferencesChange}
                  >
                    <option value="English">English</option>
                    <option value="Hindi">Hindi</option>
                  </select>
                </div>
                <div className="col-12">
                  <label htmlFor="preferredDepartment" className="form-label text-secondary small">Preferred interview department</label>
                  <select
                    id="preferredDepartment"
                    name="preferredDepartment"
                    className="form-select rounded-4"
                    value={preferences.preferredDepartment}
                    onChange={handlePreferencesChange}
                    disabled={departmentsLoading || departments.length === 0}
                  >
                    <option value="">Select a department</option>
                    {departments.map((department) => (
                      <option key={department._id} value={department._id}>{department.departmentName}</option>
                    ))}
                  </select>
                  {departmentError && <div className="form-text text-danger">{departmentError}</div>}
                </div>
              </div>
              {preferencesError && <div className="alert alert-danger rounded-4 mt-3 mb-0" role="alert">{preferencesError}</div>}
              {preferencesSaved && <div className="alert alert-success rounded-4 mt-3 mb-0" role="status">Preferences saved.</div>}
              <button type="submit" className="btn btn-primary rounded-pill px-4 mt-3 align-self-start" disabled={savingPreferences || departmentsLoading}>
                {savingPreferences ? "Saving…" : "Save preferences"}
              </button>
            </form>
          </div>

          {/* Right column */}
          <div className="col-lg-8">
            <div className="row g-3 mb-4">
              {stats.map((s) => (
                <div className="col-12 col-sm-6 col-xl-4" key={s.label}>
                  <div className="card border-0 rounded-4 shadow-sm p-3">
                    <div className="display-6 fw-bold text-primary">{s.value}</div>
                    <div className="text-secondary small">{s.label}</div>
                  </div>
                </div>
              ))}
            </div>

            <section className="card border-0 rounded-4 shadow-sm p-4">
              <h2 className="h5 fw-bold mb-3">Interview history</h2>
              {error && <div className="alert alert-danger rounded-4" role="alert">{error}</div>}
              {loading && <p className="text-secondary mb-0" role="status">Loading your interviews…</p>}
              {!loading && !error && interviews.length === 0 && (
                <p className="text-secondary mb-0">You have not taken any interviews yet.</p>
              )}
              {!loading && !error && interviews.length > 0 && (
                <div className="d-grid gap-3">
                  {interviews.map((interview) => (
                    <article className="border rounded-4 p-3" key={interview._id}>
                      <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap">
                        <div>
                          <h3 className="h6 fw-bold mb-1">{interview.departmentId?.departmentName || "Department unavailable"}</h3>
                          <p className="text-secondary mb-1">{interview.roleName}</p>
                          <small className="text-secondary">{formatDate(interview.startedAt || interview.createdAt)}</small>
                        </div>
                        <span className="badge text-bg-primary">{interview.status}</span>
                      </div>
                      {interview.resultSummary && (
                        <div className="mt-3">
                          <div className="row g-2 mb-3">
                            <div className="col-6 col-md-3">
                              <div className="bg-light rounded-3 p-2 text-center">
                                <div className="fw-bold text-success">{interview.resultSummary.correctQuestions || 0}</div>
                                <small className="text-secondary">Correct</small>
                              </div>
                            </div>
                            <div className="col-6 col-md-3">
                              <div className="bg-light rounded-3 p-2 text-center">
                                <div className="fw-bold text-danger">{interview.resultSummary.missedQuestions}</div>
                                <small className="text-secondary">Missed</small>
                              </div>
                            </div>
                            <div className="col-6 col-md-3">
                              <div className="bg-light rounded-3 p-2 text-center">
                                <div className="fw-bold text-primary">{interview.resultSummary.score}%</div>
                                <small className="text-secondary">AI score</small>
                              </div>
                            </div>
                            <div className="col-6 col-md-3">
                              <div className="bg-light rounded-3 p-2 text-center">
                                <div className="fw-bold">{interview.resultSummary.totalQuestions}</div>
                                <small className="text-secondary">Total</small>
                              </div>
                            </div>
                          </div>
                          {interview.resultSummary.overallFeedback && (
                            <p className="small mb-2"><strong>Feedback:</strong> {interview.resultSummary.overallFeedback}</p>
                          )}
                          {interview.resultSummary.suggestions?.length > 0 && (
                            <div className="small">
                              <strong>Suggestions:</strong>
                              <ul className="mb-0 mt-1">
                                {interview.resultSummary.suggestions.map((suggestion, index) => (
                                  <li key={`${suggestion}-${index}`}>{suggestion}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {interview.resultSummary.questionAnswers?.length > 0 && (
                            <div className="mt-4">
                              <h3 className="h6 fw-bold mb-3">Questions, answers & AI suggestions</h3>
                              <div className="d-grid gap-3">
                                {interview.resultSummary.questionAnswers.map((item) => (
                                  <article className="border rounded-4 p-3" key={item.questionNumber}>
                                    <div className="d-flex justify-content-between align-items-start gap-2">
                                      <h4 className="h6 fw-bold mb-2">
                                        {item.questionNumber}. {item.question}
                                      </h4>
                                      {item.answer ? (
                                        <span className={`badge ${item.score >= 70 ? "text-bg-success" : "text-bg-warning"}`}>
                                          {item.score ?? 0}%
                                        </span>
                                      ) : (
                                        <span className="badge text-bg-danger">Missed</span>
                                      )}
                                    </div>

                                    {item.answer ? (
                                      <>
                                        <p className="small mb-2">
                                          <strong>Your answer:</strong> {item.answer}
                                        </p>
                                        {item.aiFeedback && (
                                          <p className="small mb-2">
                                            <strong>AI feedback:</strong> {item.aiFeedback}
                                          </p>
                                        )}
                                        {item.idealAnswer && (
                                          <p className="small text-secondary mb-0">
                                            <strong>Suggested answer:</strong> {item.idealAnswer}
                                          </p>
                                        )}
                                      </>
                                    ) : (
                                      <p className="small text-danger mb-0">
                                        This question was generated but no answer was saved.
                                      </p>
                                    )}
                                  </article>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
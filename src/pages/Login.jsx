import { useState } from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import { useNavigate } from "react-router-dom";
import { loginUser } from "../services/authApi";

export default function VokentraLoginBootstrap() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const validate = () => {
    const e = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Enter a valid email";
    if (!form.password) e.password = "Enter your password";
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    setLoading(true);
    try {
      await loginUser(form);
      navigate("/interview/welcome", { replace: true });
    } catch (err) {
      setErrors({ form: err?.message || "Incorrect email or password" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-fluid min-vh-100">
      <div className="row min-vh-100">
        {/* Left dark panel */}
        <aside className="col-lg-5 bg-dark text-white d-none d-lg-flex flex-column justify-content-between p-5">
          <a href="/" className="fs-3 fw-bold text-white text-decoration-none">Vokentra</a>

          <div>
            <h2 className="display-5 fw-bold">Welcome back. Ready for another round?</h2>
            <p className="text-white-50 mt-3 fs-5">
              Pick up where you left off and see how much your score has improved.
            </p>
          </div>

          <div className="bg-white text-dark rounded-4 p-3 d-flex align-items-center gap-3 col-9">
            <span className="display-6 fw-bold text-primary">78%</span>
            <small className="text-secondary">
              Your last interview score.<br />Try again to beat it.
            </small>
          </div>
        </aside>

        {/* Right form */}
        <main
          className="col-lg-7 d-flex align-items-center justify-content-center p-4 p-md-5"
          style={{ background: "#f8eded" }}
        >
          <form onSubmit={handleSubmit} noValidate className="w-100" style={{ maxWidth: 420 }}>
            <a href="/" className="d-lg-none fs-4 fw-bold text-dark text-decoration-none d-block mb-4">
              Vokentra
            </a>

            <h1 className="fw-bold">Log in</h1>
            <p className="text-secondary mb-4">Enter your details to continue.</p>

            {errors.form && (
              <div className="alert alert-danger rounded-4" role="alert">{errors.form}</div>
            )}

            <div className="mb-3">
              <label htmlFor="email" className="form-label fw-semibold">Email</label>
              <input
                id="email"
                type="email"
                className={"form-control form-control-lg rounded-4" + (errors.email ? " is-invalid" : "")}
                placeholder="you@example.com"
                autoComplete="email"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
              />
              {errors.email && <div className="invalid-feedback">{errors.email}</div>}
            </div>

            <div className="mb-4">
              <div className="d-flex justify-content-between align-items-baseline">
                <label htmlFor="password" className="form-label fw-semibold">Password</label>
                <a href="/forgot-password" className="small fw-semibold text-decoration-none">
                  Forgot password?
                </a>
              </div>
              <div className="input-group has-validation">
                <input
                  id="password"
                  type={show ? "text" : "password"}
                  className={"form-control form-control-lg rounded-start-4" + (errors.password ? " is-invalid" : "")}
                  placeholder="Your password"
                  autoComplete="current-password"
                  value={form.password}
                  onChange={(e) => set("password", e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-outline-secondary rounded-end-4"
                  onClick={() => setShow((s) => !s)}
                  aria-label={show ? "Hide password" : "Show password"}
                >
                  {show ? "Hide" : "Show"}
                </button>
                {errors.password && <div className="invalid-feedback">{errors.password}</div>}
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg w-100 rounded-pill fw-bold" disabled={loading}>
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
                  Logging in…
                </>
              ) : (
                "Log in"
              )}
            </button>

            <p className="text-center text-secondary mt-4 mb-0">
              New to Vokentra?{" "}
              <a href="/register" className="fw-bold text-decoration-none">Create account</a>
            </p>
          </form>
        </main>
      </div>
    </div>
  );
}
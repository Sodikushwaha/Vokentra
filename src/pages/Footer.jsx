import "bootstrap/dist/css/bootstrap.min.css";
import { Link } from "react-router-dom";

const columns = [
  {
    title: "Product",
    links: [
      { label: "Start interview", to: "/interview/welcome" },
      { label: "Interview history", to: "/profile" },
      { label: "How it works", to: "/#how" },
      { label: "Features", to: "/#features" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Create account", to: "/register" },
      { label: "Log in", to: "/login" },
      { label: "My profile", to: "/profile" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Help center", to: "/help" },
      { label: "Contact us", to: "/contact" },
      { label: "Privacy policy", to: "/privacy" },
      { label: "Terms of use", to: "/terms" },
    ],
  },
];

const socials = [
  { label: "LinkedIn", href: "https://www.linkedin.com" },
  { label: "Instagram", href: "https://www.instagram.com" },
  { label: "X", href: "https://x.com" },
  { label: "YouTube", href: "https://www.youtube.com" },
];

export default function Footer() {
  return (
    <footer className="vokentra-footer text-white pt-5">
      <div className="container">
        {/* Call to action strip */}
        <div className="row align-items-center g-3 pb-5 border-bottom border-secondary">
          <div className="col-lg-8">
            <h2 className="fw-bold mb-1">Your next interview starts with practice.</h2>
            <p className="text-white-50 mb-0">Take a mock interview with our AI interviewer and see your score in minutes.</p>
          </div>
          <div className="col-lg-4 text-lg-end">
            <Link to="/interview/welcome" className="btn btn-primary btn-lg rounded-pill fw-bold px-4">
              Start interview
            </Link>
          </div>
        </div>

        {/* Main links */}
        <div className="row g-4 py-5">
          <div className="col-lg-4">
            <Link to="/" className="fs-3 fw-bold text-white text-decoration-none">Vokentra</Link>
            <p className="text-white-50 mt-3 mb-4 pe-lg-5">
              AI-powered mock interviews that score your answers and tell you exactly what to improve, in English or Hindi.
            </p>
            <ul className="list-unstyled d-flex flex-wrap gap-2 mb-0">
              {socials.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-outline-light btn-sm rounded-pill px-3"
                    aria-label={`Vokentra on ${s.label}`}
                  >
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {columns.map((col) => (
            <nav className="col-6 col-md-4 col-lg-2" key={col.title} aria-label={col.title}>
              <h3 className="h6 fw-bold text-uppercase mb-3">{col.title}</h3>
              <ul className="list-unstyled mb-0">
                {col.links.map((l) => (
                  <li className="mb-2" key={l.label}>
                    <Link to={l.to} className="link-light link-opacity-75 link-opacity-100-hover text-decoration-none">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="d-flex flex-column flex-md-row justify-content-between gap-2 py-4 border-top border-secondary small text-white-50">
          <span>© {new Date().getFullYear()} Vokentra. All rights reserved.</span>
          <span>Made to help you get hired.</span>
        </div>
      </div>
    </footer>
  );
}
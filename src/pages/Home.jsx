import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAuth } from "../utils/auth";

const css = `
:root{--ink:#232323;--blush:#f8eded;--blue:#1f6bf2;--violet:#8b4fe0;--mute:#6b6465;--line:#e8d9da}
*{box-sizing:border-box;margin:0}
.vk{font-family:'DM Sans',sans-serif;background:var(--blush);color:var(--ink);line-height:1.6}
.vk h1,.vk h2,.vk h3,.vk .logo{font-family:'Bricolage Grotesque',sans-serif;line-height:1.1;letter-spacing:-.02em}
.vk a{color:inherit;text-decoration:none}
.vk :focus-visible{outline:3px solid var(--blue);outline-offset:3px}
.wrap{max-width:1120px;margin:0 auto;padding:0 24px}
nav{display:flex;align-items:center;justify-content:space-between;padding:20px 0}
.logo{font-size:26px;font-weight:800}
.links{display:flex;gap:28px;align-items:center;font-size:15px}
.account{display:inline-flex;align-items:center;gap:9px}
.account-name{max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.account-icon{display:grid;place-items:center;width:22px;height:22px;border:1.5px solid currentColor;border-radius:50%}
.account-icon svg{width:17px;height:17px}
.btn{display:inline-block;border-radius:999px;padding:12px 24px;font-weight:700;font-size:15px;border:0;cursor:pointer;transition:transform .15s}
.btn:hover{transform:translateY(-2px)}
.btn.blue{background:var(--blue);color:#fff}
.btn.dark{background:var(--ink);color:#fff}
.btn.ghost{background:transparent;border:2px solid var(--ink)}
.hero{display:grid;grid-template-columns:1.05fr 1fr;gap:56px;align-items:center;padding:64px 0 96px}
.hero h1{font-size:clamp(40px,6vw,72px);font-weight:800}
.hero p{font-size:19px;color:var(--mute);margin:24px 0 32px;max-width:480px}
.cta{display:flex;gap:12px;flex-wrap:wrap}
.panel{background:var(--ink);color:#fff;border-radius:28px;padding:28px;box-shadow:0 30px 60px -20px rgba(35,35,35,.45)}
.q{font-size:14px;color:#b9b2b3;margin-bottom:6px}
.qt{font-family:'Bricolage Grotesque',sans-serif;font-size:21px;font-weight:700;margin-bottom:22px}
.rec{display:inline-flex;gap:8px;align-items:center;font-size:13px;background:#333;padding:6px 12px;border-radius:999px;margin-bottom:18px}
.dot{width:9px;height:9px;border-radius:50%;background:#ff3b30}
.score{display:flex;gap:24px;align-items:center;background:#fff;color:var(--ink);border-radius:20px;padding:20px}
.ring{position:relative;width:128px;height:128px;flex:none}
.ring b{position:absolute;inset:0;display:grid;place-items:center;font-family:'Bricolage Grotesque',sans-serif;font-size:34px;color:var(--blue)}
.bars{flex:1;display:grid;gap:9px;font-size:13px}
.bar{display:grid;grid-template-columns:96px 1fr 34px;gap:8px;align-items:center}
.bar i{display:block;height:8px;border-radius:8px;background:#eee;overflow:hidden}
.bar i span{display:block;height:100%;border-radius:8px;transition:width 1.4s ease}
.tip{margin-top:14px;font-size:14px;color:#d8d2d3}
section{padding:80px 0}
section h2{font-size:clamp(30px,4vw,46px);font-weight:800;max-width:640px}
.sub{color:var(--mute);margin-top:14px;max-width:560px;font-size:17px}
.steps{display:grid;grid-template-columns:repeat(4,1fr);gap:20px;margin-top:48px}
.step{border-top:3px solid var(--ink);padding-top:18px}
.step span{font-family:'Bricolage Grotesque',sans-serif;font-weight:800;color:var(--blue);font-size:15px}
.step h3{font-size:21px;margin:8px 0}
.step p{font-size:15px;color:var(--mute)}
.band{background:#fff}
.feat{display:grid;grid-template-columns:1fr 1fr;gap:56px;align-items:center}
.feat+.feat{margin-top:80px}
.feat.flip .copy{order:2}
.feat h3{font-size:32px;font-weight:800}
.feat p{color:var(--mute);margin-top:14px;font-size:17px}
.feat ul{margin-top:18px;padding-left:20px;display:grid;gap:8px}
.card{background:var(--blush);border-radius:24px;padding:28px;min-height:260px}
.ins{display:grid;gap:16px;font-size:15px}
.ins div{background:#fff;border-radius:16px;padding:14px 16px}
.ins strong{display:block;margin-bottom:2px}
.pills{display:flex;flex-wrap:wrap;gap:10px}
.pills span{background:#fff;border-radius:999px;padding:10px 18px;font-weight:500;font-size:15px}
.pills span:nth-child(3n+1){background:var(--ink);color:#fff}
.pills span:nth-child(3n+2){background:var(--violet);color:#fff}
.final{background:var(--ink);color:#fff;border-radius:32px;padding:64px 32px;text-align:center;margin-bottom:64px}
.final h2{margin:0 auto}
.final p{color:#b9b2b3;margin:16px 0 28px}
@media(max-width:860px){
 .hero,.feat{grid-template-columns:1fr}.feat.flip .copy{order:0}
 .steps{grid-template-columns:1fr 1fr}.links a:not(.btn){display:none}
 .score{flex-direction:column;align-items:stretch}.ring{margin:0 auto}
}
@media(max-width:520px){.steps{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){.bar i span,.btn{transition:none}}
`;

const metrics = [
  ["Technical", 82, "#00c2d1"],
  ["Clarity", 71, "#f5b400"],
  ["Emotion", 68, "#8b4fe0"],
  ["Communication", 79, "#1f6bf2"],
  ["Confidence", 85, "#0f7a5c"],
];

const steps = [
  ["Pick a role", "Choose the job you're applying for, like UI/UX designer or data analyst."],
  ["Take a mock interview", "Answer questions on video with an AI interviewer that follows up."],
  ["See your score", "Get a score out of 100 with a breakdown by skill."],
  ["Practice what's weak", "Work on the exact areas that cost you points, then try again."],
];

function Ring({ value }) {
  const r = 56, c = 2 * Math.PI * r;
  const [on, setOn] = useState(false);
  useEffect(() => { const t = setTimeout(() => setOn(true), 300); return () => clearTimeout(t); }, []);
  return (
    <div className="ring" role="img" aria-label={`Interview score ${value} percent`}>
      <svg viewBox="0 0 128 128" width="128" height="128">
        <circle cx="64" cy="64" r={r} fill="none" stroke="#e6eefc" strokeWidth="10" />
        <circle cx="64" cy="64" r={r} fill="none" stroke="#1f6bf2" strokeWidth="10" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={on ? c * (1 - value / 100) : c}
          transform="rotate(-90 64 64)" style={{ transition: "stroke-dashoffset 1.6s ease" }} />
      </svg>
      <b>{value}%</b>
    </div>
  );
}

export default function VokentraLanding() {
  const navigate = useNavigate();
  const auth = getAuth();
  const [on, setOn] = useState(false);
  useEffect(() => { const t = setTimeout(() => setOn(true), 300); return () => clearTimeout(t); }, []);
  const handleStartInterview = () => navigate(auth ? "/interview/welcome" : "/login");

  return (
    <div className="vk">
      <style>{css}</style>
      <div className="wrap">
        <nav>
          <a href="#top" className="logo">Vokentra</a>
          <div className="links">
            <a href="#how">How it works</a>
            <a href="#features">Features</a>
            <button type="button" className={`btn dark${auth ? " account" : ""}`} onClick={handleStartInterview}>
              {auth ? (
                <>
                  <span className="account-name">{auth.user.name}</span>
                  <span className="account-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <circle cx="12" cy="8" r="3.2" />
                      <path d="M5.5 20c.7-3.1 3.1-5 6.5-5s5.8 1.9 6.5 5" />
                    </svg>
                  </span>
                </>
              ) : "Get Started"}
            </button>
          </div>
        </nav>

        <header className="hero" id="top">
          <div>
            <h1>Practice the interview before it counts.</h1>
            <p>Vokentra runs mock video interviews with an AI interviewer, scores your answers, and tells you exactly what to fix before the real one.</p>
            <div className="cta">
              <button type="button" className="btn blue" onClick={handleStartInterview}>Try a free interview</button>
              <a href="#how" className="btn ghost">See how it works</a>
            </div>
          </div>

          <div className="panel" aria-label="Product preview">
            <div className="rec"><span className="dot" /> Recording · Interview for UI/UX designer</div>
            <div className="q">Question 4 of 8</div>
            <div className="qt">Tell me about a time you disagreed with a stakeholder.</div>
            <div className="score">
              <Ring value={78} />
              <div className="bars">
                {metrics.map(([n, v, col]) => (
                  <div className="bar" key={n}>
                    <span>{n}</span>
                    <i><span style={{ width: on ? v + "%" : "0%", background: col }} /></i>
                    <span>{v}</span>
                  </div>
                ))}
              </div>
            </div>
            <p className="tip">Good, mostly ready. Your answers get clearer when you use the STAR method.</p>
          </div>
        </header>
      </div>

      <section id="how">
        <div className="wrap">
          <h2>From first answer to job-ready in four steps</h2>
          <p className="sub">Each session builds on the last, so you can see your score go up.</p>
          <div className="steps">
            {steps.map(([t, d], i) => (
              <div className="step" key={t}>
                <span>Step {i + 1}</span>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="band" id="features">
        <div className="wrap">
          <div className="feat">
            <div className="copy">
              <h3>Know where you lose points</h3>
              <p>One number is not enough. Vokentra splits your result into the skills interviewers actually judge.</p>
              <ul>
                <li>Scores for technical depth, clarity, emotion, communication and confidence</li>
                <li>Compare any session with your previous ones</li>
                <li>Review the recording next to your score</li>
              </ul>
            </div>
            <div className="card">
              <div className="bars" style={{ gap: 14 }}>
                {metrics.map(([n, v, col]) => (
                  <div className="bar" key={n}>
                    <span>{n}</span>
                    <i><span style={{ width: v + "%", background: col }} /></i>
                    <span>{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="feat flip">
            <div className="copy">
              <h3>Feedback you can act on today</h3>
              <p>After every interview you get a short list of what went well, what slipped, and what to practice next.</p>
            </div>
            <div className="card ins">
              <div><strong>Strength</strong>You stayed confident during technical questions.</div>
              <div><strong>Improve</strong>Confidence dropped a little on behavioral questions.</div>
              <div><strong>Next step</strong>Answer behavioral questions using the STAR method.</div>
            </div>
          </div>

          <div className="feat">
            <div className="copy">
              <h3>Practice for the role you want</h3>
              <p>Question sets are built around the job, so your practice matches what you'll be asked.</p>
            </div>
            <div className="card">
              <div className="pills">
                {["UI/UX designer", "Product manager", "Frontend developer", "Data analyst", "Marketing lead", "Customer success", "HR generalist"].map((r) => <span key={r}>{r}</span>)}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="start">
        <div className="wrap">
          <div className="final">
            <h2>Your next interview starts with practice.</h2>
            <p>Take your first mock interview free. No card needed.</p>
            <button type="button" className="btn blue" onClick={handleStartInterview}>Start your free interview</button>
          </div>
        </div>
      </section>
    </div>
  );
}
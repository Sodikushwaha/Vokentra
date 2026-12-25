import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { registerUser } from "../services/authApi";

const css = `

:root{--ink:#232323;--blush:#f8eded;--blue:#1f6bf2;--violet:#8b4fe0;--mute:#6b6465;--line:#e3d3d4;--err:#d92d20}
*{box-sizing:border-box;margin:0}
.rg{font-family:'DM Sans',sans-serif;color:var(--ink);min-height:100vh;display:grid;grid-template-columns:1fr 1.15fr;background:var(--blush)}
.rg h1,.rg h2,.rg .logo{font-family:'Bricolage Grotesque',sans-serif;letter-spacing:-.02em;line-height:1.1}
.rg :focus-visible{outline:3px solid var(--blue);outline-offset:2px}
.side{background:var(--ink);color:#fff;padding:40px 48px;display:flex;flex-direction:column;justify-content:space-between;gap:40px}
.logo{font-size:26px;font-weight:800;color:#fff;text-decoration:none}
.side h2{font-size:clamp(30px,3.4vw,44px);font-weight:800;max-width:420px}
.side p{color:#b9b2b3;margin-top:14px;max-width:380px}
.mini{background:#fff;color:var(--ink);border-radius:20px;padding:18px 20px;display:flex;gap:18px;align-items:center;max-width:380px}
.mini .n{font-family:'Bricolage Grotesque',sans-serif;font-size:38px;font-weight:800;color:var(--blue)}
.mini small{display:block;color:var(--mute);font-size:13px;line-height:1.4}
.main{display:grid;place-items:center;padding:40px 24px}
.box{width:100%;max-width:460px}
.box h1{font-size:34px;font-weight:800}
.box>p{color:var(--mute);margin:8px 0 26px}
.avatar{display:flex;align-items:center;gap:16px;margin-bottom:22px}
.av{width:68px;height:68px;border-radius:50%;background:#fff;border:2px dashed var(--line);display:grid;place-items:center;overflow:hidden;color:var(--mute);font-size:24px;flex:none}
.av img{width:100%;height:100%;object-fit:cover}
.upl{font-size:14px;font-weight:700;color:var(--blue);cursor:pointer}
.upl input{position:absolute;opacity:0;width:0;height:0}
.upl:focus-within{outline:3px solid var(--blue);outline-offset:3px;border-radius:4px}
.hint{font-size:13px;color:var(--mute)}
.f{margin-bottom:18px}
.f>label,.f>span.l{display:block;font-size:14px;font-weight:700;margin-bottom:6px}
.inp{position:relative}
.inp input{width:100%;font:inherit;padding:13px 16px;border-radius:14px;border:1.5px solid var(--line);background:#fff;color:var(--ink)}
.inp input:focus{border-color:var(--blue);outline:none;box-shadow:0 0 0 3px rgba(31,107,242,.18)}
.inp.bad input{border-color:var(--err)}
.show{position:absolute;right:10px;top:50%;transform:translateY(-50%);background:none;border:0;font:inherit;font-size:13px;font-weight:700;color:var(--mute);cursor:pointer;padding:6px}
.msg{color:var(--err);font-size:13px;margin-top:5px}
.seg{display:grid;grid-template-columns:1fr 1fr;background:#fff;border:1.5px solid var(--line);border-radius:14px;padding:4px;gap:4px}
.seg button{font:inherit;font-weight:500;border:0;background:none;border-radius:10px;padding:10px;cursor:pointer;color:var(--mute)}
.seg button[aria-pressed="true"]{background:var(--ink);color:#fff;font-weight:700}
.row{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.submit{width:100%;margin-top:6px;padding:15px;border:0;border-radius:999px;background:var(--blue);color:#fff;font:inherit;font-weight:700;font-size:16px;cursor:pointer;transition:transform .15s}
.submit:hover{transform:translateY(-2px)}
.submit:disabled{opacity:.6;cursor:not-allowed;transform:none}
.foot{text-align:center;margin-top:22px;color:var(--mute);font-size:15px}
.foot a{color:var(--violet);font-weight:700;text-decoration:none}
.ok{background:#e8f6ee;color:#0f7a5c;border-radius:14px;padding:14px 16px;margin-bottom:18px;font-weight:500}
@media(max-width:860px){.rg{grid-template-columns:1fr}.side{padding:28px 24px;gap:20px}.mini{display:none}}
@media(max-width:480px){.row{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){.submit{transition:none}}
`;

function Field({ id, label, type = "text", placeholder, autoComplete, children, form, errors, setField }) {
  return (
    <div className="f">
      <label htmlFor={id}>{label}</label>
      <div className={"inp" + (errors[id] ? " bad" : "")}>
        <input
          id={id}
          type={type}
          value={form[id]}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={!!errors[id]}
          onChange={(e) => setField(id, e.target.value)}
        />
        {children}
      </div>
      {errors[id] && <div className="msg" role="alert">{errors[id]}</div>}
    </div>
  );
}

export default function VokentraRegister() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "", email: "", password: "", confirm: "",
    experience: "Fresher", preferredLanguage: "English",
  });
  const [image, setImage] = useState("");
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const pickImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setErrors((current) => ({ ...current, image: "Use a JPG, PNG or WEBP image" }));
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setErrors((current) => ({ ...current, image: "Image must be smaller than 3 MB" }));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setImage(typeof reader.result === "string" ? reader.result : "");
      setErrors((current) => ({ ...current, image: undefined }));
    };
    reader.readAsDataURL(file);
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Enter your name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Enter a valid email";
    if (form.password.length < 6) e.password = "Use at least 6 characters";
    if (form.confirm !== form.password) e.confirm = "Passwords don't match";
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    setLoading(true);
    const payload = {
      name: form.name,
      email: form.email,
      password: form.password,
      experience: form.experience,
      preferredLanguage: form.preferredLanguage,
      profileImage: image,
    };
    try {
      await registerUser(payload);
      navigate("/login", { replace: true });
    } catch (err) {
      setErrors({ email: err?.message || "Could not create account" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rg">
      <style>{css}</style>

      <aside className="side">
        <a href="/" className="logo">Vokentra</a>
        <div>
          <h2>Create your account and take your first mock interview.</h2>
          <p>Practice with an AI interviewer, see your score, and know what to fix before the real one.</p>
        </div>
        <div className="mini">
          <span className="n">78%</span>
          <small>Average score after a first interview.<br />Most people improve with each session.</small>
        </div>
      </aside>

      <main className="main">
        <form className="box" onSubmit={handleSubmit} noValidate>
          <h1>Create account</h1>
          <p>It takes less than a minute.</p>

          <div className="avatar">
            <div className="av">{image ? <img src={image} alt="Profile preview" /> : "＋"}</div>
            <div>
              <label className="upl">
                Upload photo
                <input type="file" accept="image/*" onChange={pickImage} />
              </label>
              <div className="hint">Optional. JPG, PNG or WEBP.</div>
              {errors.image && <div className="msg" role="alert">{errors.image}</div>}
            </div>
          </div>

          <Field id="name" label="Full name" placeholder="Yelena Sharma" autoComplete="name" form={form} errors={errors} setField={set} />
          <Field id="email" label="Email" type="email" placeholder="you@example.com" autoComplete="email" form={form} errors={errors} setField={set} />

          <div className="row">
            <Field id="password" label="Password" type={show ? "text" : "password"} placeholder="Min. 6 characters" autoComplete="new-password" form={form} errors={errors} setField={set}>
              <button type="button" className="show" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}>
                {show ? "Hide" : "Show"}
              </button>
            </Field>
            <Field id="confirm" label="Confirm password" type={show ? "text" : "password"} placeholder="Repeat password" autoComplete="new-password" form={form} errors={errors} setField={set} />
          </div>

          <div className="f">
            <span className="l" id="exp">Experience</span>
            <div className="seg" role="group" aria-labelledby="exp">
              {["Fresher", "Experienced"].map((v) => (
                <button type="button" key={v} aria-pressed={form.experience === v} onClick={() => set("experience", v)}>{v}</button>
              ))}
            </div>
          </div>

          <div className="f">
            <span className="l" id="lang">Interview language</span>
            <div className="seg" role="group" aria-labelledby="lang">
              {["English", "Hindi"].map((v) => (
                <button type="button" key={v} aria-pressed={form.preferredLanguage === v} onClick={() => set("preferredLanguage", v)}>{v}</button>
              ))}
            </div>
          </div>

          <button className="submit" type="submit" disabled={loading}>
            {loading ? "Creating account…" : "Create account"}
          </button>

          <p className="foot">Already have an account? <a href="/login">Log in</a></p>
        </form>
      </main>
    </div>
  );
}
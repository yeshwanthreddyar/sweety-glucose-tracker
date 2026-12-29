import React, { useState } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { Drop, Waves } from "../common/Art";
import { authenticate } from "../service";
export default function Auth({ login, notify, open }) {
  const [register, toggle] = useState(false),
    [show, reveal] = useState(false),
    [error, fail] = useState(""),
    [busy, set] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    if (!e.target.checkValidity() || (register && !data.name.trim()))
      return fail(
        register && !data.name.trim()
          ? "Please enter your name."
          : !e.target.email.validity.valid
            ? "Please enter a valid email address."
            : "Please enter at least 8 password characters.",
      );
    set(true);
    try {
      login(await authenticate(register, data));
      notify(register ? "Account created" : "Signed in");
    } catch (err) {
      fail(err.message);
      notify(err.message, true);
      set(false);
    }
  }
  return (
    <main className="auth glass">
      <section>
        <Waves />
        <div className="floating">
          <Drop size={130} />
        </div>
        <h1>
          Your glucose log,
          <br />
          one day at a time.
        </h1>
        <p>Track your readings and see your monthly trends.</p>
      </section>
      <form onSubmit={submit} noValidate onChange={() => fail("")}>
        <h2>{register ? "Create your account" : "Welcome back"}</h2>
        <p className="mt-2 mb-7">
          {register
            ? "Start your personal glucose log."
            : "Sign in to your Sweety account."}
        </p>
        {register && (
          <label>
            Name
            <input name="name" autoComplete="name" required />
          </label>
        )}
        <label>
          Email
          <input
            name="email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </label>
        <div className="relative">
          <label>
            Password
            <input
              name="password"
              type={show ? "text" : "password"}
              minLength={8}
              required
              placeholder="At least 8 characters"
              autoComplete={register ? "new-password" : "current-password"}
            />
          </label>
          <button
            type="button"
            aria-label={show ? "Hide password" : "Show password"}
            className="icon eye"
            onClick={() => reveal(!show)}
          >
            {show ? <EyeOff /> : <Eye />}
          </button>
        </div>
        {!register && (
          <button
            type="button"
            className="link mt-3 text-sm"
            onClick={() => open("forgot")}
          >
            Forgot password?
          </button>
        )}
        <div role="alert">{error}</div>
        <button className="primary w-full mt-6" disabled={busy}>
          {busy ? "Please wait…" : register ? "Create account" : "Sign in"}
          <ArrowRight />
        </button>
        <div className="text-center mt-6 text-sm">
          {register ? "Already registered?" : "New to Sweety?"}{" "}
          <button
            type="button"
            disabled={busy}
            className="link"
            onClick={() => {
              toggle(!register);
              fail("");
              reveal(false);
            }}
          >
            {register ? "Sign in" : "Create account"}
          </button>
        </div>
      </form>
    </main>
  );
}

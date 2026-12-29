import React, { useState } from "react";
import { passwordAction } from "../service";
export default function Password({ action, token, done, notify }) {
  const [error, fail] = useState(""),
    [busy, set] = useState(false);
  const title = {
    forgot: "Forgot password",
    change: "Change password",
    reset: "Reset password",
  }[action];
  async function submit(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target));
    if (token) body.token = token;
    set(true);
    try {
      await passwordAction(action, body);
      done(true);
      notify(
        action === "forgot"
          ? "If registered, a link was generated. In development check the API console."
          : "Password updated",
      );
    } catch (err) {
      fail(err.message);
      notify(err.message, true);
      set(false);
    }
  }
  return (
    <main className="glass mx-auto my-10 p-7 max-w-md w-[92%]">
      <form onSubmit={submit}>
        <h2>{title}</h2>
        {action === "forgot" ? (
          <label>
            Email
            <input required type="email" name="email" autoComplete="email" />
          </label>
        ) : (
          <>
            {action === "change" && (
              <label>
                Current password
                <input
                  name="currentPassword"
                  type="password"
                  autoComplete="current-password"
                  required
                />
              </label>
            )}
            <label>
              New password
              <input
                type="password"
                name="password"
                minLength={8}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                required
              />
            </label>
          </>
        )}
        <div role="alert">{error}</div>
        <div className="row mt-6">
          <button type="button" onClick={() => done(false)}>
            Cancel
          </button>
          <button className="primary" disabled={busy}>
            {action === "forgot" ? "Request reset link" : title}
          </button>
        </div>
      </form>
    </main>
  );
}

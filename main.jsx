import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Droplet,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  ListChecks,
  Plus,
  LogOut,
  Pencil,
  Trash2,
  X,
  Sunrise,
  Coffee,
  Sun,
  Moon,
  HeartPulse,
} from "lucide-react";
import { iso, slots, validate } from "./domain";
import "./style.css";

async function api(path, body, method = body ? "POST" : "GET") {
  const r = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw Error(await r.text());
  return r.json();
}
const brand = (
  <strong className="brand">
    <Droplet fill="currentColor" />
    Sweety
  </strong>
);
function Auth({ login }) {
  const [signup, set] = useState(false),
    [error, fail] = useState("");
  async function submit(e) {
    e.preventDefault();
    try {
      login(
        await api(
          signup ? "register" : "login",
          Object.fromEntries(new FormData(e.target)),
        ),
      );
    } catch (err) {
      fail(err.message);
    }
  }
  return (
    <main className="auth">
      <section>
        <div>{brand}</div>
        <h1>
          Your glucose log,
          <br />
          one day at a time.
        </h1>
        <p>
          Track readings around meals and see how they change throughout the
          month.
        </p>
        <svg viewBox="0 0 360 110" aria-hidden>
          <path
            d="M0 80 Q40 80 60 54 T120 46 T180 52 T240 29 T300 40 T360 15"
            stroke="#0d9488"
            strokeWidth="4"
            fill="none"
          />
          {[
            [60, 54],
            [120, 46],
            [180, 52],
            [240, 29],
            [300, 40],
          ].map(([x, y]) => (
            <circle
              key={x}
              cx={x}
              cy={y}
              r="6"
              stroke="#0d9488"
              strokeWidth="3"
              fill="white"
            />
          ))}
        </svg>
      </section>
      <form onSubmit={submit}>
        <h2>{signup ? "Create your account" : "Welcome back"}</h2>
        <p>
          {signup
            ? "Start your personal glucose log."
            : "Sign in to your Sweety account."}
        </p>
        {signup && (
          <label>
            Name
            <input name="name" required />
          </label>
        )}
        <label>
          Email
          <input type="email" name="email" required />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            minLength="8"
            required
            placeholder="At least 8 characters"
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="primary">
          {signup ? "Create account" : "Sign in"}
        </button>
        <center>
          {signup ? "Already registered?" : "New to Sweety?"}{" "}
          <button
            type="button"
            onClick={() => {
              set(!signup);
              fail("");
            }}
          >
            {signup ? "Sign in" : "Create account"}
          </button>
        </center>
      </form>
    </main>
  );
}
function Editor({ item, close, saved }) {
  const [error, fail] = useState("");
  async function save(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    data.slot = +data.slot;
    const msg = validate(data.day, data.slot, data.value);
    if (msg) return fail(msg);
    try {
      await api(
        item.id ? "readings/" + item.id : "readings",
        data,
        item.id ? "PUT" : "POST",
      );
      saved(data.day);
    } catch (err) {
      fail(err.message);
    }
  }
  return (
    <div className="overlay">
      <form onSubmit={save} noValidate>
        <div className="row">
          <h2>{item.id ? "Edit" : "Add"} reading</h2>
          <button type="button" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        <label>
          Date
          <input name="day" type="date" defaultValue={item.day} max={iso()} />
        </label>
        <label>
          Time slot
          <select name="slot" defaultValue={item.slot}>
            {slots.map((s, i) => (
              <option key={s} value={i}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label>
          Glucose (mg/dl)
          <input
            name="value"
            inputMode="numeric"
            autoFocus
            defaultValue={item.value}
            placeholder="Enter value"
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="primary">Save reading</button>
      </form>
    </div>
  );
}
const date = (d) =>
  new Date(d + "T12:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
function Trend({ readings }) {
  const days = [...new Set(readings.map((r) => r.day))];
  const points = days.map((d, i) => {
    const group = readings.filter((r) => r.day === d);
    return {
      x: days.length === 1 ? 350 : 20 + (i * 660) / (days.length - 1),
      v: group.reduce((s, r) => s + r.value, 0) / group.length,
      d,
    };
  });
  const vs = points.map((p) => p.v),
    low = Math.floor(Math.min(...vs) / 10) * 10 - 10,
    high = Math.ceil(Math.max(...vs) / 10) * 10 + 10;
  const y = (v) => 130 - (110 * (v - low)) / (high - low);
  return (
    <article>
      <h2>
        Daily average <small>mg/dl</small>
      </h2>
      <svg viewBox="-18 0 720 165">
        {[low, (low + high) / 2, high].map((v) => (
          <g key={v}>
            <text x="-18" y={y(v) + 4}>
              {v}
            </text>
            <path d={"M15 " + y(v) + "h680"} stroke="#dde8eb" />
          </g>
        ))}
        <polyline
          points={points.map((p) => p.x + "," + y(p.v)).join(" ")}
          fill="none"
          stroke="teal"
          strokeWidth="2.5"
        />
        {points.map(({ x, v, d }, i) => (
          <g key={d}>
            <circle cx={x} cy={y(v)} r="4" fill="teal">
              <title>
                {date(d)} · {v.toFixed(1)}
              </title>
            </circle>
            {i % Math.ceil(days.length / 10) === 0 && (
              <text x={x} y="155" textAnchor="middle">
                {d.slice(-2)}
              </text>
            )}
          </g>
        ))}
      </svg>
    </article>
  );
}
function Dashboard({ user, logout }) {
  const [day, select] = useState(iso()),
    [period, switchTo] = useState("daily"),
    [report, set] = useState(),
    [item, edit] = useState(),
    [error, fail] = useState(""),
    [version, refresh] = useState(0);
  useEffect(() => {
    let active = true;
    set(null);
    fail("");
    api("reports?day=" + day + "&period=" + period)
      .then((r) => active && set(r))
      .catch((e) => active && fail(e.message));
    return () => {
      active = false;
    };
  }, [day, period, version]);
  async function remove(r) {
    if (
      !confirm("Delete " + slots[r.slot] + " reading for " + date(r.day) + "?")
    )
      return;
    try {
      await api("readings/" + r.id, {}, "DELETE");
      refresh(version + 1);
    } catch (e) {
      fail(e.message);
    }
  }
  const daily = period === "daily";
  return (
    <>
      <header>
        <div className="row">
          {brand}
          <span className="user">
            <b>{user.name[0].toUpperCase()}</b>
            {user.name}
            <button aria-label="Sign out" title="Sign out" onClick={logout}>
              <LogOut />
            </button>
          </span>
        </div>
      </header>
      <main>
        <div className="row">
          <div>
            <h1>Glucose overview</h1>
            <p>
              {report
                ? daily
                  ? date(day)
                  : date(report.start) + " – " + date(report.end)
                : "Reading summary"}
            </p>
          </div>
          <button
            className="primary"
            onClick={() =>
              edit({
                day,
                slot: daily
                  ? Math.max(
                      0,
                      slots.findIndex(
                        (_, i) => !report?.readings.some((r) => r.slot === i),
                      ),
                    )
                  : 0,
              })
            }
          >
            <Plus /> Add reading
          </button>
        </div>
        <div className="row filters">
          <nav>
            {["Daily", "Month-to-date", "Monthly"].map((label, i) => {
              const key = ["daily", "mtd", "monthly"][i];
              return (
                <button
                  key={label}
                  aria-pressed={key === period}
                  onClick={() => switchTo(key)}
                >
                  {label}
                </button>
              );
            })}
          </nav>
          <input
            aria-label="Selected date"
            type="date"
            value={day}
            max={iso()}
            onChange={(e) => e.target.value && select(e.target.value)}
          />
        </div>
        {error && <p role="alert">{error}</p>}
        {report && (
          <>
            <div className="cards">
              {[
                ["Average", report.average, Activity],
                ["Highest", report.highest, ArrowUpRight],
                ["Lowest", report.lowest, ArrowDownRight],
                ["Readings", report.count, ListChecks],
              ].map(([label, value, Icon], i) => (
                <article key={label}>
                  <span>
                    <i>
                      <Icon />
                    </i>
                    {label}
                  </span>
                  <strong>
                    {value ?? "—"}{" "}
                    <small>{i < 3 ? "mg/dl" : daily ? "/ 4" : ""}</small>
                  </strong>
                </article>
              ))}
            </div>
            {!daily && report.count > 0 && <Trend readings={report.readings} />}
            <article>
              <h2>{daily ? "Daily readings" : "Reading history"}</h2>
              {!report.count ? (
                <center>
                  <HeartPulse />
                  <p>
                    No readings yet for this period. Add a reading to get
                    started.
                  </p>
                </center>
              ) : (
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        {!daily && <th>Date</th>}
                        <th>Time slot</th>
                        <th>Glucose</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...report.readings]
                        .sort((a, b) => b.day.localeCompare(a.day))
                        .map((r) => {
                          const Icon = [Sunrise, Coffee, Sun, Moon][r.slot];
                          return (
                            <tr key={r.id}>
                              {!daily && <td>{date(r.day)}</td>}
                              <td>
                                <Icon />
                                {slots[r.slot]}
                              </td>
                              <td>
                                <b>{r.value}</b> <small>mg/dl</small>
                              </td>
                              <td>
                                <button
                                  aria-label="Edit"
                                  onClick={() => edit(r)}
                                >
                                  <Pencil />
                                </button>
                                <button
                                  aria-label="Delete"
                                  onClick={() => remove(r)}
                                >
                                  <Trash2 />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              )}
            </article>
          </>
        )}
        {item && (
          <Editor
            item={item}
            close={() => edit(null)}
            saved={(d) => {
              edit(null);
              select(d);
              switchTo("daily");
              refresh(version + 1);
            }}
          />
        )}
      </main>
    </>
  );
}
function App() {
  const [user, login] = useState();
  useEffect(() => {
    api("me")
      .then(login)
      .catch(() => login(null));
  }, []);
  return user === undefined ? null : user ? (
    <Dashboard
      user={user}
      logout={async () => {
        await api("logout", {});
        login(null);
      }}
    />
  ) : (
    <Auth login={login} />
  );
}
createRoot(document.getElementById("root")).render(<App />);

import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig, motion } from "framer-motion";
import { CircleCheck, Info } from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
import "./scene/scene.css";
import Sky from "./scene/Sky";
import { useScene } from "./scene/useScene";
import { UnitsProvider } from "./common/Units";
import Password from "./auth/Password";
import Header from "./layout/Header";
import Cursor from "./common/Cursor";
import Auth from "./auth/Auth";
import Editor from "./readings/Editor";
import Dashboard from "./readings/Dashboard";
import Reports, { Controls } from "./reports/Reports";
import { session, report, logout, weekly } from "./service";
import { iso } from "../domain";
function Skeleton() {
  return (
    <div
      aria-label="Loading readings"
      role="status"
      className="space-y-6 animate-pulse"
    >
      <div className="glass h-56" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="glass h-40" />
        ))}
      </div>
      <div className="glass h-52" />
    </div>
  );
}
function App() {
  const settings = useScene();
  const [token, setToken] = useState(
    () => location.hash.match(/^#reset=([a-f0-9]{64})$/)?.[1],
  );
  const [action, open] = useState(token ? "reset" : null);
  useEffect(() => {
    if (token) history.replaceState(null, "", location.pathname);
  }, [token]);
  function done(success) {
    if (success && action === "reset") reset();
    setToken(null);
    open(null);
  }
  const [cursor, setCursor] = useState(localStorage.cursor !== "off");
  const [user, login] = useState(),
    [page, go] = useState(0),
    [day, select] = useState(iso()),
    [period, change] = useState("daily"),
    [item, edit] = useState(null);
  const [result, set] = useState(null),
    [version, refresh] = useState(0),
    [toast, show] = useState(null),
    [today, tick] = useState(iso());
  function notify(message, error = false) {
    show({ message, error });
  }
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => show(null), 3200);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  function reset() {
    open(null);
    login(null);
    set(null);
    go(0);
    select(iso());
    change("daily");
    edit(null);
  }
  useEffect(() => {
    session()
      .then(login)
      .catch((e) => {
        login(null);
        if (e.message !== "Please sign in again.") notify(e.message, true);
      });
    const expire = () => {
      reset();
      notify("Please sign in again.", true);
    };
    window.addEventListener("expired", expire);
    const timer = setInterval(() => tick(iso()), 30000);
    return () => {
      clearInterval(timer);
      window.removeEventListener("expired", expire);
    };
  }, []);
  useEffect(() => {
    localStorage.cursor = cursor ? "on" : "off";
  }, [cursor]);
  const date = page ? day : today,
    mode = page ? period : "daily",
    key = [page, date, mode, version].join("/");
  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([report(date, mode), page ? null : weekly()])
      .then(([data, summary]) => {
        if (active) set({ key, data, summary });
      })
      .catch((e) => {
        if (active) {
          set({ key, error: e.message });
          notify(e.message, true);
        }
      });
    return () => {
      active = false;
    };
  }, [date, mode, key, user, page]);
  async function signout() {
    try {
      await logout();
      reset();
      notify("Signed out");
    } catch (e) {
      notify(e.message, true);
    }
  }
  function saved(d, msg) {
    edit(null);
    refresh((v) => v + 1);
    notify(msg);
    if (!page && d !== today) {
      select(d);
      change("daily");
      go(1);
    }
  }
  return (
    <MotionConfig reducedMotion="user">
      <Sky scene={settings.scene} active={!!user && !page} />
      <Header
        {...{ user, page, go, signout, settings, cursor, open }}
        toggle={() => setCursor(!cursor)}
      />
      {action ? (
        <Password {...{ action, token, done, notify }} />
      ) : user === null ? (
        <Auth {...{ login, notify, open }} />
      ) : (
        <UnitsProvider>
          <main className="wrap py-6 sm:py-9">
            {page === 1 && (
              <Controls {...{ period, change, day, select, edit }} />
            )}
            {result?.key !== key ? (
              <Skeleton />
            ) : result.error ? (
              <div className="glass p-8" role="alert">
                {result.error}
                <button
                  className="primary mt-3"
                  onClick={() => refresh((v) => v + 1)}
                >
                  Retry
                </button>
              </div>
            ) : page ? (
              <Reports data={result.data} edit={edit} />
            ) : (
              <Dashboard
                summary={result.summary}
                greeting={settings.greeting}
                name={user.name}
                data={result.data}
                edit={edit}
              />
            )}
          </main>
          {item && (
            <Editor
              {...{ item, notify, saved, toast, cursor }}
              close={() => edit(null)}
            />
          )}
        </UnitsProvider>
      )}

      {toast && !item && (
        <motion.div
          role="status"
          className="toast"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {toast.error ? <Info /> : <CircleCheck />}
          {toast.message}
        </motion.div>
      )}
      {cursor && !item && <Cursor />}
    </MotionConfig>
  );
}
createRoot(document.getElementById("root")).render(<App />);

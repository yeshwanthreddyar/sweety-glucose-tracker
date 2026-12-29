import React from "react";
import {
  LayoutDashboard,
  ChartNoAxesCombined,
  KeyRound,
  LogOut,
  MousePointer2,
} from "lucide-react";
import { SceneControl } from "../scene/Sky";
import { Drop } from "../common/Art";
export default function Header({
  user,
  page,
  go,
  signout,
  settings,
  cursor,
  toggle,
  open,
}) {
  return (
    <header>
      <div className="wrap row">
        <div className="brand flex items-center gap-2">
          <Drop />
          Sweety
        </div>
        {user && (
          <nav className="switch">
            {["Dashboard", "Reports"].map((title, i) => (
              <button
                key={title}
                aria-pressed={page === i}
                onClick={() => {
                  open(null);
                  go(i);
                }}
              >
                {i ? <ChartNoAxesCombined /> : <LayoutDashboard />}
                {title}
              </button>
            ))}
          </nav>
        )}
        <div className="flex items-center gap-1 sm:gap-3">
          <button
            className="icon cursor-control"
            aria-label="Glass cursor"
            title="Glass cursor"
            aria-pressed={cursor}
            onClick={toggle}
          >
            <MousePointer2 />
          </button>
          <SceneControl settings={settings} />
          {user && (
            <>
              <span className="avatar" title={user.name}>
                {user.name
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((s) => s[0].toUpperCase())}
              </span>
              <span className="hidden lg:block text-sm font-semibold max-w-44 truncate">
                {user.name}
              </span>
              <button
                className="icon"
                title="Change password"
                aria-label="Change password"
                onClick={() => open("change")}
              >
                <KeyRound />
              </button>
              <button
                title="Sign out"
                aria-label="Sign out"
                className="icon"
                onClick={signout}
              >
                <LogOut />
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

export default function ThemeToggle() {
  const [light, setLight] = useState(false);
  useEffect(() => {
    const stored = localStorage.getItem("ziza-theme");
    const useLight = stored === "light";
    setLight(useLight);
    document.documentElement.dataset.theme = useLight ? "light" : "dark";
  }, []);
  function toggle() {
    const next = !light;
    setLight(next);
    document.documentElement.dataset.theme = next ? "light" : "dark";
    localStorage.setItem("ziza-theme", next ? "light" : "dark");
  }
  return (
    <button className="button-secondary !p-2.5" onClick={toggle} aria-label={`Switch to ${light ? "dark" : "light"} mode`}>
      {light ? <Moon size={17} /> : <Sun size={17} />}
    </button>
  );
}

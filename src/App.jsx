// src/App.jsx
import React, { useState, useEffect } from "react";
import "./App.css";

import Welcome from "./pages/Welcome";
import Login from "./pages/Login";
import Register from "./pages/Register";
import PastAnalysis from "./pages/PastAnalysis";
import CurrentCondition from "./pages/CurrentCondition";
import Dashboard from "./pages/Dashboard";
import FuturePrediction from "./pages/FuturePrediction";
import Logout from "./pages/Logout";
import Settings from "./pages/Settings";
import ExploreMap from "./pages/ExploreMap";

import config from "./config";

function applyInitialTheme() {
  const stored = localStorage.getItem("theme");
  const theme = stored === "light" ? "light" : "dark";
  const body = document.body;
  body.classList.remove("theme-dark", "theme-light");
  body.classList.add(theme === "light" ? "theme-light" : "theme-dark");
}

export default function App() {
  const [page, setPage] = useState("welcome");
  const [route, setRoute] = useState("dashboard");
  const [selectedLocation, setSelectedLocation] = useState(null);

  // apply saved theme on first load
  useEffect(() => {
    applyInitialTheme();
  }, []);

  useEffect(() => {
    async function loadGEE() {
      try {
        const resp = await fetch(`${config.BACKEND_URL}/api/gee/tiles/present`);
        const j = await resp.json();
        if (j.ok && j.template) {
          config.GEE_TILES = { present_rgb: j.template };
        } else {
          console.warn("GEE tiles not available", j);
        }
      } catch (err) {
        console.warn("Failed to fetch GEE tiles", err);
      }
    }
    loadGEE();
  }, []);

  function handleSignIn(userObj) {
    setPage("app");
    setRoute("dashboard");
  }

  function onNavigate(target, opts = {}) {
    const topPages = ["welcome", "login", "register", "map", "app", "logout"];

    if (opts.location) {
      console.log("Location received → ", opts.location);
      setSelectedLocation(opts.location);
    }

    if (topPages.includes(target)) {
      setPage(target);
      if (target === "app") {
        setRoute(opts.route || "dashboard");
      }
      return;
    }

    setRoute(target);
  }

  // Top-level pages
  if (page === "welcome") return <Welcome onNavigate={onNavigate} />;
  if (page === "login")
    return <Login onNavigate={onNavigate} onSignIn={handleSignIn} />;
  if (page === "register") return <Register onNavigate={onNavigate} />;
  if (page === "logout") return <Logout onNavigate={onNavigate} />;
  if (page === "map") return <ExploreMap onNavigate={onNavigate} />;

  // Inside app (after login)
  if (page === "app") {
    if (route === "dashboard")
      return <Dashboard onNavigate={onNavigate} />;

    if (route === "past")
      return (
        <PastAnalysis
          onBack={() => onNavigate("dashboard")}
          location={selectedLocation}
        />
      );

    if (route === "current")
      return (
        <CurrentCondition
          onBack={() => onNavigate("dashboard")}
          location={selectedLocation}
        />
      );

    if (route === "future")
      return (
        <FuturePrediction
          onBack={() => onNavigate("dashboard")}
          location={selectedLocation}
          geeTiles={config.GEE_TILES}
          backendBase={config.BACKEND_URL}
        />
      );

    if (route === "settings")
      return <Settings onNavigate={onNavigate} />;
  }

  return <Welcome onNavigate={onNavigate} />;
}

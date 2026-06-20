import { Routes, Route, Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Landing from "./pages/Landing.tsx";
import Console from "./pages/Console.tsx";
import Evidence from "./pages/Evidence.tsx";
import Submission from "./pages/Submission.tsx";
import LangSwitch from "./components/LangSwitch.tsx";
import { useDemo } from "./DemoMode.tsx";

const NAV_ITEMS = [
  { path: "/", key: "home" },
  { path: "/console", key: "console" },
  { path: "/evidence", key: "evidence" },
  { path: "/submission", key: "submission" },
];

function App() {
  const { t } = useTranslation();
  const location = useLocation();
  const { isDemo } = useDemo();

  return (
    <div className="app-shell">
      <nav className="nav-bar">
        <Link to="/" className="nav-brand">
          <img src="/logo.png" alt="SplitSafe" className="nav-logo" />
          <span>SplitSafe</span>
        </Link>
        <div className="nav-links">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-link${location.pathname === item.path ? " active" : ""}`}
            >
              {t(`nav.${item.key}`)}
            </Link>
          ))}
          <LangSwitch />
          {isDemo && <span className="demo-badge">🧪 Demo</span>}
        </div>
      </nav>
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/console" element={<Console />} />
          <Route path="/evidence" element={<Evidence />} />
          <Route path="/submission" element={<Submission />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;

import { useTranslation } from "react-i18next";
import { useSuiClientQuery } from "@mysten/dapp-kit";
import { Link } from "react-router-dom";
import { useDemo } from "../DemoMode.tsx";

function Landing() {
  const { t } = useTranslation();
  const { isDemo } = useDemo();
  const { data: chainId, isSuccess: chainLoaded } = useSuiClientQuery("getChainIdentifier", undefined, {
    retry: 2,
  });

  return (
    <div className="page landing">
      <section className="hero-section">
        <div className="hero-badge">
          <span className="badge-dot" />
          {chainLoaded ? "Sui Testnet" : t("landing.network_checking")}
          {isDemo && <span className="demo-badge" style={{ marginLeft: "0.5rem" }}>🧪 Demo</span>}
        </div>
        <h1 className="hero-title">
          {t("landing.hero_title")}
          <br />
          <span className="hero-accent">{t("landing.hero_accent")}</span>
        </h1>
        <p className="hero-desc">{t("landing.hero_desc")}</p>
        <div className="hero-actions">
          <Link to="/console" className="btn btn-accent">
            {t("landing.get_started")}
          </Link>
          <Link to="/evidence" className="btn btn-outline">
            {t("landing.view_onchain")}
          </Link>
        </div>
      </section>

      <section className="features">
        <div className="feature-card">
          <div className="feature-icon">📋</div>
          <h3>{t("landing.feature1_title")}</h3>
          <p>{t("landing.feature1_desc")}</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">👥</div>
          <h3>{t("landing.feature2_title")}</h3>
          <p>{t("landing.feature2_desc")}</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">✅</div>
          <h3>{t("landing.feature3_title")}</h3>
          <p>{t("landing.feature3_desc")}</p>
        </div>
      </section>

      {chainLoaded && (
        <section className="chain-status">
          <p>
            <strong>{t("landing.chain_network")}</strong> Sui Testnet
            {chainId ? ` — ${t("landing.chain_id")} ${chainId.slice(0, 16)}...` : ""}
          </p>
        </section>
      )}
    </div>
  );
}

export default Landing;

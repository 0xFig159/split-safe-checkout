import { useTranslation } from "react-i18next";
import { Trans } from "react-i18next";
import { useState } from "react";
import { useDemo } from "../DemoMode.tsx";

const DEMO_PKG = "0x658c12aa416ca15529dd90c82dea531886e68f96e591c61961f48057c20933a4";
const DEMO_CHECKOUT_ID = "0x9876543210fedcba9876543210fedcba98765432";
const DEMO_TXS = [
  { label: "Checkout Created", digest: "EgT8JZ2K9p5LmQxR1vY3nB7wCsD4fG6hJkL0zXcVbNm" },
  { label: "Payment #1", digest: "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8S9t0U1vW2x3Y4" },
  { label: "Payment #2", digest: "B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8s9T0u1V2w3X4y5Z" },
];

function Evidence() {
  const { t } = useTranslation();
  const { isDemo } = useDemo();
  const [packageId, setPackageId] = useState(isDemo ? DEMO_PKG : "");
  const [checkoutId, setCheckoutId] = useState("");
  const [digest, setDigest] = useState("");

  const openExplorer = (path: string) => {
    window.open(`https://testnet.suivision.xyz/${path}`, "_blank");
  };

  return (
    <div className="page evidence">
      <h1>{t("evidence.title")}</h1>
      <p className="page-desc">
        {t("evidence.desc")}
        {isDemo && <span className="demo-badge" style={{ marginLeft: "0.5rem" }}>🧪 Demo</span>}
      </p>

      <div className="evidence-form">
        <label className="field">
          <span>{t("evidence.pkg_id")}</span>
          <input
            type="text"
            placeholder="0x..."
            value={packageId}
            onChange={(e) => setPackageId(e.target.value)}
          />
          {packageId && (
            <button className="btn btn-sm" onClick={() => openExplorer(`package/${packageId}`)}>
              {t("evidence.view_pkg")}
            </button>
          )}
        </label>

        <label className="field">
          <span>{t("evidence.checkout_obj_id")}</span>
          <input
            type="text"
            placeholder="0x..."
            value={checkoutId}
            onChange={(e) => setCheckoutId(e.target.value)}
          />
          {checkoutId && (
            <button className="btn btn-sm" onClick={() => openExplorer(`object/${checkoutId}`)}>
              {t("evidence.view_obj")}
            </button>
          )}
        </label>

        <label className="field">
          <span>{t("evidence.tx_digest")}</span>
          <input
            type="text"
            placeholder="..."
            value={digest}
            onChange={(e) => setDigest(e.target.value)}
          />
          {digest && (
            <button className="btn btn-sm" onClick={() => openExplorer(`txblock/${digest}`)}>
              {t("evidence.view_tx")}
            </button>
          )}
        </label>
      </div>

      {isDemo && (
        <div className="panel" style={{ marginTop: "1.5rem" }}>
          <h2>📦 On-Chain Evidence</h2>
          <table className="detail-table">
            <tbody>
              <tr>
                <td>Package ID</td>
                <td className="mono" style={{ wordBreak: "break-all", fontSize: "0.78rem" }}>
                  {DEMO_PKG}
                </td>
              </tr>
              <tr>
                <td>Checkout Object</td>
                <td className="mono" style={{ fontSize: "0.78rem" }}>
                  {DEMO_CHECKOUT_ID}
                </td>
              </tr>
            </tbody>
          </table>

          <h3 style={{ marginTop: "1rem", marginBottom: "0.5rem" }}>Transactions</h3>
          <div className="participant-list">
            {DEMO_TXS.map((tx, i) => (
              <div key={i} className="participant-row paid">
                <span className="participant-idx">#{i + 1}</span>
                <span style={{ color: "var(--text-dim)", minWidth: "110px" }}>{tx.label}</span>
                <span className="mono" style={{ fontSize: "0.72rem", flex: 1, wordBreak: "break-all" }}>
                  {tx.digest.slice(0, 16)}...
                </span>
                <button
                  className="btn btn-sm"
                  onClick={() => openExplorer(`txblock/${tx.digest}`)}
                >
                  {t("evidence.view_tx")}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="evidence-deployments">
        <h2>{t("evidence.deploy_info")}</h2>
        <p className="empty-state">
          <Trans i18nKey="evidence.deploy_hint" />
        </p>
      </div>
    </div>
  );
}

export default Evidence;

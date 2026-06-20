import { useTranslation } from "react-i18next";

function Submission() {
  const { t } = useTranslation();
  const copy = (text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
  };

  return (
    <div className="page submission">
      <h1>{t("submission.title")}</h1>
      <p className="page-desc">{t("submission.desc")}</p>

      <div className="submission-section">
        <h2>{t("submission.project_desc")}</h2>
        <div className="copy-block">
          <p>{t("submission.project_text")}</p>
          <button className="btn btn-sm" onClick={() => copy(t("submission.project_text"))}>
            {t("submission.copy_btn")}
          </button>
        </div>
      </div>

      <div className="submission-section">
        <h2>{t("submission.track")}</h2>
        <div className="copy-block">
          <p>{t("submission.track_value")}</p>
          <button className="btn btn-sm" onClick={() => copy(t("submission.track_value"))}>
            {t("submission.copy_btn")}
          </button>
        </div>
      </div>

      <div className="submission-section">
        <h2>{t("submission.tech_stack")}</h2>
        <div className="copy-block">
          <ul>
            <li>{t("submission.tech_frontend")}</li>
            <li>{t("submission.tech_blockchain")}</li>
            <li>{t("submission.tech_contract")}</li>
            <li>{t("submission.tech_wallet")}</li>
            <li>{t("submission.tech_scripting")}</li>
          </ul>
          <button className="btn btn-sm" onClick={() => copy(
            `${t("submission.tech_frontend")}\n${t("submission.tech_blockchain")}\n${t("submission.tech_contract")}\n${t("submission.tech_wallet")}\n${t("submission.tech_scripting")}`
          )}>
            {t("submission.copy_btn")}
          </button>
        </div>
      </div>

      <div className="submission-section">
        <h2>{t("submission.links")}</h2>
        <table className="links-table">
          <tbody>
            <tr><td>{t("submission.link_github")}</td><td><a href="https://github.com/" target="_blank">github.com/...</a></td></tr>
            <tr><td>{t("submission.link_website")}</td><td><a href="#" target="_blank">splitsafe.vercel.app</a></td></tr>
            <tr><td>{t("submission.link_demo")}</td><td>{t("submission.link_demo_value")}</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Submission;

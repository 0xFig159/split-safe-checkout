import { useTranslation } from "react-i18next";

function LangSwitch() {
  const { i18n } = useTranslation();
  const toggle = () => i18n.changeLanguage(i18n.language.startsWith("zh") ? "en" : "zh");
  return (
    <button className="lang-switch" onClick={toggle}>
      {i18n.language.startsWith("zh") ? "EN" : "中文"}
    </button>
  );
}

export default LangSwitch;

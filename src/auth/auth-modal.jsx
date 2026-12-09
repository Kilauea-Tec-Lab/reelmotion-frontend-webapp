import { useState, useEffect } from "react";
import { Eye, EyeOff, X, Clock, ArrowRight } from "lucide-react";
import { createAccount, login, consumePostLoginRedirect } from "./functions";
import Cookies from "js-cookie";
import { useI18n } from "../i18n/i18n-context";
import { Link } from "react-router-dom";
import ApplicationSteps, { StepProgress, withScheme } from "./application-steps";
import { fieldClass, BTN_GLOW, CARD_GLASS, trackSpotlight } from "../ui/tokens";
import Field from "../ui/field";

function AuthModal({ isOpen, onClose, initialTab }) {
  const { t } = useI18n();
  const [typeRecord, setTypeRecord] = useState(1);

  // Login States
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Login Error states
  const [loginEmailError, setLoginEmailError] = useState(false);
  const [loginPasswordError, setLoginPasswordError] = useState(false);

  // Reset Password States
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetEmailError, setResetEmailError] = useState(false);
  const [resetMessage, setResetMessage] = useState("");
  const [resetSuccess, setResetSuccess] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  // Create Account States
  const [username, setUsername] = useState("");
  const [createEmail, setCreateEmail] = useState("");
  const [createPassword, setCreatePassword] = useState("");
  const [createPasswordConfirm, setCreatePasswordConfirm] = useState("");
  const [createName, setCreateName] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);

  // Error states
  const [usernameError, setUsernameError] = useState(false);
  const [createEmailError, setCreateEmailError] = useState(false);
  const [createPasswordError, setCreatePasswordError] = useState(false);
  const [createPasswordConfirmError, setCreatePasswordConfirmError] =
    useState(false);
  const [createNameError, setCreateNameError] = useState(false);
  const [acceptTermsError, setAcceptTermsError] = useState(false);

  // Password visibility states
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [showCreateConfirmPassword, setShowCreateConfirmPassword] =
    useState(false);

  // Loading states
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);

  // Aplicación B2B: paso de cuenta -> preguntas -> "en revisión" (sin acceso hasta aprobar)
  const [showQuestions, setShowQuestions] = useState(false);
  const [answers, setAnswers] = useState({});
  const [applyError, setApplyError] = useState("");
  const [reviewNotice, setReviewNotice] = useState(null); // "applied" | "pending"

  // Referral code states
  const [referralCode, setReferralCode] = useState("");

  useEffect(() => {
    if (isOpen && initialTab) setTypeRecord(initialTab);
  }, [isOpen, initialTab]);

  // Check for referral code in URL
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get("code");
    if (code) {
      setReferralCode(code);
      setTypeRecord(2);
    }
  }, []);

  async function handleLogin() {
    setLoginEmailError(false);
    setLoginPasswordError(false);
    setIsLoggingIn(true);

    try {
      if (!loginEmail || !loginPassword) {
        if (!loginEmail) setLoginEmailError(t("auth.signin.email-required"));
        if (!loginPassword) setLoginPasswordError(t("auth.signin.password-required"));
        setIsLoggingIn(false);
        return;
      }

      const loginCall = await login({
        email: loginEmail.toLowerCase(),
        password: loginPassword,
      });

      if (loginCall.ok) {
        const loginResponse = await loginCall.json();
        const token = loginResponse.data.token;
        Cookies.set("token", token);
        window.location.replace(consumePostLoginRedirect());
      } else {
        const errorData = await loginCall.json();
        if (errorData.code === "pending_approval") {
          setReviewNotice("pending");
        } else if (errorData.success == false) {
          setLoginEmailError(t("auth.signin.invalid-credentials"));
        }
      }
    } catch (error) {
    } finally {
      setIsLoggingIn(false);
    }
  }

  async function handleResetPassword() {
    setResetEmailError(false);
    setResetMessage("");
    setIsResetting(true);

    try {
      if (!resetEmail) {
        setResetEmailError(t("auth.reset.email-required"));
        setIsResetting(false);
        return;
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(resetEmail)) {
        setResetEmailError(t("auth.reset.email-invalid"));
        setIsResetting(false);
        return;
      }

      const response = await fetch(
        `${import.meta.env.VITE_APP_BACKEND_URL}users/reset-password`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: resetEmail.toLowerCase() }),
        }
      );

      const data = await response.json();

      if (response.ok && data.code === 200) {
        setResetSuccess(true);
        setResetMessage(
          data.message || t("auth.reset.fallback-success")
        );
      } else {
        setResetEmailError(data.message || t("auth.reset.fallback-error"));
      }
    } catch (error) {
      setResetEmailError(t("auth.reset.network-error"));
    } finally {
      setIsResetting(false);
    }
  }

  const handleBackToLogin = () => {
    setShowResetPassword(false);
    setResetEmail("");
    setResetEmailError(false);
    setResetMessage("");
    setResetSuccess(false);
  };

  function handleAccountNext() {
    setUsernameError(false);
    setCreateEmailError(false);
    setCreatePasswordError(false);
    setCreatePasswordConfirmError(false);
    setCreateNameError(false);
    setAcceptTermsError(false);

    if (!username.trim() || !createName.trim()) {
      if (!username.trim()) setUsernameError(t("auth.register.field-required"));
      if (!createName.trim()) setCreateNameError(t("auth.register.field-required"));
      return;
    }

    if (!acceptTerms) {
      setAcceptTermsError(t("auth.register.accept-terms-error"));
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(createEmail)) {
      setCreateEmailError(t("auth.register.email-invalid"));
      return;
    }

    if (createPassword == "" || createPasswordConfirm == "") {
      setCreatePasswordError(t("auth.register.password-empty"));
      setCreatePasswordConfirmError(t("auth.register.password-empty"));
      return;
    }

    if (createPassword !== createPasswordConfirm) {
      setCreatePasswordError(t("auth.register.password-mismatch"));
      setCreatePasswordConfirmError(t("auth.register.password-mismatch"));
      return;
    }

    setShowQuestions(true);
  }

  async function submitApplication() {
    setApplyError("");
    setIsRegistering(true);

    const register = await createAccount({
      username: username,
      name: createName,
      email: createEmail.toLowerCase(),
      password: createPassword,
      passwordConfirm: createPasswordConfirm,
      referral_code: referralCode || null,
      answers: { ...answers, website: withScheme(answers.website.trim()) },
    }).catch(() => null);

    if (!register) {
      setApplyError(t("onboarding.err.generic"));
    } else if (register.ok) {
      if (window.ttq) {
        window.ttq.track("CompleteRegistration", {
          content_name: "signup",
          status: "success",
        });
      }
      setReviewNotice("applied");
    } else {
      const errorData = await register.json().catch(() => ({}));
      const errors = errorData.errors || {};
      const accountErrors = ["username", "name", "email", "password"].some((k) => errors[k]);
      if (accountErrors) setShowQuestions(false);
      else setApplyError(Object.values(errors)[0]?.[0] || errorData.message || t("onboarding.err.generic"));
      if (errorData.errors) {
        if (errorData.errors.username)
          setUsernameError(errorData.errors.username[0]);
        if (errorData.errors.name)
          setCreateNameError(errorData.errors.name[0]);
        if (errorData.errors.email)
          setCreateEmailError(errorData.errors.email[0]);
        if (errorData.errors.password)
          setCreatePasswordError(errorData.errors.password[0]);
      }
    }

    setIsRegistering(false);
  }

  const close = () => {
    setReviewNotice(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Auth Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xl p-4 overflow-hidden">
        <div aria-hidden className="ui-float pointer-events-none absolute top-1/4 left-1/3 w-[420px] h-[420px] rounded-full bg-[#DC569D]/20 blur-[120px]" />
        <div aria-hidden className="ui-float pointer-events-none absolute bottom-1/4 right-1/3 w-[360px] h-[360px] rounded-full bg-[#F2D543]/10 blur-[120px] [animation-delay:-7s]" />
        <div
          onMouseMove={trackSpotlight}
          className={`group/card ${CARD_GLASS} ${typeRecord === 2 && !reviewNotice ? "max-w-lg" : "max-w-[420px]"} px-7 pb-8 pt-14 sm:px-9 max-h-[90vh] overflow-y-auto custom-scrollbar`}
        >
          <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[28px] opacity-0 group-hover/card:opacity-100 transition-opacity duration-500 bg-[radial-gradient(420px_circle_at_var(--mx)_var(--my),rgba(220,86,157,0.12),transparent_45%)]" />
          <button
            onClick={close}
            aria-label="Close"
            className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full flex items-center justify-center bg-white/[0.06] text-gray-400 hover:bg-white/[0.12] hover:text-white hover:rotate-90 transition-all duration-300"
          >
            <X size={16} />
          </button>

          {reviewNotice ? (
            <div className="ui-fade relative text-center py-2">
              <div className="w-14 h-14 bg-gradient-to-br from-[#DC569D] to-[#F2D543] rounded-[20px] flex items-center justify-center mx-auto mb-5 shadow-[0_10px_40px_-8px_rgba(220,86,157,0.6)]">
                <Clock size={28} className="text-white" />
              </div>
              <h3 className="text-white text-2xl font-semibold">
                {t(reviewNotice === "applied" ? "auth.applied.title" : "approval.pending.title")}
              </h3>
              <p className="text-gray-400 text-sm mt-3 mb-8">{t("approval.pending.body")}</p>
              <button
                type="button"
                onClick={close}
                className={`w-full ${BTN_GLOW}`}
              >
                {t("auth.applied.close")}
              </button>
            </div>
          ) : (
          <>
          {/* Segmented control: la píldora se desliza entre pestañas */}
          <div role="tablist" className="relative grid grid-cols-2 p-1 bg-white/[0.05] rounded-full mb-8">
            <span
              aria-hidden
              className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-white/[0.12] shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_2px_8px_rgba(0,0,0,0.4)] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${typeRecord === 2 ? "translate-x-full" : ""}`}
            />
            {[[1, "auth.tab.signin"], [2, "auth.tab.register"]].map(([tab, key]) => (
              <button
                key={tab}
                onClick={() => setTypeRecord(tab)}
                role="tab"
                aria-selected={typeRecord === tab}
                className={`relative py-2 rounded-full text-[13px] font-medium transition-colors duration-300 ${
                  typeRecord === tab ? "text-white" : "text-gray-500 hover:text-gray-300"
                }`}
              >
                {t(key)}
              </button>
            ))}
          </div>

          {/* Forms */}
          {typeRecord === 1 ? (
            <div key="signin" className="ui-fade relative space-y-6">
              <div className="text-center">
                <h3 className="text-white text-[28px] leading-tight font-semibold tracking-[-0.02em]">
                  {t("auth.signin.title")}
                </h3>
                <p className="text-gray-400 text-[15px] mt-2">
                  {t("auth.signin.subtitle")}
                </p>
              </div>

              <div className="space-y-3">
                <Field
                  label={t("auth.signin.email-placeholder")}
                  error={loginEmailError}
                  type="email"
                  autoComplete="username"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                />
                <Field
                  label={t("auth.signin.password-placeholder")}
                  error={loginPasswordError}
                  type={showLoginPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleLogin();
                  }}
                  trailing={
                    <button
                      type="button"
                      aria-label={showLoginPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                      className="p-1.5 rounded-full text-gray-500 hover:text-white hover:bg-white/[0.08] transition-colors"
                    >
                      {showLoginPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  }
                />
              </div>

              <div className="flex justify-center -mt-2">
                <button
                  type="button"
                  onClick={() => setShowResetPassword(true)}
                  className="text-[#DC569D] text-[13px] hover:text-[#e97bb5] transition-colors"
                >
                  {t("auth.signin.forgot-password")}
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleLogin()}
                disabled={isLoggingIn}
                className={`group w-full ${BTN_GLOW} flex justify-center items-center gap-2 disabled:opacity-60`}
              >
                {isLoggingIn ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <span className="relative flex items-center gap-2">
                    {t("auth.signin.button")}
                    <ArrowRight size={17} className="transition-transform duration-300 group-hover:translate-x-1" />
                  </span>
                )}
              </button>
            </div>
          ) : (
            <div key="register" className="ui-fade relative space-y-5">
              <div className="mb-2">
                <h3 className="text-white text-[24px] leading-tight font-semibold tracking-[-0.02em]">
                  {t("auth.register.title")}
                </h3>
                <p className="text-gray-500 text-sm mt-1.5">
                  {t("auth.register.subtitle")}
                </p>
              </div>

              {showQuestions ? (
                <ApplicationSteps
                  answers={answers}
                  setAnswers={setAnswers}
                  onBack={() => setShowQuestions(false)}
                  onSubmit={submitApplication}
                  isSubmitting={isRegistering}
                  error={applyError}
                />
              ) : (
              <>
              <StepProgress current={1} t={t} />
              <div className="space-y-4">
                <div>
                  {usernameError && (
                    <p className="text-red-400 text-xs mb-1">
                      {usernameError}
                    </p>
                  )}
                  <input
                    className={`${fieldClass(usernameError)}`}
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={t("auth.register.username-placeholder")}
                  />
                </div>

                <div>
                  {createNameError && (
                    <p className="text-red-400 text-xs mb-1">
                      {createNameError}
                    </p>
                  )}
                  <input
                    className={`${fieldClass(createNameError)}`}
                    type="text"
                    value={createName}
                    onChange={(e) => setCreateName(e.target.value)}
                    placeholder={t("auth.register.name-placeholder")}
                  />
                </div>

                <div>
                  {createEmailError && (
                    <p className="text-red-400 text-xs mb-1">
                      {createEmailError}
                    </p>
                  )}
                  <input
                    className={`${fieldClass(createEmailError)}`}
                    type="email"
                    value={createEmail}
                    onChange={(e) => setCreateEmail(e.target.value)}
                    placeholder={t("auth.register.email-placeholder")}
                  />
                  <p className="text-gray-500 text-xs mt-1">{t("auth.register.work-email-hint")}</p>
                </div>

                <div className="relative">
                  {createPasswordError && (
                    <p className="text-red-400 text-xs mb-1">
                      {createPasswordError}
                    </p>
                  )}
                  <input
                    className={`${fieldClass(createPasswordError)} pr-12`}
                    type={showCreatePassword ? "text" : "password"}
                    value={createPassword}
                    onChange={(e) => setCreatePassword(e.target.value)}
                    placeholder={t("auth.register.password-placeholder")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCreatePassword(!showCreatePassword)}
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-300"
                  >
                    {showCreatePassword ? (
                      <EyeOff size={20} />
                    ) : (
                      <Eye size={20} />
                    )}
                  </button>
                </div>

                <div className="relative">
                  {createPasswordConfirmError && (
                    <p className="text-red-400 text-xs mb-1">
                      {createPasswordConfirmError}
                    </p>
                  )}
                  <input
                    className={`${fieldClass(createPasswordConfirmError)} pr-12`}
                    type={showCreateConfirmPassword ? "text" : "password"}
                    value={createPasswordConfirm}
                    onChange={(e) => setCreatePasswordConfirm(e.target.value)}
                    placeholder={t("auth.register.confirm-password-placeholder")}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowCreateConfirmPassword(!showCreateConfirmPassword)
                    }
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-300"
                  >
                    {showCreateConfirmPassword ? (
                      <EyeOff size={20} />
                    ) : (
                      <Eye size={20} />
                    )}
                  </button>
                </div>

                <div className="flex gap-3 items-start">
                  <input
                    type="checkbox"
                    id="acceptTermsModal"
                    checked={acceptTerms}
                    onChange={(e) => setAcceptTerms(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-[#DC569D] cursor-pointer"
                  />
                  <label
                    htmlFor="acceptTermsModal"
                    className="text-gray-400 text-xs leading-relaxed"
                  >
                    {t("auth.register.accept-terms-prefix")}{" "}
                    <Link
                      to="/terms"
                      target="_blank"
                      className="text-[#DC569D] hover:underline"
                    >
                      {t("auth.register.terms")}
                    </Link>{" "}
                    {t("auth.register.and")}{" "}
                    <Link
                      to="/privacy"
                      target="_blank"
                      className="text-[#DC569D] hover:underline"
                    >
                      {t("auth.register.privacy")}
                    </Link>
                  </label>
                </div>
                {acceptTermsError && (
                  <p className="text-red-400 text-xs">{acceptTermsError}</p>
                )}
              </div>

              <button
                type="button"
                onClick={handleAccountNext}
                disabled={!acceptTerms}
                className={`w-full flex justify-center items-center ${
                  acceptTerms
                    ? BTN_GLOW
                    : "bg-white/[0.04] text-gray-600 py-3 rounded-lg text-sm font-semibold cursor-not-allowed"
                }`}
              >
                {t("onboarding.next")}
              </button>
              </>
              )}
            </div>
          )}
          </>
          )}
        </div>
      </div>

      {/* Reset Password Modal */}
      {showResetPassword && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xl flex items-center justify-center z-[60] p-4">
          <div onMouseMove={trackSpotlight} className={`group/card ${CARD_GLASS} max-w-[420px] p-7 sm:p-9`}>
            <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[28px] opacity-0 group-hover/card:opacity-100 transition-opacity duration-500 bg-[radial-gradient(420px_circle_at_var(--mx)_var(--my),rgba(220,86,157,0.12),transparent_45%)]" />
            <div className="text-center mb-6">
              <h2 className="text-[26px] leading-tight font-semibold tracking-[-0.02em] text-white mb-2">
                {t("auth.reset.title")}
              </h2>
              <p className="text-gray-400 text-sm">
                {t("auth.reset.subtitle")}
              </p>
            </div>

            {!resetSuccess ? (
              <div className="space-y-6">
                <Field
                  label={t("auth.reset.email-label")}
                  error={resetEmailError}
                  type="email"
                  autoComplete="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleResetPassword();
                  }}
                />

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={handleBackToLogin}
                    className="flex-1 px-4 h-[52px] rounded-2xl text-[15px] font-medium bg-white/[0.06] text-gray-200 hover:bg-white/[0.1] hover:text-white active:scale-[0.98] transition-all"
                  >
                    {t("auth.reset.back")}
                  </button>
                  <button
                    type="button"
                    onClick={handleResetPassword}
                    disabled={isResetting}
                    className={`flex-1 px-4 ${BTN_GLOW} disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center`}
                  >
                    {isResetting ? (
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      t("auth.reset.send")
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center space-y-6">
                <div className="w-14 h-14 bg-emerald-400/10 border border-emerald-400/30 rounded-2xl flex items-center justify-center mx-auto">
                  <svg
                    className="w-7 h-7 text-emerald-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                <div>
                  <h3 className="text-white text-xl font-semibold mb-2">
                    {t("auth.reset.success-title")}
                  </h3>
                  <p className="text-gray-300 text-sm">{resetMessage}</p>
                  <p className="text-gray-400 text-xs mt-2">
                    {t("auth.reset.success-subtitle")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleBackToLogin}
                  className={`w-full ${BTN_GLOW}`}
                >
                  {t("auth.reset.back")}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default AuthModal;

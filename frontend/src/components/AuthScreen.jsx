import { useMemo, useState } from "react";
import { DEMO_ACCOUNTS, SHOW_DEMO_ACCOUNTS } from "../data/demoAccounts";
import { useAuth } from "../hooks/useAuth";
import { useTheme } from "../hooks/useTheme";
import Icon from "./Icon";

const FEATURES = [
  {
    icon: "grid",
    title: "Board and list views",
    copy: "Drag tasks across progress columns or scan a compact list.",
  },
  {
    icon: "shield",
    title: "Private workspaces",
    copy: "Every task belongs to one account, with admin-only platform tools.",
  },
  {
    icon: "sparkles",
    title: "Calm, focused design",
    copy: "Light and dark themes, live stats, and filters that stay out of the way.",
  },
];

export default function AuthScreen() {
  const { login, register } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(null);

  const isRegister = mode === "register";
  const busy = isSubmitting || Boolean(demoLoading);

  const heading = useMemo(
    () =>
      isRegister
        ? "Create your TaskFlow account"
        : "Sign in to your workspace",
    [isRegister],
  );

  function updateField(field) {
    return (event) => {
      setForm((current) => ({ ...current, [field]: event.target.value }));
      if (error) setError("");
    };
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
  }

  function describeError(caught) {
    return caught?.details?.[0]?.message || caught?.message || "Something went wrong.";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;

    setError("");

    if (isRegister && form.name.trim().length < 2) {
      setError("Add your name so teammates know who you are.");
      return;
    }
    if (!form.email.trim()) {
      setError("Enter your email address.");
      return;
    }
    if (form.password.length < 8) {
      setError("Passwords must be at least 8 characters long.");
      return;
    }

    setIsSubmitting(true);

    try {
      if (isRegister) {
        await register({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
        });
      } else {
        await login({
          email: form.email.trim(),
          password: form.password,
        });
      }
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDemo(kind) {
    if (busy) return;

    const account = DEMO_ACCOUNTS[kind];
    setMode("login");
    setError("");
    setDemoLoading(kind);

    try {
      await login({ email: account.email, password: account.password });
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      setDemoLoading(null);
    }
  }

  return (
    <div className="auth-shell">
      <button
        type="button"
        className="icon-button theme-toggle auth-theme"
        onClick={toggleTheme}
        aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
        title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      >
        <Icon name={theme === "dark" ? "sun" : "moon"} />
      </button>

      <aside className="auth-story">
        <div className="auth-brand">
          <span className="brand__mark">
            <Icon name="check" size={19} strokeWidth={2.8} />
          </span>
          <span className="brand__name">TaskFlow</span>
        </div>

        <div className="auth-story__copy">
          <p className="auth-kicker">
            <span className="eyebrow__dot" />
            Plan clearly. Ship calmly.
          </p>
          <h1>
            Your work,
            <br />
            in one calm place.
          </h1>
          <p className="auth-lede">
            A focused task manager with per-user workspaces, live progress, and
            an admin view for the whole team.
          </p>
        </div>

        <ul className="auth-features">
          {FEATURES.map((feature) => (
            <li key={feature.title}>
              <span className="auth-feature__icon">
                <Icon name={feature.icon} size={18} />
              </span>
              <span>
                <strong>{feature.title}</strong>
                <span>{feature.copy}</span>
              </span>
            </li>
          ))}
        </ul>

        <p className="auth-story__footer">
          Built with React, Express, and PostgreSQL.
        </p>
      </aside>

      <main className="auth-panel">
        <div className="auth-card">
          <header className="auth-card__header">
            <p className="auth-eyebrow">
              {isRegister ? "New account" : "Welcome back"}
            </p>
            <h2>{heading}</h2>
            <p>
              {isRegister
                ? "Create an account to start a private task workspace."
                : "Use your account to pick up where you left off."}
            </p>
          </header>

          <div className="auth-tabs" role="tablist" aria-label="Account access">
            <button
              type="button"
              role="tab"
              aria-selected={!isRegister}
              className={!isRegister ? "is-active" : ""}
              onClick={() => switchMode("login")}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isRegister}
              className={isRegister ? "is-active" : ""}
              onClick={() => switchMode("register")}
            >
              Create account
            </button>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {isRegister && (
              <label className="auth-field">
                <span>Name</span>
                <span className="auth-input">
                  <Icon name="user" size={17} />
                  <input
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={updateField("name")}
                    placeholder="Alex Morgan"
                    autoComplete="name"
                    maxLength={80}
                  />
                </span>
              </label>
            )}

            <label className="auth-field">
              <span>Email</span>
              <span className="auth-input">
                <Icon name="mail" size={17} />
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={updateField("email")}
                  placeholder="you@company.com"
                  autoComplete="email"
                  maxLength={255}
                  required
                />
              </span>
            </label>

            <label className="auth-field">
              <span>Password</span>
              <span className="auth-input auth-input--password">
                <Icon name="lock" size={17} />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={form.password}
                  onChange={updateField("password")}
                  placeholder={
                    isRegister ? "At least 8 characters" : "Your password"
                  }
                  autoComplete={
                    isRegister ? "new-password" : "current-password"
                  }
                  maxLength={72}
                  required
                />
                <button
                  type="button"
                  className="auth-reveal"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  <Icon name={showPassword ? "eye-off" : "eye"} size={17} />
                </button>
              </span>
            </label>

            {error && (
              <div className="auth-error" role="alert">
                <Icon name="alert-triangle" size={16} />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="button button--primary auth-submit"
              disabled={busy}
            >
              {isSubmitting
                ? isRegister
                  ? "Creating account…"
                  : "Signing in…"
                : isRegister
                  ? "Create account"
                  : "Sign in"}
              {!isSubmitting && <Icon name="arrow-right" size={17} />}
            </button>
          </form>

          {SHOW_DEMO_ACCOUNTS && (
            <div className="auth-demo">
              <span>Explore with seeded data</span>
              <div className="auth-demo__buttons">
                {Object.entries(DEMO_ACCOUNTS).map(([kind, account]) => (
                  <button
                    key={kind}
                    type="button"
                    className="auth-demo__button"
                    onClick={() => handleDemo(kind)}
                    disabled={busy}
                  >
                    <span>{account.label}</span>
                    <small>{account.detail}</small>
                    {demoLoading === kind && (
                      <span className="spinner" aria-hidden="true" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <p className="auth-note">
          Passwords are stored only as bcrypt hashes. Sessions use short-lived
          bearer tokens kept in this browser.
        </p>
      </main>
    </div>
  );
}

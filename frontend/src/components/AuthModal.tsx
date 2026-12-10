import { useState, type FormEvent } from "react";
import { X, CheckCircle2, KeyRound, Mail, UserPlus, LogIn } from "lucide-react";
import { api } from "../api/client";

type AuthMode = "login" | "register" | "verify" | "forgot" | "reset";

interface AuthModalProps {
  onClose: () => void;
  onAuthenticated: () => Promise<void>;
  notify: (msg: string) => void;
}

export function AuthModal({ onClose, onAuthenticated, notify }: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const resetFeedback = () => {
    setError(null);
    setInfo(null);
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    resetFeedback();
    setLoading(true);
    try {
      await api.login(email, password);
      await onAuthenticated();
      notify("Signed in successfully.");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    resetFeedback();
    setLoading(true);
    try {
      const res = await api.register(email, username, password);
      setTokenInput(res.email_token);
      setInfo(
        "Account created! Verification email event queued. You can verify immediately below using the generated token."
      );
      setMode("verify");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();
    resetFeedback();
    setLoading(true);
    try {
      await api.verifyEmail(tokenInput.trim());
      setInfo("Email verified! You can now sign in.");
      setMode("login");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: FormEvent) => {
    e.preventDefault();
    resetFeedback();
    setLoading(true);
    try {
      const res = await api.forgotPassword(email);
      if (res.reset_token) {
        setTokenInput(res.reset_token);
      }
      setInfo(res.message || "Reset token generated.");
      setMode("reset");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: FormEvent) => {
    e.preventDefault();
    resetFeedback();
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      const res = await api.resetPassword(tokenInput.trim(), newPassword, confirmPassword);
      setInfo(res.message || "Password reset successful.");
      setMode("login");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password reset failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="backdrop center" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <h2 className="section-title">
            {mode === "login" && "Sign in"}
            {mode === "register" && "Create account"}
            {mode === "verify" && "Verify email"}
            {mode === "forgot" && "Forgot password"}
            {mode === "reset" && "Reset password"}
          </h2>
          <button className="btn btn-sm" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16 }}>
          <button
            type="button"
            className={`nav-btn ${mode === "login" ? "active" : ""}`}
            onClick={() => {
              resetFeedback();
              setMode("login");
            }}
          >
            <LogIn size={14} /> Login
          </button>
          <button
            type="button"
            className={`nav-btn ${mode === "register" ? "active" : ""}`}
            onClick={() => {
              resetFeedback();
              setMode("register");
            }}
          >
            <UserPlus size={14} /> Register
          </button>
          <button
            type="button"
            className={`nav-btn ${mode === "verify" ? "active" : ""}`}
            onClick={() => {
              resetFeedback();
              setMode("verify");
            }}
          >
            <Mail size={14} /> Verify
          </button>
          <button
            type="button"
            className={`nav-btn ${mode === "forgot" || mode === "reset" ? "active" : ""}`}
            onClick={() => {
              resetFeedback();
              setMode("forgot");
            }}
          >
            <KeyRound size={14} /> Reset
          </button>
        </div>

        {error && (
          <div className="alert error" style={{ marginBottom: 12 }}>
            {error}
          </div>
        )}
        {info && (
          <div className="alert success" style={{ marginBottom: 12 }}>
            {info}
          </div>
        )}

        {mode === "login" && (
          <form className="form-stack" onSubmit={handleLogin}>
            <div>
              <label className="field-label">Email</label>
              <input
                className="input"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="field-label">Password</label>
              <input
                className="input"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
              />
            </div>
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </button>
            <a className="btn" href={api.getGoogleLoginUrl()}>
              Continue with Google OAuth
            </a>
          </form>
        )}

        {mode === "register" && (
          <form className="form-stack" onSubmit={handleRegister}>
            <div>
              <label className="field-label">Email</label>
              <input
                className="input"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="field-label">Username</label>
              <input
                className="input"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="alex_store"
              />
            </div>
            <div>
              <label className="field-label">Password</label>
              <input
                className="input"
                type="password"
                required
                minLength={8}
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="8–72 characters"
              />
            </div>
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? "Creating account..." : "Create account"}
            </button>
          </form>
        )}

        {mode === "verify" && (
          <form className="form-stack" onSubmit={handleVerify}>
            <div>
              <label className="field-label">Verification Token</label>
              <textarea
                className="textarea"
                rows={3}
                required
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="Paste your verification token"
              />
            </div>
            <button className="btn btn-primary" type="submit" disabled={loading}>
              <CheckCircle2 size={16} />
              {loading ? "Verifying..." : "Verify Email"}
            </button>
          </form>
        )}

        {mode === "forgot" && (
          <form className="form-stack" onSubmit={handleForgot}>
            <div>
              <label className="field-label">Account Email</label>
              <input
                className="input"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? "Generating token..." : "Generate Reset Token"}
            </button>
          </form>
        )}

        {mode === "reset" && (
          <form className="form-stack" onSubmit={handleReset}>
            <div>
              <label className="field-label">Reset Token</label>
              <textarea
                className="textarea"
                rows={3}
                required
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="Paste reset token"
              />
            </div>
            <div>
              <label className="field-label">New Password</label>
              <input
                className="input"
                type="password"
                required
                minLength={8}
                maxLength={72}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label">Confirm Password</label>
              <input
                className="input"
                type="password"
                required
                minLength={8}
                maxLength={72}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? "Updating..." : "Reset Password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

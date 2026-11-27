import { useState } from "react";
import { login } from "@/Services/api";

const logoBsp = "/images/logo bsp.png";
const logoMigas = "/images/logo migas.png";

function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const loginUsername = username.trim();

    if (!loginUsername || !password) {
      setError("Username/email dan password wajib diisi.");
      return;
    }

    setLoading(true);

    try {
      const result = await login(loginUsername, password);

      if (!result?.success) {
        setError(
          result?.message || "Username/email atau password salah."
        );
        return;
      }

      if (!result?.user) {
        setError(
          "Login berhasil, tetapi data pengguna tidak ditemukan."
        );
        return;
      }

      if (typeof onLogin === "function") {
        onLogin(result.user);
      } else {
        window.location.href = "/";
      }
    } catch (err) {
      console.error("Login API error:", err);

      setError(
        err?.message ||
          "Terjadi kesalahan saat menghubungkan ke server."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-background-shape shape-one"></div>
      <div className="login-background-shape shape-two"></div>

      <div className="login-card">
        <div className="login-logo-area">
          <img
            src={logoBsp}
            alt="Logo BSP"
            className="login-logo"
          />

          <div className="logo-divider"></div>

          <img
            src={logoMigas}
            alt="Logo Migas"
            className="login-logo"
          />
        </div>

        <div className="login-heading">
          <span className="login-icon">🎫</span>
          <h1>IT Helpdesk Portal</h1>
          <p>PT Bumi Siak Pusako</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="login-username">
              Username / Email
            </label>

            <div className="input-with-icon">
              <span>👤</span>

              <input
                id="login-username"
                type="text"
                placeholder="Masukkan username atau email"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading}
                autoComplete="username"
                autoFocus
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>

            <div className="input-with-icon">
              <span>🔐</span>

              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                placeholder="Masukkan password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                className="show-password"
                onClick={() => setShowPassword((value) => !value)}
                disabled={loading}
                aria-label={
                  showPassword
                    ? "Sembunyikan password"
                    : "Tampilkan password"
                }
              >
                {showPassword ? "🙈" : "👁️"}
              </button>
            </div>
          </div>

          {error && (
            <div className="login-error" role="alert">
              ⚠️ {error}
            </div>
          )}

          <button
            className="login-button"
            type="submit"
            disabled={loading}
          >
            {loading ? "Memproses..." : "Masuk ke Portal"}

            {!loading && <span>→</span>}
          </button>
        </form>

        <div className="demo-account">
          <strong>Gunakan akun yang telah terdaftar</strong>
        </div>

        <div className="login-footer">
          Copyright © 2026 Portal Helpdesk IT
          <br />
          Bumi Siak Pusako
        </div>
      </div>
    </div>
  );
}

export default Login;

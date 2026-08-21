import { useState } from "react";

function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!username || !password) {
      setError("Username dan password wajib diisi.");
      return;
    }

    // LOGIN DEMO
    // Nanti diganti dengan API/backend perusahaan.
    if (
      (username === "admin" && password === "admin123") ||
      (username === "helpdesk" && password === "helpdesk123")
    ) {
      setError("");
      onLogin();
    } else {
      setError("Username atau password salah.");
    }
  };

  return (
    <div className="login-page">
      <div className="login-background-shape shape-one"></div>
      <div className="login-background-shape shape-two"></div>

      <div className="login-card">
        <div className="login-logo-area">
          <img
            src="/src/assets/logo bsp.png"
            alt="Logo BSP"
            className="login-logo"
          />

          <div className="logo-divider"></div>

          <img
            src="/src/assets/logo migas.png"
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
            <label>Username</label>

            <div className="input-with-icon">
              <span>👤</span>
              <input
                type="text"
                placeholder="Masukkan username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Password</label>

            <div className="input-with-icon">
              <span>🔐</span>

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Masukkan password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />

              <button
                type="button"
                className="show-password"
                onClick={() =>
                  setShowPassword(!showPassword)
                }
              >
                {showPassword ? "🙈" : "👁️"}
              </button>
            </div>
          </div>

          {error && (
            <div className="login-error">
              ⚠️ {error}
            </div>
          )}

          <button className="login-button" type="submit">
            Masuk ke Portal
            <span>→</span>
          </button>
        </form>

        <div className="demo-account">
          <strong>Demo Login</strong>
          <span>admin / admin123</span>
        </div>

        <div className="login-footer">
          Copyright © 2026 Portal Helpdesk IT Bumi Siak Pusako
        </div>
      </div>
    </div>
  );
}

export default Login;
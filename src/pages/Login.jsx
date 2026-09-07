import { useState } from "react";
import { supabase } from "../lib/supabaseClient";
import logoBsp from "../assets/logo bsp.png";
import logoMigas from "../assets/logo migas.png";

function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const email = username.trim();

    if (!email || !password) {
      setError("Email dan password wajib diisi.");
      return;
    }

    setLoading(true);

    try {
      const { data, error: authError } =
        await supabase.auth.signInWithPassword({
          email,
          password,
        });

      if (authError) {
        console.error(
          "Login Supabase error:",
          authError
        );

        setError(
          authError.message ===
            "Invalid login credentials"
            ? "Email atau password salah."
            : "Login gagal. Silakan coba lagi."
        );

        return;
      }

      if (!data?.user) {
        setError(
          "Login gagal. Data pengguna tidak ditemukan."
        );

        return;
      }

      setError("");

      onLogin(data.user);
    } catch (err) {
      console.error(
        "Login error:",
        err
      );

      setError(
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

          <span className="login-icon">
            🎫
          </span>

          <h1>
            IT Helpdesk Portal
          </h1>

          <p>
            PT Bumi Siak Pusako
          </p>

        </div>

        <form onSubmit={handleSubmit}>

          <div className="form-group">

            <label htmlFor="login-email">
              Email
            </label>

            <div className="input-with-icon">

              <span>
                👤
              </span>

              <input
                id="login-email"
                type="email"
                placeholder="Masukkan email"
                value={username}
                onChange={(e) =>
                  setUsername(
                    e.target.value
                  )
                }
                disabled={loading}
                autoComplete="username"
                autoFocus
              />

            </div>

          </div>

          <div className="form-group">

            <label htmlFor="login-password">
              Password
            </label>

            <div className="input-with-icon">

              <span>
                🔐
              </span>

              <input
                id="login-password"
                type={
                  showPassword
                    ? "text"
                    : "password"
                }
                placeholder="Masukkan password"
                value={password}
                onChange={(e) =>
                  setPassword(
                    e.target.value
                  )
                }
                disabled={loading}
                autoComplete="current-password"
              />

              <button
                type="button"
                className="show-password"
                onClick={() =>
                  setShowPassword(
                    (value) =>
                      !value
                  )
                }
                disabled={loading}
                aria-label={
                  showPassword
                    ? "Sembunyikan password"
                    : "Tampilkan password"
                }
              >
                {showPassword
                  ? "🙈"
                  : "👁️"}
              </button>

            </div>

          </div>

          {error && (
            <div className="login-error">
              ⚠️ {error}
            </div>
          )}

          <button
            className="login-button"
            type="submit"
            disabled={loading}
          >
            {loading
              ? "Memproses..."
              : "Masuk ke Portal"}

            {!loading && (
              <span>
                →
              </span>
            )}
          </button>

        </form>

        <div className="demo-account">
          <strong>
            Gunakan akun yang telah terdaftar
          </strong>
        </div>

        <div className="login-footer">
          Copyright © 2026 Portal Helpdesk IT
          Bumi Siak Pusako
        </div>

      </div>

    </div>
  );
}

export default Login;
import { useState } from "react";
import { supabase } from "../lib/supabaseClient";

function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    if (!username || !password) {
      setError("Username dan password wajib diisi.");
      return;
    }

    setLoading(true);

    try {
      /*
       * Untuk tahap awal:
       * input Username digunakan sebagai EMAIL.
       *
       * Contoh:
       * username: admin@bsp.co.id
       * password: ********
       */

      const { data, error } =
        await supabase.auth.signInWithPassword({
          email: username.trim(),
          password,
        });

      if (error) {
        console.error("Login Supabase error:", error);

        if (
          error.message === "Invalid login credentials"
        ) {
          setError(
            "Email atau password salah."
          );
        } else {
          setError(
            error.message ||
              "Login gagal. Silakan coba lagi."
          );
        }

        return;
      }

      if (!data?.user) {
        setError(
          "Login gagal. Data pengguna tidak ditemukan."
        );
        return;
      }

      /*
       * Login berhasil
       */
      setError("");
      onLogin(data.user);
    } catch (err) {
      console.error("Login error:", err);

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
                type="email"
                placeholder="Masukkan email"
                value={username}
                onChange={(e) =>
                  setUsername(e.target.value)
                }
                disabled={loading}
                autoComplete="username"
              />
            </div>
          </div>

          <div className="form-group">
            <label>Password</label>

            <div className="input-with-icon">
              <span>🔐</span>

              <input
                type={
                  showPassword
                    ? "text"
                    : "password"
                }
                placeholder="Masukkan password"
                value={password}
                onChange={(e) =>
                  setPassword(e.target.value)
                }
                disabled={loading}
                autoComplete="current-password"
              />

              <button
                type="button"
                className="show-password"
                onClick={() =>
                  setShowPassword(
                    !showPassword
                  )
                }
                disabled={loading}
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

            {!loading && <span>→</span>}
          </button>
        </form>

        <div className="demo-account">
          <strong>Login menggunakan akun terdaftar</strong>
          <span>
            Gunakan email dan password akun
            Supabase Auth.
          </span>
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
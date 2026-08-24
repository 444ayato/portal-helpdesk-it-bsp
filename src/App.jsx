import { useState, useEffect } from "react";
import { supabase } from "./lib/supabaseClient";
import { testSupabaseConnection } from "./lib/testSupabase";

import Login from "./pages/Login";
import Layout from "./components/Layout";

// ================================
// DASHBOARD
// ================================
import Dashboard from "./pages/Dashboard/Dashboard";

// ================================
// PHONEBOOK
// ================================
import PhoneInOut from "./pages/Phonebook/PhoneInOut";
import LogPhone from "./pages/Phonebook/LogPhone";
import Pegawai from "./pages/Phonebook/Pegawai";
import Sekretaris from "./pages/Phonebook/Sekretaris";
import Emergency from "./pages/Phonebook/Emergency";

// ================================
// TICKETING
// ================================
import SemuaTiket from "./pages/Ticketing/SemuaTiket";
import Petugas from "./pages/Ticketing/Petugas";
import LogTicket from "./pages/Ticketing/LogTicket";
import LaporanTiket from "./pages/Ticketing/LaporanTiket";
import Inbox from "./pages/Ticketing/Inbox";

function App() {
  /*
  |--------------------------------------------------------------------------
  | LOGIN
  |--------------------------------------------------------------------------
  */

  const [isLoggedIn, setIsLoggedIn] =
    useState(false);

  const [loadingAuth, setLoadingAuth] =
    useState(true);

  const [currentUser, setCurrentUser] =
    useState(null);

  /*
  |--------------------------------------------------------------------------
  | CURRENT PAGE
  |--------------------------------------------------------------------------
  */

  const [currentPage, setCurrentPage] =
    useState("dashboard");

  /*
  |--------------------------------------------------------------------------
  | SUPABASE AUTH SESSION
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    let mounted = true;

    const checkSession = async () => {
      const {
        data,
        error,
      } = await supabase.auth.getSession();

      if (error) {
        console.error(
          "Supabase session error:",
          error
        );
      }

      if (!mounted) return;

      if (data?.session?.user) {
        setCurrentUser(
          data.session.user
        );

        setIsLoggedIn(true);
      } else {
        setCurrentUser(null);
        setIsLoggedIn(false);
      }

      setLoadingAuth(false);
    };

    checkSession();

    /*
     * Memantau perubahan login/logout
     */
    const {
      data: authListener,
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!mounted) return;

        if (session?.user) {
          setCurrentUser(
            session.user
          );

          setIsLoggedIn(true);
        } else {
          setCurrentUser(null);
          setIsLoggedIn(false);
        }
      }
    );

    return () => {
      mounted = false;

      authListener?.subscription?.unsubscribe();
    };
  }, []);

  /*
  |--------------------------------------------------------------------------
  | TEST SUPABASE
  |--------------------------------------------------------------------------
  |
  | Untuk sementara tetap kita pertahankan karena kamu
  | sedang melakukan tahap pengujian koneksi Supabase.
  |
  */

  useEffect(() => {
    testSupabaseConnection();
  }, []);

  /*
  |--------------------------------------------------------------------------
  | LOGIN HANDLER
  |--------------------------------------------------------------------------
  */

  const handleLogin = (user) => {
    setCurrentUser(user);

    setIsLoggedIn(true);

    setCurrentPage("dashboard");
  };

  /*
  |--------------------------------------------------------------------------
  | LOGOUT HANDLER
  |--------------------------------------------------------------------------
  */

  const handleLogout = async () => {
    const { error } =
      await supabase.auth.signOut();

    if (error) {
      console.error(
        "Logout error:",
        error
      );

      return;
    }

    setCurrentUser(null);

    setIsLoggedIn(false);

    setCurrentPage("dashboard");
  };

  /*
  |--------------------------------------------------------------------------
  | RENDER PAGE
  |--------------------------------------------------------------------------
  */

  const renderPage = () => {
    switch (currentPage) {
      // ================================
      // DASHBOARD
      // ================================

      case "dashboard":
        return <Dashboard />;

      // ================================
      // PHONEBOOK
      // ================================

      case "phone-in-out":
        return <PhoneInOut />;

      case "log-phone":
        return <LogPhone />;

      case "pegawai":
        return <Pegawai />;

      case "sekretaris":
        return <Sekretaris />;

      case "emergency":
        return <Emergency />;

      // ================================
      // TICKETING
      // ================================

      case "semua-tiket":
        return <SemuaTiket />;

      case "petugas":
        return <Petugas />;

      case "log-ticket":
        return <LogTicket />;

      case "laporan-tiket":
        return <LaporanTiket />;

      case "inbox":
        return <Inbox />;

      // ================================
      // DEFAULT
      // ================================

      default:
        return <Dashboard />;
    }
  };

  /*
  |--------------------------------------------------------------------------
  | LOADING SESSION
  |--------------------------------------------------------------------------
  */

  if (loadingAuth) {
    return (
      <div className="login-page">
        <div className="login-card">
          <div className="login-heading">
            <span className="login-icon">
              🎫
            </span>

            <h1>IT Helpdesk Portal</h1>

            <p>
              Memeriksa sesi login...
            </p>
          </div>
        </div>
      </div>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | LOGIN PAGE
  |--------------------------------------------------------------------------
  */

  if (!isLoggedIn) {
    return (
      <Login
        onLogin={handleLogin}
      />
    );
  }

  /*
  |--------------------------------------------------------------------------
  | MAIN APPLICATION
  |--------------------------------------------------------------------------
  */

  return (
    <Layout
      currentPage={currentPage}
      setCurrentPage={setCurrentPage}
      onLogout={handleLogout}
      currentUser={currentUser}
    >
      {renderPage()}
    </Layout>
  );
}

export default App;
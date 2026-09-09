import {
  useCallback,
  useEffect,
  useState,
} from "react";

import { supabase } from "./lib/supabaseClient";

import {
  getCurrentUserRole,
} from "./lib/userRole";

import Login from "./pages/Login";
import Layout from "./components/Layout";

import Dashboard from "./pages/Dashboard/Dashboard";

import PhoneInOut from "./pages/Phonebook/PhoneInOut";
import LogPhone from "./pages/Phonebook/LogPhone";
import Pegawai from "./pages/Phonebook/Pegawai";
import Sekretaris from "./pages/Phonebook/Sekretaris";
import Emergency from "./pages/Phonebook/Emergency";

import SemuaTiket from "./pages/Ticketing/SemuaTiket";
import Petugas from "./pages/Ticketing/Petugas";
import LogTicket from "./pages/Ticketing/LogTicket";
import LaporanTiket from "./pages/Ticketing/LaporanTiket";
import Inbox from "./pages/Ticketing/Inbox";

import Technicians from "./pages/Admin/Technicians";

function App() {
  const [isLoggedIn, setIsLoggedIn] =
    useState(false);

  const [loadingAuth, setLoadingAuth] =
    useState(true);

  const [currentUser, setCurrentUser] =
    useState(null);

  const [userRole, setUserRole] =
    useState(null);

  const [loadingRole, setLoadingRole] =
    useState(false);

  const [currentPage, setCurrentPage] =
    useState("dashboard");

  // ============================================================
  // NORMALISASI ROLE
  // ============================================================

  const normalizeRole = (role) => {
    return String(role || "")
      .trim()
      .toLowerCase();
  };

  // ============================================================
  // LOAD ROLE USER
  // ============================================================

  const loadUserRole = useCallback(
    async () => {
      setLoadingRole(true);

      try {
        const role =
          await getCurrentUserRole();

        const normalizedRole =
          normalizeRole(role);

        setUserRole(
          normalizedRole || null
        );

        return normalizedRole || null;
      } catch (error) {
        console.error(
          "Gagal memuat role user:",
          error
        );

        setUserRole(null);

        return null;
      } finally {
        setLoadingRole(false);
      }
    },
    []
  );

  // ============================================================
  // CEK SESSION SUPABASE
  // ============================================================

  useEffect(() => {
    let mounted = true;

    const checkSession = async () => {
      try {
        setLoadingAuth(true);

        const {
          data,
          error,
        } =
          await supabase.auth.getSession();

        if (error) {
          throw error;
        }

        if (!mounted) {
          return;
        }

        const user =
          data?.session?.user ?? null;

        // --------------------------------------------------------
        // TIDAK ADA SESSION
        // --------------------------------------------------------

        if (!user) {
          setCurrentUser(null);
          setUserRole(null);
          setIsLoggedIn(false);
          setCurrentPage("dashboard");

          return;
        }

        // --------------------------------------------------------
        // ADA SESSION
        // --------------------------------------------------------

        setCurrentUser(user);
        setIsLoggedIn(true);

        await loadUserRole();
      } catch (error) {
        console.error(
          "Check session error:",
          error
        );

        if (!mounted) {
          return;
        }

        setCurrentUser(null);
        setUserRole(null);
        setIsLoggedIn(false);
        setCurrentPage("dashboard");
      } finally {
        if (mounted) {
          setLoadingAuth(false);
        }
      }
    };

    checkSession();

    // ==========================================================
    // AUTH STATE LISTENER
    // ==========================================================

    const {
      data: authListener,
    } =
      supabase.auth.onAuthStateChange(
        (event, session) => {
          if (!mounted) {
            return;
          }

          const user =
            session?.user ?? null;

          // ------------------------------------------------------
          // USER LOGIN / SESSION AKTIF
          // ------------------------------------------------------

          if (user) {
            setCurrentUser(user);
            setIsLoggedIn(true);

            if (
              event === "SIGNED_IN" ||
              event === "TOKEN_REFRESHED" ||
              event === "USER_UPDATED"
            ) {
              window.setTimeout(
                () => {
                  if (!mounted) {
                    return;
                  }

                  loadUserRole();
                },
                0
              );
            }

            return;
          }

          // ------------------------------------------------------
          // USER LOGOUT / SESSION HILANG
          // ------------------------------------------------------

          setCurrentUser(null);
          setUserRole(null);
          setIsLoggedIn(false);
          setCurrentPage("dashboard");
        }
      );

    return () => {
      mounted = false;

      authListener?.subscription?.unsubscribe();
    };
  }, [loadUserRole]);

  // ============================================================
  // HANDLE LOGIN
  // ============================================================

  const handleLogin = async (user) => {
    setCurrentUser(user);
    setIsLoggedIn(true);
    setCurrentPage("dashboard");

    await loadUserRole();
  };

  // ============================================================
  // HANDLE LOGOUT
  // ============================================================

  const handleLogout = async () => {
    try {
      const {
        error,
      } =
        await supabase.auth.signOut();

      if (error) {
        console.error(
          "Logout error:",
          error
        );

        return;
      }

      setCurrentUser(null);
      setUserRole(null);
      setIsLoggedIn(false);
      setCurrentPage("dashboard");
    } catch (error) {
      console.error(
        "Logout exception:",
        error
      );
    }
  };

  // ============================================================
  // HANDLE PAGE CHANGE
  // ============================================================

  const handlePageChange = (page) => {
    const normalizedRole =
      normalizeRole(userRole);

    // ----------------------------------------------------------
    // PROTEKSI HALAMAN ADMIN
    // ----------------------------------------------------------

    if (
      page === "admin-technicians" &&
      normalizedRole !== "admin"
    ) {
      setCurrentPage("dashboard");

      return;
    }

    setCurrentPage(page);
  };

  // ============================================================
  // RENDER PAGE
  // ============================================================

  const renderPage = () => {
    switch (currentPage) {
      case "dashboard":
        return <Dashboard />;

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

      case "admin-technicians": {
        const normalizedRole =
          normalizeRole(userRole);

        if (
          normalizedRole === "admin"
        ) {
          return <Technicians />;
        }

        return <Dashboard />;
      }

      default:
        return <Dashboard />;
    }
  };

  // ============================================================
  // LOADING AUTH / ROLE
  // ============================================================

  if (
    loadingAuth ||
    loadingRole
  ) {
    return (
      <div className="login-page">
        <div className="login-card">
          <div className="login-heading">
            <span className="login-icon">
              🎫
            </span>

            <h1>
              IT Helpdesk Portal
            </h1>

            <p>
              Memeriksa akun dan hak akses...
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================
  // BELUM LOGIN
  // ============================================================

  if (!isLoggedIn) {
    return (
      <Login
        onLogin={handleLogin}
      />
    );
  }

  // ============================================================
  // MAIN APPLICATION
  // ============================================================

  return (
    <Layout
      currentPage={currentPage}
      setCurrentPage={handlePageChange}
      onLogout={handleLogout}
      currentUser={currentUser}
      userRole={userRole}
    >
      {renderPage()}
    </Layout>
  );
}

export default App;
import { useState, useEffect } from "react";
import { supabase } from "./lib/supabaseClient";
import { testSupabaseConnection } from "./lib/testSupabase";
import { getCurrentUserRole } from "./lib/userRole";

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

// ================================
// ADMIN
// ================================
import Technicians from "./pages/Admin/Technicians";

function App() {
  // ==========================================
  // AUTH STATE
  // ==========================================

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loadingAuth, setLoadingAuth] = useState(true);

  const [currentUser, setCurrentUser] = useState(null);

  // ==========================================
  // ROLE STATE
  // ==========================================

  const [userRole, setUserRole] = useState(null);
  const [loadingRole, setLoadingRole] = useState(false);

  // ==========================================
  // CURRENT PAGE
  // ==========================================

  const [currentPage, setCurrentPage] = useState("dashboard");

  // ==========================================
  // LOAD USER ROLE
  // ==========================================

  const loadUserRole = async () => {
    setLoadingRole(true);

    try {
      const role = await getCurrentUserRole();

      console.log("Current role:", role);

      setUserRole(role);

      return role;
    } catch (error) {
      console.error("Gagal memuat role:", error);

      setUserRole(null);

      return null;
    } finally {
      setLoadingRole(false);
    }
  };

  // ==========================================
  // SUPABASE AUTH SESSION
  // ==========================================

  useEffect(() => {
    let mounted = true;

    const checkSession = async () => {
      try {
        const { data, error } =
          await supabase.auth.getSession();

        if (error) {
          console.error(
            "Supabase session error:",
            error
          );
        }

        if (!mounted) return;

        const user = data?.session?.user;

        // ======================================
        // USER SUDAH LOGIN
        // ======================================

        if (user) {
          console.log(
            "Current user:",
            user.email
          );

          setCurrentUser(user);
          setIsLoggedIn(true);

          await loadUserRole();
        }

        // ======================================
        // BELUM LOGIN
        // ======================================

        else {
          setCurrentUser(null);
          setUserRole(null);
          setIsLoggedIn(false);
        }
      } catch (error) {
        console.error(
          "Check session error:",
          error
        );

        if (!mounted) return;

        setCurrentUser(null);
        setUserRole(null);
        setIsLoggedIn(false);
      } finally {
        if (mounted) {
          setLoadingAuth(false);
        }
      }
    };

    checkSession();

    // ==========================================
    // AUTH STATE LISTENER
    // ==========================================

    const {
      data: authListener,
    } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;

        if (session?.user) {
          const user = session.user;

          console.log(
            "Auth state changed:",
            event,
            user.email
          );

          setCurrentUser(user);
          setIsLoggedIn(true);

          await loadUserRole();
        } else {
          console.log(
            "Auth state: logged out"
          );

          setCurrentUser(null);
          setUserRole(null);
          setIsLoggedIn(false);
          setCurrentPage("dashboard");
        }
      }
    );

    // ==========================================
    // CLEANUP
    // ==========================================

    return () => {
      mounted = false;

      authListener?.subscription?.unsubscribe();
    };
  }, []);

  // ==========================================
  // TEST SUPABASE CONNECTION
  // ==========================================

  useEffect(() => {
    testSupabaseConnection();
  }, []);

  // ==========================================
  // LOGIN HANDLER
  // ==========================================

  const handleLogin = async (user) => {
    console.log(
      "Login berhasil:",
      user?.email
    );

    setCurrentUser(user);
    setIsLoggedIn(true);
    setCurrentPage("dashboard");

    await loadUserRole();
  };

  // ==========================================
  // LOGOUT HANDLER
  // ==========================================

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
    setUserRole(null);
    setIsLoggedIn(false);
    setCurrentPage("dashboard");
  };

  // ==========================================
  // PAGE ACCESS PROTECTION
  // ==========================================

  const handlePageChange = (page) => {
    // ========================================
    // HALAMAN ADMIN
    // ========================================

    if (
      page === "admin-technicians" &&
      userRole !== "admin"
    ) {
      console.warn(
        "Akses ditolak. Halaman ini hanya untuk administrator."
      );

      setCurrentPage("dashboard");

      return;
    }

    setCurrentPage(page);
  };

  // ==========================================
  // RENDER PAGE
  // ==========================================

  const renderPage = () => {
    switch (currentPage) {
      // ======================================
      // DASHBOARD
      // ======================================

      case "dashboard":
        return <Dashboard />;

      // ======================================
      // PHONEBOOK
      // ======================================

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

      // ======================================
      // TICKETING
      // ======================================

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

      // ======================================
      // ADMIN
      // ======================================

      case "admin-technicians":
        if (userRole !== "admin") {
          return <Dashboard />;
        }

        return <Technicians />;

      // ======================================
      // DEFAULT
      // ======================================

      default:
        return <Dashboard />;
    }
  };

  // ==========================================
  // LOADING
  // ==========================================

  if (loadingAuth || loadingRole) {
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

  // ==========================================
  // LOGIN PAGE
  // ==========================================

  if (!isLoggedIn) {
    return (
      <Login
        onLogin={handleLogin}
      />
    );
  }

  // ==========================================
  // MAIN APPLICATION
  // ==========================================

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
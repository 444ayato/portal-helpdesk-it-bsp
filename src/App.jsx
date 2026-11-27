import { useCallback, useEffect, useState } from "react";
import { supabase } from "./lib/supabaseClient";
import { getCurrentUserRole } from "./lib/userRole";

import Login from "./pages/Login";
import Layout from "./components/Layout";

import Dashboard from "./pages/Dashboard/Dashboard";
import PhoneInOut from "./pages/Phonebook/PhoneInOut";
import LogPhone from "./pages/Phonebook/LogPhone";
import Emergency from "./pages/Phonebook/Emergency";

import Pegawai from "./pages/Data Pegawai/Pegawai";
import Sekretaris from "./pages/Data Pegawai/Sekretaris";
import Petugas from "./pages/Data Pegawai/Petugas";

import SemuaTiket from "./pages/Ticketing/SemuaTiket";
import LogTicket from "./pages/Ticketing/LogTicket";
import LaporanTiket from "./pages/Ticketing/LaporanTiket";
import Inbox from "./pages/Ticketing/Inbox";

import DashboardUser from "./pages/User/DashboardUser";
import TiketSaya from "./pages/User/TiketSaya";
import InboxUser from "./pages/User/InboxUser";

function normalizeRole(role) {
  const value = String(role || "")
    .trim()
    .toLowerCase();

  if (value === "admin") {
    return "admin";
  }

  if (value === "user") {
    return "user";
  }

  return null;
}

function App() {
  const [session, setSession] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);

  const [userRole, setUserRole] = useState(null);
  const [currentPage, setCurrentPage] = useState("dashboard");

  const [loading, setLoading] = useState(true);
  const [authChecking, setAuthChecking] = useState(false);

  const loadUserRole = useCallback(async (user) => {
    if (!user?.id) {
      setUserRole(null);
      return null;
    }

    try {
      const role = await getCurrentUserRole(user);
      const normalizedRole = normalizeRole(role);

      setUserRole(normalizedRole);

      return normalizedRole;
    } catch (error) {
      console.error("Load user role error:", error);

      setUserRole(null);

      return null;
    }
  }, []);

  const clearAuthState = useCallback(() => {
    setSession(null);
    setCurrentUser(null);
    setUserRole(null);
    setCurrentPage("dashboard");
  }, []);

  const loadSession = useCallback(async () => {
    setLoading(true);

    try {
      const {
        data: { session: activeSession },
        error,
      } = await supabase.auth.getSession();

      if (error) {
        throw error;
      }

      if (!activeSession?.user) {
        clearAuthState();
        return;
      }

      const user = activeSession.user;

      setSession(activeSession);
      setCurrentUser(user);

      const role = await loadUserRole(user);

      if (!role) {
        await supabase.auth.signOut();
        clearAuthState();
        return;
      }

      setCurrentPage(
        role === "admin"
          ? "dashboard"
          : "user-dashboard"
      );
    } catch (error) {
      console.error("Session load error:", error);

      clearAuthState();
    } finally {
      setLoading(false);
    }
  }, [clearAuthState, loadUserRole]);

  useEffect(() => {
    loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      async (event, activeSession) => {
        if (event === "SIGNED_OUT") {
          clearAuthState();
          return;
        }

        if (
          event === "SIGNED_IN" ||
          event === "TOKEN_REFRESHED" ||
          event === "USER_UPDATED"
        ) {
          const user = activeSession?.user || null;

          if (!user) {
            clearAuthState();
            return;
          }

          setSession(activeSession);
          setCurrentUser(user);

          const role = await loadUserRole(user);

          if (!role) {
            await supabase.auth.signOut();
            clearAuthState();
            return;
          }

          setCurrentPage(
            role === "admin"
              ? "dashboard"
              : "user-dashboard"
          );
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [
    loadSession,
    loadUserRole,
    clearAuthState,
  ]);

  const handleLogin = async (user) => {
    if (!user?.id) {
      return;
    }

    setAuthChecking(true);

    try {
      const {
        data: {
          session: activeSession,
        },
      } = await supabase.auth.getSession();

      if (!activeSession?.user) {
        throw new Error("Session login tidak ditemukan.");
      }

      setSession(activeSession);
      setCurrentUser(user);

      const role = await loadUserRole(user);

      if (!role) {
        await supabase.auth.signOut();
        clearAuthState();
        return;
      }

      setCurrentPage(
        role === "admin"
          ? "dashboard"
          : "user-dashboard"
      );
    } catch (error) {
      console.error("Login role check error:", error);

      await supabase.auth.signOut();

      clearAuthState();
    } finally {
      setAuthChecking(false);
    }
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      clearAuthState();
    }
  };

  const handlePageChange = (page) => {
    if (userRole === "admin") {
      const adminPages = [
        "dashboard",
        "phone-in-out",
        "log-phone",
        "emergency",
        "pegawai",
        "sekretaris",
        "petugas",
        "semua-tiket",
        "log-ticket",
        "laporan-tiket",
        "inbox",
      ];

      if (!adminPages.includes(page)) {
        setCurrentPage("dashboard");
        return;
      }

      setCurrentPage(page);
      return;
    }

    if (userRole === "user") {
      const userPages = [
        "user-dashboard",
        "user-tickets",
        "user-inbox",
        "phone-in-out",
        "log-phone",
        "emergency",
      ];

      if (!userPages.includes(page)) {
        setCurrentPage("user-dashboard");
        return;
      }

      setCurrentPage(page);
      return;
    }

    clearAuthState();
  };

  const renderAdminPage = () => {
    switch (currentPage) {
      case "dashboard":
        return <Dashboard />;

      case "phone-in-out":
        return <PhoneInOut />;

      case "log-phone":
        return <LogPhone />;

      case "emergency":
        return <Emergency />;

      case "pegawai":
        return <Pegawai />;

      case "sekretaris":
        return <Sekretaris />;

      case "petugas":
        return <Petugas />;

      case "semua-tiket":
        return <SemuaTiket />;

      case "log-ticket":
        return <LogTicket />;

      case "laporan-tiket":
        return <LaporanTiket />;

      case "inbox":
        return <Inbox />;

      default:
        return <Dashboard />;
    }
  };

  const renderUserPage = () => {
    switch (currentPage) {
      case "user-dashboard":
        return <DashboardUser />;

      case "user-tickets":
        return <TiketSaya />;

      case "user-inbox":
        return <InboxUser />;

      case "phone-in-out":
        return <PhoneInOut />;

      case "log-phone":
        return <LogPhone />;

      case "emergency":
        return <Emergency />;

      default:
        return <DashboardUser />;
    }
  };

  if (loading || authChecking) {
    return (
      <div className="app-loading-screen">
        <div className="app-loading-card">
          <div
            className="app-loading-spinner"
            aria-hidden="true"
          />

          <strong>
            {authChecking
              ? "Memeriksa akses..."
              : "Memuat aplikasi..."}
          </strong>

          <span>
            Mohon tunggu sebentar.
          </span>
        </div>

        <style>{APP_LOADING_STYLES}</style>
      </div>
    );
  }

  if (!session || !currentUser || !userRole) {
    return (
      <Login onLogin={handleLogin} />
    );
  }

  return (
    <Layout
      currentPage={currentPage}
      setCurrentPage={handlePageChange}
      onLogout={handleLogout}
      currentUser={currentUser}
      userRole={userRole}
    >
      {userRole === "admin"
        ? renderAdminPage()
        : renderUserPage()}
    </Layout>
  );
}

const APP_LOADING_STYLES = `
  .app-loading-screen {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #f6f8fb;
    font-family:
      Inter,
      ui-sans-serif,
      system-ui,
      -apple-system,
      BlinkMacSystemFont,
      "Segoe UI",
      sans-serif;
  }

  .app-loading-card {
    width: 260px;
    padding: 28px;
    border: 1px solid #e5e7eb;
    border-radius: 14px;
    background: #fff;
    text-align: center;
    box-shadow:
      0 10px 30px
      rgba(15, 23, 42, 0.06);
  }

  .app-loading-spinner {
    width: 28px;
    height: 28px;
    margin: 0 auto 14px;
    border: 3px solid #e5e7eb;
    border-top-color: #2563eb;
    border-radius: 50%;
    animation:
      app-loading-spin
      0.8s linear infinite;
  }

  @keyframes app-loading-spin {
    to {
      transform: rotate(360deg);
    }
  }

  .app-loading-card strong {
    display: block;
    color: #172033;
    font-size: 14px;
  }

  .app-loading-card span {
    display: block;
    margin-top: 5px;
    color: #7b8494;
    font-size: 11px;
  }
`;

export default App;
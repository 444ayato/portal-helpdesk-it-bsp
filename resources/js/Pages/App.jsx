import { useCallback, useEffect, useState } from "react";

import {
  getCurrentUser,
  logout,
} from "@/Services/api";

import Login from "./Login";
import Layout from "@/Components/Layout";
import ToastProvider from "@/Components/Toast";

import Dashboard from "./Dashboard/Dashboard";
import PhoneInOut from "./Phonebook/PhoneInOut";
import LogPhone from "./Phonebook/LogPhone";
import Emergency from "./Phonebook/Emergency";

import Pegawai from "./DataPegawai/Pegawai";
import Sekretaris from "./DataPegawai/Sekretaris";
import Petugas from "./DataPegawai/Petugas";

import SemuaTiket from "./Ticketing/SemuaTiket";
import LogTicket from "./Ticketing/LogTicket";
import LaporanTiket from "./Ticketing/LaporanTiket";
import Inbox from "./Ticketing/Inbox";
import KelolaKategori from "./Ticketing/KelolaKategori";

import DashboardUser from "./User/DashboardUser";
import TiketSaya from "./User/TiketSaya";
import InboxUser from "./User/InboxUser";


/*
|--------------------------------------------------------------------------
| Normalize role
|--------------------------------------------------------------------------
*/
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


/*
|--------------------------------------------------------------------------
| Get user role
|--------------------------------------------------------------------------
*/
function getUserRole(user) {
  if (!user) {
    return null;
  }

  /*
   * Role utama dari API lokal.
   */
  if (user.role) {
    return normalizeRole(user.role);
  }

  /*
   * Fallback apabila API suatu saat
   * mengembalikan role melalui profile.
   */
  if (user.profile?.role) {
    return normalizeRole(
      user.profile.role
    );
  }

  return null;
}


/*
|--------------------------------------------------------------------------
| Create local frontend session object
|--------------------------------------------------------------------------
|
| Session sebenarnya disimpan di server melalui
| cookie:
|
| bsp_helpdesk_session
|
| Object ini hanya digunakan oleh React untuk
| menyimpan user yang sedang aktif.
|
*/
function createLocalSession(user) {
  if (!user) {
    return null;
  }

  return {
    user,
  };
}


/*
|--------------------------------------------------------------------------
| Main App Content
|--------------------------------------------------------------------------
*/
function AppContent() {
  const [session, setSession] = useState(null);

  const [currentUser, setCurrentUser] =
    useState(null);

  const [userRole, setUserRole] =
    useState(null);

  const [currentPage, setCurrentPage] =
    useState("dashboard");

  const [loading, setLoading] =
    useState(true);

  const [authChecking, setAuthChecking] =
    useState(false);


  /*
  |--------------------------------------------------------------------------
  | Clear authentication state
  |--------------------------------------------------------------------------
  */
  const clearAuthState = useCallback(() => {
    setSession(null);
    setCurrentUser(null);
    setUserRole(null);
    setCurrentPage("dashboard");
  }, []);


  /*
  |--------------------------------------------------------------------------
  | Apply authenticated user
  |--------------------------------------------------------------------------
  */
  const applyAuthenticatedUser =
    useCallback(
      (user) => {
        if (!user) {
          clearAuthState();
          return false;
        }

        const role = getUserRole(user);

        if (!role) {
          console.error(
            "Role pengguna tidak valid:",
            user
          );

          clearAuthState();
          return false;
        }

        const localSession =
          createLocalSession(user);

        setSession(localSession);
        setCurrentUser(user);
        setUserRole(role);

        setCurrentPage(
          role === "admin"
            ? "dashboard"
            : "user-dashboard"
        );

        return true;
      },
      [clearAuthState]
    );


  /*
  |--------------------------------------------------------------------------
  | Load existing session
  |--------------------------------------------------------------------------
  |
  | Ketika halaman dibuka:
  |
  | 1. Panggil me.php
  | 2. Jika authenticated=false → tampilkan Login
  | 3. Jika authenticated=true → masuk aplikasi
  |
  | Tidak ada console.error untuk kondisi belum login.
  |--------------------------------------------------------------------------
  */
  const loadSession =
    useCallback(async () => {
      setLoading(true);

      try {
        const result =
          await getCurrentUser();

        /*
         * Belum login adalah kondisi NORMAL.
         *
         * me.php akan mengembalikan:
         *
         * {
         *   success: true,
         *   authenticated: false,
         *   user: null
         * }
         */
        if (
          !result?.authenticated ||
          !result?.user
        ) {
          clearAuthState();
          return;
        }

        const user = result.user;

        const authenticated =
          applyAuthenticatedUser(user);

        if (!authenticated) {
          clearAuthState();
        }
      } catch (error) {
        /*
         * Jangan tampilkan error session awal
         * ke console sebagai error aplikasi.
         *
         * Jika server/API benar-benar bermasalah,
         * aplikasi tetap kembali ke halaman login.
         */
        clearAuthState();
      } finally {
        setLoading(false);
      }
    }, [
      applyAuthenticatedUser,
      clearAuthState,
    ]);


  /*
  |--------------------------------------------------------------------------
  | Check existing login session once
  |--------------------------------------------------------------------------
  */
  useEffect(() => {
    loadSession();
  }, [loadSession]);


  /*
  |--------------------------------------------------------------------------
  | Handle successful login
  |--------------------------------------------------------------------------
  */
  const handleLogin = async (user) => {
    if (!user) {
      clearAuthState();
      return;
    }

    setAuthChecking(true);

    try {
      /*
       * Login.jsx sudah memanggil login.php.
       *
       * Di sini kita hanya validasi user dan role
       * yang diberikan oleh server.
       */
      const authenticated =
        applyAuthenticatedUser(user);

      if (!authenticated) {
        clearAuthState();
        return;
      }

      /*
       * Setelah login berhasil, cek ulang session
       * langsung dari server.
       *
       * Ini memastikan cookie:
       *
       * bsp_helpdesk_session
       *
       * benar-benar aktif.
       */
      const result =
        await getCurrentUser();

      if (
        !result?.authenticated ||
        !result?.user
      ) {
        clearAuthState();
        return;
      }

      const serverUser =
        result.user;

      const serverAuthenticated =
        applyAuthenticatedUser(
          serverUser
        );

      if (!serverAuthenticated) {
        clearAuthState();
      }
    } catch (error) {
      /*
       * Jangan menampilkan detail error teknis
       * ke console pada proses authentication.
       */
      clearAuthState();
    } finally {
      setAuthChecking(false);
    }
  };


  /*
  |--------------------------------------------------------------------------
  | Handle logout
  |--------------------------------------------------------------------------
  */
  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      /*
       * Logout tetap dilanjutkan ke clear state
       * walaupun API gagal.
       */
      console.warn(
        "Logout API tidak dapat diproses."
      );
    } finally {
      clearAuthState();
    }
  };


  /*
  |--------------------------------------------------------------------------
  | Handle page navigation
  |--------------------------------------------------------------------------
  */
  const handlePageChange = (page) => {
    /*
     * ADMIN
     */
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
        "kelola-kategori",
      ];

      if (!adminPages.includes(page)) {
        setCurrentPage("dashboard");
        return;
      }

      setCurrentPage(page);
      return;
    }


    /*
     * USER
     */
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


    /*
     * Jika role tidak valid,
     * kembali ke kondisi belum login.
     */
    clearAuthState();
  };


  /*
  |--------------------------------------------------------------------------
  | Render Admin Page
  |--------------------------------------------------------------------------
  */
  const renderAdminPage = () => {
    switch (currentPage) {
      case "dashboard":
  return <Dashboard setCurrentPage={handlePageChange} />;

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
        return <Inbox setCurrentPage={handlePageChange} />;

      case "kelola-kategori":
        return <KelolaKategori />;

      default:
        return <Dashboard />;
    }
  };


  /*
  |--------------------------------------------------------------------------
  | Render User Page
  |--------------------------------------------------------------------------
  */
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


  /*
  |--------------------------------------------------------------------------
  | Loading screen
  |--------------------------------------------------------------------------
  */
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

        <style>
          {APP_LOADING_STYLES}
        </style>
      </div>
    );
  }


  /*
  |--------------------------------------------------------------------------
  | Belum login → Login Page
  |--------------------------------------------------------------------------
  */
  if (
    !session ||
    !currentUser ||
    !userRole
  ) {
    return (
      <Login
        onLogin={handleLogin}
      />
    );
  }


  /*
  |--------------------------------------------------------------------------
  | Authenticated application
  |--------------------------------------------------------------------------
  */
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


/*
|--------------------------------------------------------------------------
| Loading screen styles
|--------------------------------------------------------------------------
*/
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


/*
|--------------------------------------------------------------------------
| App Wrapper
|--------------------------------------------------------------------------
|
| ToastProvider membungkus seluruh aplikasi,
| sehingga semua halaman dapat menggunakan:
|
| const { success, error, warning, info } = useToast();
|
|--------------------------------------------------------------------------
*/
function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
}

export default App;
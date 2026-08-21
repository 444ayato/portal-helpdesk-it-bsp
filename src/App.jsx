import { useState } from "react";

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

  const [isLoggedIn, setIsLoggedIn] = useState(false);

  /*
  |--------------------------------------------------------------------------
  | CURRENT PAGE
  |--------------------------------------------------------------------------
  |
  | Semua nama halaman harus konsisten dengan Sidebar.
  |
  */

  const [currentPage, setCurrentPage] =
    useState("dashboard");

  /*
  |--------------------------------------------------------------------------
  | LOGIN HANDLER
  |--------------------------------------------------------------------------
  */

  const handleLogin = () => {
    setIsLoggedIn(true);

    // Setelah login masuk Dashboard
    setCurrentPage("dashboard");
  };

  /*
  |--------------------------------------------------------------------------
  | LOGOUT HANDLER
  |--------------------------------------------------------------------------
  */

  const handleLogout = () => {
    setIsLoggedIn(false);

    // Reset halaman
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
    >
      {renderPage()}
    </Layout>
  );
}

export default App;
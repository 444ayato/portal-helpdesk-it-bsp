import Sidebar from "./Sidebar";
import Header from "./Header";

function Layout({
  children,
  currentPage,
  setCurrentPage,
  onLogout,
  currentUser,
  userRole,
}) {
  const handleNavigate = (page) => {
    if (setCurrentPage) {
      setCurrentPage(page);
    }
  };

  return (
    <div className="app-layout">

      {/* ==========================================
          SIDEBAR
      ========================================== */}

      <Sidebar
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        currentUser={currentUser}
        userRole={userRole}
      />


      {/* ==========================================
          MAIN WRAPPER
      ========================================== */}

      <div className="main-wrapper">

        {/* ========================================
            HEADER
        ======================================== */}

        <Header
          onLogout={onLogout}
          onNavigate={handleNavigate}
          currentUser={currentUser}
          userRole={userRole}
        />


        {/* ========================================
            MAIN CONTENT
        ======================================== */}

        <main className="main-content">
          {children}
        </main>


        {/* ========================================
            FOOTER
        ======================================== */}

        <footer className="main-footer">
          Copyright © 2026 Portal Helpdesk IT
          Bumi Siak Pusako
        </footer>

      </div>
    </div>
  );
}

export default Layout;
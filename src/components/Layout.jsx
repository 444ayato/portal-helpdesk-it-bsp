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
      {/* =====================================================
          SIDEBAR
      ===================================================== */}

      <Sidebar
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        currentUser={currentUser}
        userRole={userRole}
      />

      {/* =====================================================
          MAIN AREA
      ===================================================== */}

      <div className="main-wrapper">
        {/* ===================================================
            HEADER
        =================================================== */}

        <Header
          onLogout={onLogout}
          onNavigate={handleNavigate}
          currentUser={currentUser}
          userRole={userRole}
        />

        {/* ===================================================
            CONTENT
        =================================================== */}

        <main className="main-content">
          <div className="content-shell">
            {children}
          </div>
        </main>

        {/* ===================================================
            FOOTER
        =================================================== */}

        <footer className="main-footer">
          <div className="footer-inner">
            <div className="footer-brand">
              <span className="footer-status-dot"></span>

              <span>
                IT Helpdesk System
              </span>
            </div>

            <div className="footer-copy">
              © 2026 PT Bumi Siak Pusako
            </div>

            <div className="footer-version">
              Helpdesk Portal
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default Layout;
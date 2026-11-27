import Sidebar from "./Sidebar";
import SidebarUser from "./SidebarUser";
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

  const normalizedRole =
    String(userRole || "user")
      .trim()
      .toLowerCase();

  const isAdmin =
    normalizedRole === "admin";

  return (
    <div className="app-layout">
      {isAdmin ? (
        <Sidebar
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          currentUser={currentUser}
          userRole={normalizedRole}
        />
      ) : (
        <SidebarUser
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          currentUser={currentUser}
          userRole={normalizedRole}
        />
      )}

      <div className="main-wrapper">
        <Header
          onLogout={onLogout}
          onNavigate={handleNavigate}
          currentUser={currentUser}
          userRole={normalizedRole}
        />

        <main className="main-content">
          <div className="content-shell">
            {children}
          </div>
        </main>

        <footer className="main-footer">
          <div className="footer-inner">
            <div className="footer-brand">
              <span
                className="footer-status-dot"
                aria-hidden="true"
              />

              <span>
                IT Helpdesk System
              </span>
            </div>

            <div className="footer-copy">
              © 2026 PT Bumi Siak Pusako
            </div>

            <div className="footer-version">
              {isAdmin
                ? "Administrator Portal"
                : "User Portal"}
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default Layout;
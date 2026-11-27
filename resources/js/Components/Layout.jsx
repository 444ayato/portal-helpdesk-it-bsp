import { useEffect, useRef } from "react";
import { usePage, router } from "@inertiajs/react";
import Sidebar from "./Sidebar";
import SidebarUser from "./SidebarUser";
import Header from "./Header";
import { useToast } from "./Toast";
import { logout } from "@/Services/api";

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

function inferCurrentPage(component = "", url = "") {
  if (component.includes("Dashboard")) return component.includes("User") ? "user-dashboard" : "dashboard";
  if (component.includes("SemuaTiket")) return "semua-tiket";
  if (component.includes("TiketSaya")) return "user-tickets";
  if (component.includes("LogTicket")) return "log-ticket";
  if (component.includes("LaporanTiket")) return "laporan-tiket";
  if (component.includes("KelolaKategori")) return "kelola-kategori";
  if (component.includes("InboxUser")) return "user-inbox";
  if (component.includes("Inbox")) return "inbox";
  if (component.includes("Pegawai")) return "pegawai";
  if (component.includes("Sekretaris")) return "sekretaris";
  if (component.includes("Petugas")) return "petugas";
  if (component.includes("PhoneInOut")) return "phone-in-out";
  if (component.includes("LogPhone")) return url.includes("user") ? "user-phone-logs" : "log-phone";
  if (component.includes("Emergency")) return url.includes("user") ? "user-emergency" : "emergency";
  return "";
}

function Layout({
  children,
  currentPage,
  setCurrentPage,
  onLogout,
  currentUser,
  userRole,
}) {
  const page = usePage();
  const { auth, flash } = page.props;
  const { success, error } = useToast();
  const lastFlashRef = useRef(null);

  /*
   * Sinkronisasi Flash Message Laravel dengan Toast otomatis
   */
  useEffect(() => {
    if (!flash || flash === lastFlashRef.current) {
      return;
    }

    if (flash.success) {
      success(flash.success);
    }

    if (flash.error) {
      error(flash.error);
    }

    lastFlashRef.current = flash;
  }, [flash, success, error]);

  const resolvedUser = currentUser || auth?.user;
  const resolvedRole = userRole || resolvedUser?.role;
  const normalizedRole = normalizeRole(resolvedRole);

  const resolvedCurrentPage = currentPage || inferCurrentPage(page.component, page.url);

  const defaultLogout = () => {
    router.post("/logout");
  };

  const handleLogout = onLogout || defaultLogout;

  const handleNavigate = (pageTarget) => {
    if (setCurrentPage) {
      setCurrentPage(pageTarget);
    } else {
      const routeMap = {
        dashboard: "/admin/dashboard",
        "semua-tiket": "/admin/semua-tiket",
        "log-ticket": "/admin/log-ticket",
        "laporan-tiket": "/admin/laporan-tiket",
        inbox: "/admin/inbox",
        "kelola-kategori": "/admin/kelola-kategori",
        pegawai: "/admin/pegawai",
        sekretaris: "/admin/sekretaris",
        petugas: "/admin/petugas",
        "phone-in-out": "/admin/phone-in-out",
        "log-phone": "/admin/log-phone",
        emergency: "/admin/emergency",
        "user-dashboard": "/dashboard",
        "user-tickets": "/tiket-saya",
        "user-inbox": "/inbox",
      };
      if (routeMap[pageTarget]) {
        router.visit(routeMap[pageTarget]);
      }
    }
  };

  /*
   * Jika role belum terdeteksi (misal user belum login / session habis),
   * kita kembalikan children saja agar tidak merender shell kosong tanpa role.
   */
  if (!normalizedRole) {
    return children;
  }

  const isAdmin = normalizedRole === "admin";

  return (
    <div className="app-layout">
      {isAdmin ? (
        <Sidebar
          currentPage={resolvedCurrentPage}
          setCurrentPage={handleNavigate}
          currentUser={resolvedUser}
          userRole={normalizedRole}
        />
      ) : (
        <SidebarUser
          currentPage={resolvedCurrentPage}
          setCurrentPage={handleNavigate}
          currentUser={resolvedUser}
          userRole={normalizedRole}
        />
      )}

      <div className="main-wrapper">
        <Header
          onLogout={handleLogout}
          onNavigate={handleNavigate}
          currentUser={resolvedUser}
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
import { getCurrentUser } from "./api";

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

export async function getCurrentUserRole(user = null) {
  try {
    let currentUser = user;

    /*
     * Jika user tidak diberikan dari caller,
     * ambil user dari API session lokal.
     */
    if (!currentUser?.id) {
      const result =
        await getCurrentUser();

      if (
        !result?.success ||
        !result?.user
      ) {
        return null;
      }

      currentUser = result.user;
    }

    if (!currentUser?.id) {
      return null;
    }

    /*
     * Role sekarang berasal dari PHP API,
     * bukan dari Supabase.
     */
    const role =
      currentUser.role ||
      currentUser.profile?.role ||
      null;

    return normalizeRole(role);
  } catch (error) {
    console.error(
      "User role helper error:",
      error
    );

    return null;
  }
}
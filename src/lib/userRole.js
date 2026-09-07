import { supabase } from "./supabaseClient";

export async function getCurrentUserRole() {
  try {

    const {
      data: {
        user,
      },
      error: userError,
    } =
      await supabase.auth.getUser();

    if (userError) {

      console.error(
        "Gagal mengambil user:",
        userError
      );

      return null;
    }

    if (!user?.id) {
      return null;
    }

    const {
      data,
      error,
    } =
      await supabase
        .from("user_roles")
        .select("role")
        .eq(
          "user_id",
          user.id
        )
        .maybeSingle();

    if (error) {

      console.error(
        "Gagal mengambil role:",
        error
      );

      return null;
    }

    const role =
      data?.role;

    return role
      ? String(role)
          .trim()
          .toLowerCase()
      : null;

  } catch (error) {

    console.error(
      "getCurrentUserRole error:",
      error
    );

    return null;
  }
}
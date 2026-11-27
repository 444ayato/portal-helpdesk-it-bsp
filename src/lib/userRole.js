import { supabase } from "./supabaseClient";

export async function getCurrentUserRole(user = null) {
  try {
    let currentUser = user;

    if (!currentUser?.id) {
      const {
        data: {
          user: authUser,
        },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        console.error(
          "Get authenticated user error:",
          userError
        );

        return null;
      }

      currentUser = authUser;
    }

    if (!currentUser?.id) {
      return null;
    }

    const {
      data,
      error,
    } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", currentUser.id)
      .maybeSingle();

    if (error) {
      console.error(
        "Get user role error:",
        error
      );

      return null;
    }

    const role = data?.role;

    if (!role) {
      return "user";
    }

    return String(role)
      .trim()
      .toLowerCase();
  } catch (error) {
    console.error(
      "User role helper error:",
      error
    );

    return null;
  }
}
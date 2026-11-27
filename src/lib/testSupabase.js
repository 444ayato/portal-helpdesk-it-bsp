import { supabase } from "./supabaseClient";

export async function testSupabaseConnection() {
  console.log("Testing Supabase...");

  console.log(
    "Supabase URL:",
    import.meta.env.VITE_SUPABASE_URL
  );

  console.log(
    "Publishable key tersedia:",
    Boolean(
      import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
    )
  );

  const { data, error } =
    await supabase
      .from("employees")
      .select(
        "id, name, jabatan, badge, department"
      )
      .order("name");

  if (error) {
    console.error(
      "Supabase error code:",
      error.code
    );

    console.error(
      "Supabase error message:",
      error.message
    );

    console.error(
      "Supabase error details:",
      error.details
    );

    console.error(
      "Supabase error hint:",
      error.hint
    );

    return;
  }

  console.log(
    "Data employees dari Supabase:",
    data
  );

  console.log(
    "Jumlah employees:",
    data?.length
  );
}
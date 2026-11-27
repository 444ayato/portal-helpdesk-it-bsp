const LARAVEL_BASE_URL =
  typeof window !== "undefined" && window.location.origin
    ? window.location.origin
    : "http://127.0.0.1:8000";
const API_BASE_URL = `${LARAVEL_BASE_URL}/api`;

let csrfPromise = null;

async function ensureCsrfCookie() {
  if (csrfPromise) {
    return csrfPromise;
  }

  csrfPromise = (async () => {
    const response = await fetch(
      `${LARAVEL_BASE_URL}/sanctum/csrf-cookie`,
      {
        method: "GET",
        credentials: "include",
        headers: {
          Accept: "application/json",
        },
      }
    );

    if (!response.ok) {
      throw new Error(
        "Gagal menyiapkan sesi keamanan Laravel. Periksa konfigurasi Sanctum, CORS, dan domain."
      );
    }
  })();

  try {
    await csrfPromise;
  } catch (error) {
    csrfPromise = null;
    throw error;
  }
}

function getXsrfToken() {
  const item = document.cookie
    .split("; ")
    .find((row) => row.startsWith("XSRF-TOKEN="));

  return item
    ? decodeURIComponent(item.split("=").slice(1).join("="))
    : "";
}

function normalizeEndpoint(endpoint) {
  return String(endpoint).replace(/^\/+/, "");
}

async function request(endpoint, options = {}) {
  const normalizedEndpoint = normalizeEndpoint(endpoint);
  const method = (options.method || "GET").toUpperCase();

  const needsCsrf = [
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
  ].includes(method);

  if (needsCsrf) {
    await ensureCsrfCookie();
  }

  const headers = {
    Accept: "application/json",
    ...(options.body !== undefined
      ? { "Content-Type": "application/json" }
      : {}),
    ...(options.headers || {}),
  };

  const xsrf = getXsrfToken();

  if (xsrf && needsCsrf) {
    headers["X-XSRF-TOKEN"] = xsrf;
  }

  const response = await fetch(
    `${API_BASE_URL}/${normalizedEndpoint}`,
    {
      ...options,
      method,
      credentials: "include",
      headers,
    }
  );

  let data = null;

  try {
    data = await response.json();
  } catch {
    // Respons mungkin tidak berisi JSON.
  }

  if (
    response.status === 401 &&
    normalizedEndpoint === "me"
  ) {
    return {
      success: true,
      authenticated: false,
      user: null,
    };
  }

  if (!response.ok) {
    const validationMessage = data?.errors
      ? Object.values(data.errors).flat().join(" ")
      : "";

    throw new Error(
      validationMessage ||
        data?.message ||
        `Request gagal dengan status ${response.status}`
    );
  }

  return data;
}

export async function login(username, password) {
  return request("login", {
    method: "POST",
    body: JSON.stringify({
      username,
      password,
    }),
  });
}

export async function getCurrentUser() {
  return request("me");
}

export async function logout() {
  try {
    return await request("logout", {
      method: "POST",
    });
  } finally {
    csrfPromise = null;
  }
}

export async function apiGet(endpoint) {
  return request(endpoint);
}

export async function apiPost(endpoint, body = {}) {
  return request(endpoint, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function apiPut(endpoint, body = {}) {
  return request(endpoint, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export async function apiPatch(endpoint, body = {}) {
  return request(endpoint, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function apiDelete(endpoint, body = {}) {
  return request(endpoint, {
    method: "DELETE",
    body: JSON.stringify(body),
  });
}

export { API_BASE_URL };

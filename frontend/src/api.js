const BASE = import.meta.env.VITE_API_URL ?? "";

/**
 * Small fetch wrapper. Throws an Error whose `fields` property holds
 * field-level validation messages from Django REST Framework.
 */
export async function api(path, options = {}) {
  const res = await fetch(`${BASE}/api${path}`, {
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    cache: "no-store",
    ...options,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const message =
      body.detail ??
      Object.values(body).flat().join(" ") ??
      `Request failed (${res.status})`;
    const error = new Error(message || `Request failed (${res.status})`);
    error.fields = body;
    throw error;
  }
  return res.json();
}

export const postLead = (payload) =>
  api("/leads/", { method: "POST", body: JSON.stringify(payload) });

export const postChat = (messages) =>
  api("/chat/", { method: "POST", body: JSON.stringify({ messages }) });

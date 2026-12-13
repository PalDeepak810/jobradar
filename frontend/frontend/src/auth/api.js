export async function apiRequest(path, { method = "GET", body, token } = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Error("Cannot reach JobRadar. Make sure the backend is running.");
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const validation = payload.errors && Object.values(payload.errors).join(" ");
    throw new Error(validation || payload.message || "Request failed. Please try again.");
  }
  return payload;
}

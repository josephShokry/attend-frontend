const configuredApiUrl = process.env.NEXT_PUBLIC_ATTEND_API_URL;

export function getApiBase() {
  const configured = (configuredApiUrl || "http://localhost:3000/api").trim();
  const hasProtocol = /^[a-z][a-z\d+.-]*:\/\//i.test(configured);
  const protocol = configured.startsWith("localhost") ? "http" : "https";
  const url = new URL(hasProtocol ? configured : `${protocol}://${configured}`);
  const pathname = url.pathname.replace(/\/+$/, "");

  if (!pathname.endsWith("/api")) url.pathname = `${pathname}/api`;
  return url.toString().replace(/\/$/, "");
}

export function getToken() {
  return typeof window === "undefined" ? null : localStorage.getItem("attend_token");
}

export async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getToken();
  const response = await fetch(`${getApiBase()}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      message = (await response.json()).message || message;
    } catch {
      // Keep the status message when the response body is not JSON.
    }
    throw new Error(message);
  }

  if (response.status === 204) return undefined as T;
  return response.json();
}

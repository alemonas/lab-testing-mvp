/**
 * Thin fetch wrapper shared by every module's http-backed API. Logs the real
 * failure (network error or non-OK status) to the console and re-throws a
 * caller-supplied, patient-facing message — never the raw server error body.
 */
export async function apiGet<T>(path: string, errorMessage: string): Promise<T> {
  const baseUrl = import.meta.env.VITE_API_URL;
  let res: Response;
  try {
    res = await fetch(`${baseUrl}${path}`);
  } catch (err) {
    console.error(`Request to ${path} failed:`, err);
    throw new Error(errorMessage, { cause: err });
  }

  if (!res.ok) {
    console.error(`Request to ${path} failed with status ${res.status}: ${await res.text()}`);
    throw new Error(errorMessage);
  }

  return res.json() as Promise<T>;
}

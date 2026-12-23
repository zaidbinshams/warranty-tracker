/*
 * VITE_API_URL is set when the website is built.
 * The localhost address is only a fallback for
 * local development.
 */
const API_URL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV
    ? "http://localhost:3001"
    : "")
).replace(/\/+$/, "");

/* Free hosting can need about a minute to wake up. */
const TIMEOUT_MS = 2 * 60 * 1000;

const UNREACHABLE_MESSAGE =
  "We couldn't reach the receipt reader. It may still be waking up, so check your connection and try again in a minute, or choose \"Save Without AI\" to keep the receipt on this device.";

export async function sendReceipt(
  file: File
): Promise<unknown> {
  if (!API_URL) {
    throw new Error(UNREACHABLE_MESSAGE);
  }

  const formData = new FormData();

  formData.append("receipt", file);

  let response: Response;

  try {
    response = await fetch(
      `${API_URL}/api/analyze-receipt`,
      {
        method: "POST",
        body: formData,
        signal:
          AbortSignal.timeout(TIMEOUT_MS),
      }
    );
  } catch {
    /* fetch only throws when there was no answer. */
    throw new Error(UNREACHABLE_MESSAGE);
  }

  let data: unknown;

  try {
    data = await response.json();
  } catch {
    throw new Error(UNREACHABLE_MESSAGE);
  }

  if (!response.ok) {
    const serverError =
      typeof data === "object" &&
      data !== null &&
      "error" in data &&
      typeof data.error === "string"
        ? data.error
        : "Receipt analysis failed.";

    throw new Error(
      `${serverError} You can also choose "Save Without AI".`
    );
  }

  return data;
}

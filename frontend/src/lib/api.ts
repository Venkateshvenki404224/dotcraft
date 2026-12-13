/** Thin client for the local FastAPI engine. Every request stays on 127.0.0.1. */

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function readError(res: Response, fallback: string) {
  try {
    const data = await res.json();
    if (typeof data.detail === "string") return data.detail;
    if (Array.isArray(data.detail))
      return data.detail
        .map((d: { msg: string }) => d.msg.replace(/^Value error, /, ""))
        .join(". ");
  } catch {
    /* response had no JSON body */
  }
  return fallback;
}

export async function api<T = unknown>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const isForm = body instanceof FormData;
  const res = await fetch("/api" + path, {
    method,
    headers: isForm || body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  });
  if (!res.ok)
    throw new ApiError(await readError(res, `Request failed (${res.status})`), res.status);
  return res.json();
}

/** Fetch a file and hand it to the browser as a download. */
export async function download(path: string, filename: string) {
  const res = await fetch("/api" + path);
  if (!res.ok)
    throw new ApiError(
      await readError(res, "Export failed. Check the page size and try again."),
      res.status,
    );
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export const errorMessage = (e: unknown) =>
  e instanceof Error ? e.message : "Something went wrong. Try again.";

export const imageUrl = (imageId: string) => `/api/images/${imageId}`;

export const previewUrl = (
  projectId: string,
  mode: "completed" | "template" | "original" | "quantized",
  version: string,
) => `/api/projects/${projectId}/preview/${mode}?v=${encodeURIComponent(version)}`;

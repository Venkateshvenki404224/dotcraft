export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const res = await fetch("/api" + path, {
    method,
    headers:
      body instanceof FormData ? {} : { "Content-Type": "application/json" },
    body:
      body === undefined
        ? undefined
        : body instanceof FormData
          ? body
          : JSON.stringify(body),
  });
  if (!res.ok) {
    let message = "Request failed";
    try {
      const data = await res.json();
      message =
        typeof data.detail === "string"
          ? data.detail
          : JSON.stringify(
              data.detail?.map((d: { msg: string }) => d.msg) ?? data,
            );
    } catch {}
    throw new Error(message);
  }
  return res.json();
}
export async function download(path: string, name: string) {
  const res = await fetch("/api" + path);
  if (!res.ok) {
    const d = await res.json();
    throw new Error(
      typeof d.detail === "string"
        ? d.detail
        : "Export failed. Check the selected page size.",
    );
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function json(status: number, ok: boolean, error?: string): Response {
  return new Response(JSON.stringify(error ? { ok, error } : { ok }), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

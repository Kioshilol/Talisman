export function json(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

/** Uniform 404 while the shop is switched off, so the API does not advertise itself */
export const notFound = () => json({ error: 'not_found' }, 404);

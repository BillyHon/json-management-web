// Standard response envelope helpers (see CLAUDE.md "Standard Response Format")
// Success: { success: true, data, message? }
// Error:   { success: false, message, errors? }

export function ok(c, data = {}, message) {
  const body = { success: true, data };
  if (message) body.message = message;
  return c.json(body, 200);
}

export function created(c, data = {}, message) {
  const body = { success: true, data };
  if (message) body.message = message;
  return c.json(body, 201);
}

export function fail(c, message, status = 400, errors = []) {
  return c.json({ success: false, message, errors }, status);
}

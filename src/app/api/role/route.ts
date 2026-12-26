import { OpenRouterModelClient } from '@/lib/model-client';
import { BadRoleRequest, handleRoleRequest } from '@/lib/run-role';
import { RequestLimiter, ROLES_PER_RUN, RUNS_PER_HOUR } from '@/lib/rate-limit';

// One role per request (D10). Two attempts of up to 85 seconds each, plus a short wait, fit within this limit.
export const maxDuration = 300;
export const runtime = 'nodejs';

const MAX_BODY_CHARS = 60_000;
const limiter = new RequestLimiter(RUNS_PER_HOUR * ROLES_PER_RUN, 60 * 60 * 1000);

/** The visitor's address as the host reports it. Only used to count requests. */
function visitor(request: Request): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown';
}

export async function POST(request: Request): Promise<Response> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return Response.json({ error: 'The server has no model key set up, so no role can run.' }, { status: 503 });
  }

  const limit = limiter.allow(visitor(request));
  if (!limit.allowed) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSeconds / 60));
    return Response.json(
      { error: `This connection has reached the limit of ${RUNS_PER_HOUR} runs an hour. Try again in about ${minutes} minutes.` },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  const text = await request.text();
  if (text.length > MAX_BODY_CHARS) {
    return Response.json({ error: 'The request is too large.' }, { status: 413 });
  }
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return Response.json({ error: 'The request is not valid JSON.' }, { status: 400 });
  }

  try {
    const outcome = await handleRoleRequest(body, new OpenRouterModelClient(apiKey));
    return Response.json(outcome);
  } catch (error) {
    if (error instanceof BadRoleRequest) {
      return Response.json({ error: error.message, details: error.details }, { status: 400 });
    }
    console.error('Role request failed', error);
    return Response.json({ error: 'The server could not run this role.' }, { status: 500 });
  }
}

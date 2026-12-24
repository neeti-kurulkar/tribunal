import { OpenRouterModelClient } from '@/lib/model-client';
import { BadRoleRequest, handleRoleRequest } from '@/lib/run-role';

// One role per request (D10). Two attempts of up to 50 seconds each, below this limit.
export const maxDuration = 120;
export const runtime = 'nodejs';

const MAX_BODY_CHARS = 60_000;

export async function POST(request: Request): Promise<Response> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return Response.json({ error: 'The server has no model key set up, so no role can run.' }, { status: 503 });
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

import { NO_STORE, endSession } from "../utils/session";

export async function POST(request: Request): Promise<Response> {
  await endSession(request);
  return new Response(null, { status: 204, headers: NO_STORE });
}

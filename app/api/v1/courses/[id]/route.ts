import { adaptHandler } from "../../../../../server/next-adapter.ts";
import handler from "../../../../../server/handlers/v1/courses/[id].ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await context.params;
  return adaptHandler(request, handler, { id });
}

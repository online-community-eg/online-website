import { adaptHandler } from "../../../../../server/next-adapter.ts";
import handler from "../../../../../server/handlers/v1/news/[slugOrId].ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ slugOrId: string }> },
): Promise<Response> {
  const { slugOrId } = await context.params;
  return adaptHandler(request, handler, { slugOrId });
}

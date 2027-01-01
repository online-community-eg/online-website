import { adaptHandler } from "../../../../server/next-adapter.ts";
import handler from "../../../../server/handlers/v1/instructor-applications.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  return adaptHandler(request, handler);
}

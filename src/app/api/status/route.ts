import { activeProvider } from "@/lib/llm";
export const dynamic = "force-dynamic";
export function GET() {
  return Response.json({ provider: activeProvider() });
}

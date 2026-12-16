import { market } from "../../../lib/rates";
export async function GET() {
  const rates = await market();
  return Response.json(
    { rates: rates ?? null },
    { headers: { "Cache-Control": "no-store" } },
  );
}

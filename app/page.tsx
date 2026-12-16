import Landing from "./Landing";
import { redirect } from "next/navigation";
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const id = (await searchParams).plan;
  if (typeof id === "string" && /^[a-f0-9]{64}$/.test(id))
    redirect("/plan?plan=" + id);
  return <Landing />;
}

import { hostedResource } from "@/features/vizo-sites/hosted-resources";

export const dynamic = "force-dynamic";

export function GET() {
  return hostedResource("profile.json");
}

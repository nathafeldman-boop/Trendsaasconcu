import type { Metadata } from "next";
import { getAuth } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { readMcpAccess } from "@/lib/mcp/keys";
import { ConnectorTab } from "@/components/espace/connector-tab";

export const metadata: Metadata = { title: "Relier mon IA — SaaSFounder" };

export default async function ConnecteurPage() {
  const { user } = await getAuth();
  const admin = createAdminClient();
  if (!user || !admin) return null;
  return <ConnectorTab initial={await readMcpAccess(admin, user.id)} />;
}

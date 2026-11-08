import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const CleanupInput = z.object({ confirmation: z.literal("DELETE ALL ACCOUNTS") });

export const deleteAllAccounts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => CleanupInput.parse(input))
  .handler(async ({ context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleError || !isAdmin) throw new Error("Only an administrator can remove accounts.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: accountData, error: accountError } = await supabaseAdmin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });
    if (accountError) throw new Error("Could not safely list accounts for removal.");

    const users = accountData.users;
    const userIds = users.map((user) => user.id);

    const { data: businesses, error: businessReadError } = await supabaseAdmin
      .from("businesses")
      .select("id");
    if (businessReadError) throw new Error("Could not safely list shops for removal.");

    const businessIds = (businesses ?? []).map((business) => business.id);
    if (businessIds.length) {
      const { error } = await supabaseAdmin.from("businesses").delete().in("id", businessIds);
      if (error) throw new Error("Could not remove all shop records; no accounts were removed.");
    }

    if (userIds.length) {
      const { error } = await supabaseAdmin.from("user_roles").delete().in("user_id", userIds);
      if (error) throw new Error("Could not remove admin access records; no accounts were removed.");
    }

    let deletedAccounts = 0;
    for (const user of users) {
      const { error } = await supabaseAdmin.auth.admin.deleteUser(user.id);
      if (error) throw new Error(`Removed ${deletedAccounts} of ${users.length} accounts; contact support if cleanup needs completion.`);
      deletedAccounts += 1;
    }

    return { deletedAccounts, deletedShops: businessIds.length };
  });
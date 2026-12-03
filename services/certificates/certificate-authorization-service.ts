import "server-only";

import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

export class CertificateAuthorizationError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "CertificateAuthorizationError";
  }
}

export async function requireCertificateAdmin() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new CertificateAuthorizationError("Usuário não autenticado.", 401);
  }

  const admin = createAdminClient();

  const { data: profile, error: profileError } = await admin
    .from("user_profiles")
    .select("id, role, ativo")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile || !profile.ativo || profile.role !== "admin") {
    throw new CertificateAuthorizationError(
      "Você não possui autorização para emitir certificados.",
      403,
    );
  }

  return {
    user,
    admin,
  };
}

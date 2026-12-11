import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL, supabaseConfigurado } from "@/lib/supabase/config";

// Vercel Cron la llama una vez por día (vercel.json) para que el proyecto gratuito
// de Supabase no se pause por inactividad. No devuelve datos.
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  // Si CRON_SECRET está definido, solo Vercel Cron puede llamarla. Si no, queda
  // abierta: no devuelve datos y solo hace una consulta liviana.
  const secreto = process.env.CRON_SECRET;
  if (secreto && request.headers.get("authorization") !== `Bearer ${secreto}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  if (!supabaseConfigurado()) return NextResponse.json({ ok: false, error: "sin configuración" }, { status: 500 });
  // Con la clave secreta (solo en el servidor, la carga la integración de Vercel)
  // la consulta se ejecuta de verdad: una consulta rechazada por permisos no
  // alcanzó para que Supabase considere activo el proyecto, y lo pausó.
  // Solo se cuenta filas: no se lee ni se devuelve ningún dato.
  const secreta = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  const supabase = createClient(SUPABASE_URL, secreta ?? SUPABASE_KEY, { auth: { persistSession: false } });
  const { count, error } = await supabase.from("datos_transicion").select("id", { count: "exact", head: true });
  const ok = !error && (secreta ? count !== null : true);
  return NextResponse.json(
    { ok, conClaveSecreta: Boolean(secreta), ...(error ? { error: error.code } : {}) },
    { status: ok ? 200 : 500 },
  );
}

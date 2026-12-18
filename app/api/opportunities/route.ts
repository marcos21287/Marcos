import { json } from "@/lib/api";
import { getOpportunities } from "@/lib/yahoo";

export const dynamic = "force-dynamic";
// La revisión completa (con la prueba histórica de 5 años) puede pasar del minuto la primera vez al día.
export const maxDuration = 300;

export function GET() {
  // Pasada la hora se recalcula antes de responder, en vez de servir una vez más la lista antigua.
  return json(() => getOpportunities(), 3600, 60);
}

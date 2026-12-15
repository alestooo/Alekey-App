import { supabase } from "../lib/supabase";

export async function getProductionPendings() {
  const { data, error } = await supabase.rpc(
    "pendientes_produccion"
  );

  if (error) {
    throw error;
  }

  return data || [];
}

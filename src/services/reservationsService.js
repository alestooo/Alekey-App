import { supabase } from "../lib/supabase";

async function rpc(name, args = {}) {
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw error;
  return data;
}

export const sendSaleToReview = (saleId) => rpc("enviar_venta_revision", { p_venta_id: String(saleId) });
export const confirmSale = (saleId) => rpc("confirmar_venta", { p_venta_id: String(saleId) });
export const deliverSale = (saleId) => rpc("entregar_venta", { p_venta_id: String(saleId) });
export const deleteSaleSafely = (saleId, mode = "auto") =>
  rpc("eliminar_venta_segura", {
    p_venta_id: String(saleId),
    p_modo: mode,
  });
export const setInventoryStockSafely = (inventoryId, stock) => rpc("ajustar_stock_seguro", { p_inventario_id: Number(inventoryId), p_nuevo_stock: Number(stock) });
export const addInventoryStock = (inventoryId, quantity) => rpc("agregar_stock_fifo", { p_inventario_id: Number(inventoryId), p_cantidad: Number(quantity) });
export const getInventoryReservationSummary = () => rpc("resumen_reservas_inventario");
export const getProductQueue = (inventoryId) => rpc("cola_producto", { p_inventario_id: Number(inventoryId) });
export const moveReservationPriority = (reservationId, direction) => rpc("mover_reserva_prioridad", { p_reserva_id: Number(reservationId), p_direccion: direction });
export const updateReviewSale = (saleId, data) => rpc("actualizar_venta_revision", { p_venta_id: String(saleId), p_datos: data });

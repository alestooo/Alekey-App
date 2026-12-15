export const SALE_STATUS = {
  DRAFT: "borrador",
  REVIEW: "revision",
  CONFIRMED: "confirmado",
  DELIVERED: "entregado",
};

export const SALE_STATUS_META = {
  [SALE_STATUS.DRAFT]: { label: "Borrador", icon: "📝", className: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-200" },
  [SALE_STATUS.REVIEW]: { label: "En revisión", icon: "🔎", className: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300" },
  [SALE_STATUS.CONFIRMED]: { label: "Confirmado", icon: "✅", className: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300" },
  [SALE_STATUS.DELIVERED]: { label: "Entregado", icon: "📦", className: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300" },
};

export function getSaleStatus(value) {
  return SALE_STATUS_META[value] ? value : SALE_STATUS.DRAFT;
}

export function getSaleStatusMeta(value) {
  return SALE_STATUS_META[getSaleStatus(value)];
}

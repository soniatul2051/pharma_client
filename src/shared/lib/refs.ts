/**
 * Backend refs come back as a plain ObjectId string on some endpoints and a
 * populated `{_id, ...}` object on others (e.g. PurchaseOrder.supplierId is
 * populated on getPurchaseOrder but not on listPurchaseOrders' items). These
 * helpers normalize either shape for display.
 */
export type Ref<T> = string | (T & { _id: string });

export const refId = <T>(ref: Ref<T>): string => (typeof ref === 'string' ? ref : ref._id);

export const refLabel = <T extends { name?: string }>(ref: Ref<T>, fallback = '—'): string =>
  typeof ref === 'string' ? fallback : ref.name ?? fallback;

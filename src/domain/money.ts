import type { ItemFilterId, RawOrderData, RawOrderItem } from '../types/order';

/**
 * Форматирует целочисленную сумму в копейках в рублях без использования float-арифметики.
 * При нулевых копейках возвращает "131 786 ₽", при ненулевых — "131 786,50 ₽".
 */
export function formatRubFromKopecks(kopecks: number): string {
  if (!Number.isInteger(kopecks)) {
    throw new RangeError(`Expected integer kopecks, got ${kopecks}`);
  }
  const sign = kopecks < 0 ? '−' : '';
  const abs = Math.abs(kopecks);
  const rubles = Math.floor(abs / 100);
  const rem = abs % 100;
  const formattedRubles = rubles.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
  if (rem === 0) {
    return `${sign}${formattedRubles}\u00A0₽`;
  }
  return `${sign}${formattedRubles},${rem.toString().padStart(2, '0')}\u00A0₽`;
}

export interface ShippingWave {
  eta: string;
  itemsCount: number;
  subtotalKopecks: number;
}

export interface OrderSummary {
  totalItemsCount: number;
  matchedCount: number;
  pendingCount: number;
  approvalCount: number;
  matchedTotalKopecks: number;
  potentialWithApprovalKopecks: number;
  hasUnpricedItems: boolean;
  shippingWaves: ShippingWave[];
}

export function computeOrderSummary(items: readonly RawOrderItem[]): OrderSummary {
  let matchedCount = 0;
  let pendingCount = 0;
  let approvalCount = 0;
  let matchedTotalKopecks = 0;
  let approvalTotalKopecks = 0;
  const wavesMap = new Map<string, { itemsCount: number; subtotalKopecks: number }>();

  for (const item of items) {
    if (item.status === 'matched') {
      matchedCount += 1;
      const line = item.lineTotalKopecks ?? 0;
      matchedTotalKopecks += line;
      const eta = item.shippingEta ?? 'Уточняется';
      const existing = wavesMap.get(eta) ?? { itemsCount: 0, subtotalKopecks: 0 };
      existing.itemsCount += 1;
      existing.subtotalKopecks += line;
      wavesMap.set(eta, existing);
    } else if (item.status === 'approval_needed') {
      approvalCount += 1;
      approvalTotalKopecks += item.lineTotalKopecks ?? 0;
    } else {
      pendingCount += 1;
    }
  }

  const shippingWaves: ShippingWave[] = Array.from(wavesMap.entries()).map(([eta, val]) => ({
    eta,
    itemsCount: val.itemsCount,
    subtotalKopecks: val.subtotalKopecks,
  }));

  return {
    totalItemsCount: items.length,
    matchedCount,
    pendingCount,
    approvalCount,
    matchedTotalKopecks,
    potentialWithApprovalKopecks: matchedTotalKopecks + approvalTotalKopecks,
    hasUnpricedItems: pendingCount > 0 || approvalCount > 0,
    shippingWaves,
  };
}

export interface IntegrityCheckResult {
  valid: boolean;
  errors: string[];
}

/**
 * Проверяет внутреннюю согласованность данных order.json:
 * количество matched, перемножение quantity * unitPrice === lineTotal,
 * сумма matched позиций === totalKopecks.
 */
export function verifyOrderIntegrity(order: RawOrderData): IntegrityCheckResult {
  const errors: string[] = [];
  if (order.items.length !== order.totalCount) {
    errors.push(`totalCount=${order.totalCount}, но в items ${order.items.length}`);
  }

  const summary = computeOrderSummary(order.items);
  if (summary.matchedCount !== order.processedCount) {
    errors.push(`processedCount=${order.processedCount}, но matched=${summary.matchedCount}`);
  }

  for (const item of order.items) {
    if (item.status === 'matched') {
      if (item.unitPriceKopecks === null || item.lineTotalKopecks === null) {
        errors.push(`Позиция #${item.id} matched без цены`);
        continue;
      }
      const expected = item.quantity * item.unitPriceKopecks;
      if (expected !== item.lineTotalKopecks) {
        errors.push(
          `Позиция #${item.id}: ${item.quantity} * ${item.unitPriceKopecks} = ${expected} !== ${item.lineTotalKopecks}`,
        );
      }
    }
  }

  if (summary.matchedTotalKopecks !== order.totalKopecks) {
    errors.push(`Сумма позиций ${summary.matchedTotalKopecks} !== totalKopecks ${order.totalKopecks}`);
  }

  return { valid: errors.length === 0, errors };
}

export function filterOrderItems(
  items: readonly RawOrderItem[],
  filter: ItemFilterId,
  query: string,
): RawOrderItem[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    if (filter === 'matched' && item.status !== 'matched') return false;
    if (filter === 'pending' && item.status === 'matched') return false;
    if (filter === 'eta_fast' && !(item.shippingEta ?? '').includes('2-3')) return false;
    if (filter === 'eta_standard' && !(item.shippingEta ?? '').includes('5-7')) return false;

    if (!q) return true;
    const haystack = [
      String(item.id),
      item.clientName,
      item.supplierName ?? '',
      item.supplierSku ?? '',
      item.shippingEta ?? '',
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

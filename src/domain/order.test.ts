import { describe, expect, it } from 'vitest';
import rawOrderJson from '../data/order.json';
import type { RawOrderData } from '../types/order';
import {
  computeOrderSummary,
  filterOrderItems,
  formatRubFromKopecks,
  verifyOrderIntegrity,
} from './money';
import { buildScenarioView, DEMO_ITEM_10_PROPOSAL } from './scenarios';

const order = rawOrderJson as RawOrderData;

describe('Order data integrity & kopeck arithmetic', () => {
  it('verifies order.json strictly matches 9/10 and 131 786 RUB in integer kopecks', () => {
    const check = verifyOrderIntegrity(order);
    expect(check.errors).toEqual([]);
    expect(check.valid).toBe(true);

    const summary = computeOrderSummary(order.items);
    expect(summary.totalItemsCount).toBe(10);
    expect(summary.matchedCount).toBe(9);
    expect(summary.pendingCount).toBe(1);
    expect(summary.matchedTotalKopecks).toBe(13_178_600);
    expect(summary.hasUnpricedItems).toBe(true);
  });

  it('groups matched positions into 2 shipping waves (7 fast + 2 standard)', () => {
    const summary = computeOrderSummary(order.items);
    expect(summary.shippingWaves).toHaveLength(2);
    const fast = summary.shippingWaves.find((w) => w.eta.includes('2-3'));
    const standard = summary.shippingWaves.find((w) => w.eta.includes('5-7'));
    expect(fast?.itemsCount).toBe(7);
    expect(standard?.itemsCount).toBe(2);
    expect((fast?.subtotalKopecks ?? 0) + (standard?.subtotalKopecks ?? 0)).toBe(13_178_600);
  });

  it('formats kopecks cleanly without floating-point artifacts', () => {
    expect(formatRubFromKopecks(13_178_600)).toBe('131\u00A0786\u00A0₽');
    expect(formatRubFromKopecks(203_800)).toBe('2\u00A0038\u00A0₽');
    expect(formatRubFromKopecks(123_45)).toBe('123,45\u00A0₽');
    expect(formatRubFromKopecks(0)).toBe('0\u00A0₽');
    expect(() => formatRubFromKopecks(12.5)).toThrow(RangeError);
  });
});

describe('Status scenarios & buyer interactions', () => {
  it('default_tz scenario preserves exact source data and separates processing from payment', () => {
    const view = buildScenarioView(order, 'default_tz', false);
    expect(view.isDefaultTzData).toBe(true);
    expect(view.processingStage).toBe('matching');
    expect(view.paymentStatus).toBe('preliminary_unpaid');
    expect(view.buyerActionRequired).toBe(false);
    expect(view.invoiceAvailable).toBe(true);
    expect(view.invoiceIsPreliminary).toBe(true);
    expect(view.items[9].status).toBe('pending');
    expect(view.items[9].lineTotalKopecks).toBeNull();
  });

  it('received_new hides invoice and marks all 10 items pending', () => {
    const view = buildScenarioView(order, 'received_new', false);
    const summary = computeOrderSummary(view.items);
    expect(summary.matchedCount).toBe(0);
    expect(summary.pendingCount).toBe(10);
    expect(summary.matchedTotalKopecks).toBe(0);
    expect(view.invoiceAvailable).toBe(false);
  });

  it('approval_needed transitions cleanly into ready_unpaid after buyer approves item 10', () => {
    const pendingApproval = buildScenarioView(order, 'approval_needed', false);
    expect(pendingApproval.buyerActionRequired).toBe(true);
    const before = computeOrderSummary(pendingApproval.items);
    expect(before.matchedTotalKopecks).toBe(13_178_600);
    expect(before.potentialWithApprovalKopecks).toBe(
      13_178_600 + DEMO_ITEM_10_PROPOSAL.lineTotalKopecks,
    );

    const afterApproval = buildScenarioView(order, 'approval_needed', true);
    expect(afterApproval.processingStage).toBe('ready');
    expect(afterApproval.paymentStatus).toBe('awaiting_payment');
    const after = computeOrderSummary(afterApproval.items);
    expect(after.matchedCount).toBe(10);
    expect(after.pendingCount).toBe(0);
    expect(after.matchedTotalKopecks).toBe(13_746_600);
  });
});

describe('Item filtering & search', () => {
  it('filters by status, shipping ETA, SKU, and client/supplier names', () => {
    expect(filterOrderItems(order.items, 'all', '')).toHaveLength(10);
    expect(filterOrderItems(order.items, 'matched', '')).toHaveLength(9);
    expect(filterOrderItems(order.items, 'pending', '')).toHaveLength(1);
    expect(filterOrderItems(order.items, 'eta_fast', '')).toHaveLength(7);
    expect(filterOrderItems(order.items, 'eta_standard', '')).toHaveLength(2);
    expect(filterOrderItems(order.items, 'all', 'DEMO-008')).toHaveLength(1);
    expect(filterOrderItems(order.items, 'all', 'Sinikon')).toHaveLength(1);
    expect(filterOrderItems(order.items, 'all', 'Тройник DN160/110')).toHaveLength(1);
  });
});

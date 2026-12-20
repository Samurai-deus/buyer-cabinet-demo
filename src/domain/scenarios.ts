import type {
  OrderStageMeta,
  PaymentStatusId,
  ProcessingStageId,
  RawOrderData,
  RawOrderItem,
  ScenarioId,
  ScenarioView,
} from '../types/order';

/**
 * Основная линейка этапов обработки заявки глазами покупателя.
 * Отдельно от факта оплаты: покупатель всегда видит, где именно находится работа менеджера.
 */
export const PROCESSING_TIMELINE: readonly OrderStageMeta[] = [
  {
    id: 'received',
    label: 'Заявка принята',
    shortLabel: 'Принята',
    description: 'Список позиций зарегистрирован и передан менеджеру.',
  },
  {
    id: 'matching',
    label: 'Подбор позиций',
    shortLabel: 'Подбор',
    description: 'Сверяем номенклатуру, наличие, цены и сроки отгрузки поставщиков.',
  },
  {
    id: 'ready',
    label: 'Предложение готово',
    shortLabel: 'Предложение',
    description: 'Все позиции подобраны, итоговая сумма зафиксирована, счёт выставлен.',
  },
  {
    id: 'shipping',
    label: 'Сборка и отгрузка',
    shortLabel: 'Отгрузка',
    description: 'Оплата получена, комплектуем и отгружаем товары по согласованным срокам.',
  },
  {
    id: 'completed',
    label: 'Завершена',
    shortLabel: 'Доставлена',
    description: 'Заказ отгружен и закрыт документами.',
  },
];

export const PAYMENT_STATUS_META: Record<
  PaymentStatusId,
  { label: string; hint: string; tone: 'neutral' | 'warning' | 'accent' | 'success' }
> = {
  not_issued: {
    label: 'Счёт не выставлен',
    hint: 'Появится после оценки позиций',
    tone: 'neutral',
  },
  preliminary_unpaid: {
    label: 'Не оплачена · предварительный счёт',
    hint: 'Можно ознакомиться, итог уточнится после 10-й позиции',
    tone: 'warning',
  },
  awaiting_payment: {
    label: 'Ожидает оплаты',
    hint: 'Итоговый счёт готов к передаче в бухгалтерию',
    tone: 'accent',
  },
  paid: {
    label: 'Оплачена',
    hint: 'Платёж подтверждён, заказ передан на склад',
    tone: 'success',
  },
};

export const DEMO_ITEM_10_PROPOSAL = {
  supplierName: 'Тройник ПВХ переходной для наружной канализации DN160/110 45° SN4',
  supplierSku: 'DEMO-010-ALT',
  unitPriceKopecks: 142000, // 1 420 ₽
  lineTotalKopecks: 568000, // 4 * 1 420 = 5 680 ₽
  shippingEta: '2-3 рабочих дня после оплаты',
  replacementNote:
    'Демо-предложение поставщика: стандартный тройник SN4 рыжий DN160/110 45° в наличии на складе.',
} as const;

export function getTimelineStepIndex(stage: ProcessingStageId): number {
  switch (stage) {
    case 'received':
      return 0;
    case 'matching':
    case 'approval_required':
      return 1;
    case 'ready':
      return 2;
    case 'shipping':
      return 3;
    case 'completed':
      return 4;
  }
}

export function buildScenarioView(
  order: RawOrderData,
  scenarioId: ScenarioId,
  approvedDemoReplacement: boolean,
): ScenarioView {
  const baseItems: RawOrderItem[] = order.items.map((it) => ({ ...it }));

  if (scenarioId === 'received_new') {
    const unpricedItems: RawOrderItem[] = baseItems.map((it) => ({
      ...it,
      supplierName: null,
      supplierSku: null,
      unitPriceKopecks: null,
      lineTotalKopecks: null,
      shippingEta: null,
      status: 'pending',
    }));
    return {
      id: 'received_new',
      switcherLabel: 'Новая',
      switcherBadge: '0/10',
      isDefaultTzData: false,
      processingStage: 'received',
      paymentStatus: 'not_issued',
      statusHeadline: 'Заявка принята в работу',
      statusExplanation:
        'Мы получили список из 10 позиций. Менеджер уже проверяет наличие и подбирает аналоги у поставщиков.',
      nextStepText:
        'По мере подбора в таблице появятся предложенные товары, цены и сроки отгрузки. Счёт сформируется после оценки позиций.',
      buyerActionRequired: false,
      buyerActionLabel: null,
      invoiceAvailable: false,
      invoiceIsPreliminary: false,
      invoiceUnavailableReason: 'Счёт появится, как только менеджер оценит позиции заявки.',
      totalLabel: 'Сумма на расчёте',
      totalNote: 'Позиции ещё не оценены. Итог появится после подбора предложений поставщиков.',
      items: unpricedItems,
    };
  }

  if (scenarioId === 'approval_needed') {
    if (approvedDemoReplacement) {
      return buildScenarioView(order, 'ready_unpaid', true);
    }
    const itemsWithProposal: RawOrderItem[] = baseItems.map((it) =>
      it.id === 10
        ? {
            ...it,
            supplierName: DEMO_ITEM_10_PROPOSAL.supplierName,
            supplierSku: DEMO_ITEM_10_PROPOSAL.supplierSku,
            unitPriceKopecks: DEMO_ITEM_10_PROPOSAL.unitPriceKopecks,
            lineTotalKopecks: DEMO_ITEM_10_PROPOSAL.lineTotalKopecks,
            shippingEta: DEMO_ITEM_10_PROPOSAL.shippingEta,
            status: 'approval_needed',
            replacementNote: DEMO_ITEM_10_PROPOSAL.replacementNote,
          }
        : it,
    );
    return {
      id: 'approval_needed',
      switcherLabel: 'Согласование',
      switcherBadge: '9/10 + 1',
      isDefaultTzData: false,
      processingStage: 'approval_required',
      paymentStatus: 'preliminary_unpaid',
      statusHeadline: 'Требуется ваше подтверждение по 1 позиции',
      statusExplanation:
        '9 позиций уже согласованы на 131 786 ₽. По позиции № 10 («Тройник DN160/110 45°») менеджер подобрал аналог SN4 на 5 680 ₽ — подтвердите замену, чтобы зафиксировать итоговый счёт.',
      nextStepText:
        'После подтверждения заявка перейдёт в статус «Предложение готово» с итогом 137 466 ₽ и полным счётом на оплату.',
      buyerActionRequired: true,
      buyerActionLabel: 'Согласовать замену по позиции № 10',
      invoiceAvailable: true,
      invoiceIsPreliminary: true,
      invoiceUnavailableReason: null,
      totalLabel: 'Предварительно (9 из 10 поз.)',
      totalNote:
        'Позиция № 10 (+5 680 ₽) ждёт вашего подтверждения и пока не включена в зафиксированный итог.',
      items: itemsWithProposal,
    };
  }

  if (scenarioId === 'ready_unpaid') {
    const allMatched: RawOrderItem[] = baseItems.map((it) =>
      it.id === 10
        ? {
            ...it,
            supplierName: DEMO_ITEM_10_PROPOSAL.supplierName,
            supplierSku: DEMO_ITEM_10_PROPOSAL.supplierSku,
            unitPriceKopecks: DEMO_ITEM_10_PROPOSAL.unitPriceKopecks,
            lineTotalKopecks: DEMO_ITEM_10_PROPOSAL.lineTotalKopecks,
            shippingEta: DEMO_ITEM_10_PROPOSAL.shippingEta,
            status: 'matched',
            replacementNote: 'Позиция добавлена в рамках демо-сценария (10/10).',
          }
        : it,
    );
    return {
      id: 'ready_unpaid',
      switcherLabel: 'Готово',
      switcherBadge: '10/10 · ждёт оплаты',
      isDefaultTzData: false,
      processingStage: 'ready',
      paymentStatus: 'awaiting_payment',
      statusHeadline: 'Все 10 позиций подобраны — можно оплачивать',
      statusExplanation:
        'Предложение полностью сформировано, цены и сроки отгрузки зафиксированы. Для запуска отгрузки передайте счёт в оплату.',
      nextStepText:
        'После поступления оплаты 8 позиций отгрузим за 2–3 рабочих дня, ещё 2 позиции (DN160 и обратный клапан) — за 5–7 рабочих дней.',
      buyerActionRequired: true,
      buyerActionLabel: 'Скачать счёт DEMO-853933 и оплатить',
      invoiceAvailable: true,
      invoiceIsPreliminary: false,
      invoiceUnavailableReason: null,
      totalLabel: 'Итого по заявке (10 из 10 поз.)',
      totalNote:
        'Демо-сценарий полного подбора: все позиции оценены. В исходных данных ТЗ (9/10) сумма составляет 131 786 ₽.',
      items: allMatched,
    };
  }

  if (scenarioId === 'paid_shipping') {
    const allMatched: RawOrderItem[] = baseItems.map((it) =>
      it.id === 10
        ? {
            ...it,
            supplierName: DEMO_ITEM_10_PROPOSAL.supplierName,
            supplierSku: DEMO_ITEM_10_PROPOSAL.supplierSku,
            unitPriceKopecks: DEMO_ITEM_10_PROPOSAL.unitPriceKopecks,
            lineTotalKopecks: DEMO_ITEM_10_PROPOSAL.lineTotalKopecks,
            shippingEta: DEMO_ITEM_10_PROPOSAL.shippingEta,
            status: 'matched',
          }
        : it,
    );
    return {
      id: 'paid_shipping',
      switcherLabel: 'Оплачена',
      switcherBadge: '10/10 · отгрузка',
      isDefaultTzData: false,
      processingStage: 'shipping',
      paymentStatus: 'paid',
      statusHeadline: 'Оплата получена — комплектуем заказ к отгрузке',
      statusExplanation:
        'Платёж по счёту DEMO-853933 подтверждён. Склад собирает позиции в две волны по срокам поставки.',
      nextStepText:
        'Дополнительных действий от вас не требуется. Сообщим номер накладной и дату доставки, как только первая партия (8 поз.) выйдет со склада.',
      buyerActionRequired: false,
      buyerActionLabel: null,
      invoiceAvailable: true,
      invoiceIsPreliminary: false,
      invoiceUnavailableReason: null,
      totalLabel: 'Оплачено по счёту (10 из 10 поз.)',
      totalNote: 'Итоговая сумма зафиксирована и оплачена. Счёт доступен в архиве документов.',
      items: allMatched,
    };
  }

  // По умолчанию: СТРОГО исходные учебные данные order.json (9/10, 131 786 ₽, unpaid)
  return {
    id: 'default_tz',
    switcherLabel: 'В подборе (ТЗ)',
    switcherBadge: '9/10 · 131 786 ₽',
    isDefaultTzData: true,
    processingStage: 'matching',
    paymentStatus: 'preliminary_unpaid',
    statusHeadline: 'Подбираем 1 оставшуюся позицию (готово 9 из 10)',
    statusExplanation:
      'По 9 позициям предложения поставщиков, цены и сроки уже готовы. По позиции № 10 («Тройник DN160/110 45°», 4 шт.) менеджер уточняет наличие и цену.',
    nextStepText:
      'Действий от вас сейчас не требуется. Как только подберём последнюю позицию, обновим итог и пришлём финальный счёт. При необходимости уже сейчас можно скачать предварительный учебный счёт.',
    buyerActionRequired: false,
    buyerActionLabel: null,
    invoiceAvailable: true,
    invoiceIsPreliminary: true,
    invoiceUnavailableReason: null,
    totalLabel: 'Предварительный итог (9 из 10 поз.)',
    totalNote:
      'Сумма 131 786 ₽ рассчитана по 9 подобранным позициям и увеличится после оценки позиции № 10 («Тройник DN160/110 45°»).',
    items: baseItems,
  };
}

export const SCENARIO_ORDER: readonly ScenarioId[] = [
  'default_tz',
  'received_new',
  'approval_needed',
  'ready_unpaid',
  'paid_shipping',
];

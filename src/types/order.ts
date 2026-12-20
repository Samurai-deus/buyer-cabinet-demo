export type ItemStatus = 'matched' | 'pending' | 'approval_needed';

export interface RawOrderItem {
  id: number;
  clientName: string;
  supplierName: string | null;
  supplierSku: string | null;
  quantity: number;
  unit: string;
  unitPriceKopecks: number | null;
  lineTotalKopecks: number | null;
  shippingEta: string | null;
  status: ItemStatus;
  /** Пояснение при необходимости согласования аналога (только для демо-сценария) */
  replacementNote?: string;
}

export interface PayerInfo {
  name: string;
  inn: string;
  kpp: string;
  address: string;
  email: string;
  isFictional: boolean;
  note: string;
}

export interface InvoiceInfo {
  number: string;
  filename: string;
  url: string;
  isTraining: boolean;
  note: string;
}

export interface RawOrderData {
  number: string;
  paymentStatus: string;
  processedCount: number;
  totalCount: number;
  currency: string;
  totalKopecks: number;
  payer: PayerInfo;
  invoice: InvoiceInfo;
  items: RawOrderItem[];
  processingNote: string;
}

/**
 * Контур 1: Этап обработки заявки (независим от факта оплаты)
 */
export type ProcessingStageId =
  | 'received'
  | 'matching'
  | 'approval_required'
  | 'ready'
  | 'shipping'
  | 'completed';

/**
 * Контур 2: Статус оплаты счёта (независим от подбора позиций)
 */
export type PaymentStatusId =
  | 'not_issued'
  | 'preliminary_unpaid'
  | 'awaiting_payment'
  | 'paid';

export type ScenarioId =
  | 'default_tz'
  | 'received_new'
  | 'approval_needed'
  | 'ready_unpaid'
  | 'paid_shipping';

export interface OrderStageMeta {
  id: ProcessingStageId;
  label: string;
  shortLabel: string;
  description: string;
}

export interface ScenarioView {
  id: ScenarioId;
  switcherLabel: string;
  switcherBadge: string;
  isDefaultTzData: boolean;
  processingStage: ProcessingStageId;
  paymentStatus: PaymentStatusId;
  statusHeadline: string;
  statusExplanation: string;
  nextStepText: string;
  buyerActionRequired: boolean;
  buyerActionLabel: string | null;
  invoiceAvailable: boolean;
  invoiceIsPreliminary: boolean;
  invoiceUnavailableReason: string | null;
  totalLabel: string;
  totalNote: string;
  items: RawOrderItem[];
}

export type ItemFilterId = 'all' | 'matched' | 'pending' | 'eta_fast' | 'eta_standard';

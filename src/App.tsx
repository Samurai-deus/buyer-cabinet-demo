import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  Info,
  Layers,
  RotateCcw,
  SlidersHorizontal,
  Truck,
} from 'lucide-react';
import rawOrderJson from './data/order.json';
import { computeOrderSummary, filterOrderItems, formatRubFromKopecks } from './domain/money';
import {
  buildScenarioView,
  PAYMENT_STATUS_META,
  SCENARIO_ORDER,
} from './domain/scenarios';
import type { ItemFilterId, RawOrderData, ScenarioId } from './types/order';
import { StatusTimeline } from './components/StatusTimeline';
import { PayerCard } from './components/PayerCard';
import { ItemsTable } from './components/ItemsTable';

const ORDER = rawOrderJson as RawOrderData;

export function App() {
  const [scenarioId, setScenarioId] = useState<ScenarioId>('default_tz');
  const [approvedReplacement, setApprovedReplacement] = useState(false);
  const [activeFilter, setActiveFilter] = useState<ItemFilterId>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const scenario = useMemo(
    () => buildScenarioView(ORDER, scenarioId, approvedReplacement),
    [scenarioId, approvedReplacement],
  );

  const summary = useMemo(() => computeOrderSummary(scenario.items), [scenario.items]);

  const filteredItems = useMemo(
    () => filterOrderItems(scenario.items, activeFilter, searchQuery),
    [scenario.items, activeFilter, searchQuery],
  );

  const paymentMeta = PAYMENT_STATUS_META[scenario.paymentStatus];
  const invoiceHref = `./materials/${ORDER.invoice.filename}`;

  const processingBadgeTone =
    scenario.processingStage === 'approval_required'
      ? 'tone-warning'
      : scenario.processingStage === 'shipping' || scenario.processingStage === 'completed'
        ? 'tone-success'
        : scenario.processingStage === 'received'
          ? 'tone-neutral'
          : 'tone-accent';

  const processingBadgeText =
    scenario.processingStage === 'received'
      ? 'Принята (0/10)'
      : scenario.processingStage === 'matching'
        ? `Подбор позиций (${summary.matchedCount}/${summary.totalItemsCount})`
        : scenario.processingStage === 'approval_required'
          ? `Нужно согласование (${summary.matchedCount}/${summary.totalItemsCount})`
          : scenario.processingStage === 'ready'
            ? `Предложение готово (${summary.matchedCount}/${summary.totalItemsCount})`
            : 'Сборка и отгрузка';

  const handleSelectScenario = (id: ScenarioId) => {
    setScenarioId(id);
    setApprovedReplacement(false);
    setActiveFilter('all');
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="topbar-brand">
            <span className="brand-mark" aria-hidden="true">
              <Layers size={16} />
            </span>
            <nav className="brand-crumbs" aria-label="Навигация">
              <span className="brand-title">Кабинет покупателя</span>
              <ChevronRight size={14} aria-hidden="true" />
              <span>Мои заявки</span>
              <ChevronRight size={14} aria-hidden="true" />
              <span className="order-number-mono">№ {ORDER.number}</span>
            </nav>
          </div>
          <span className="demo-pill">
            <Info size={13} aria-hidden="true" />
            <span>Учебный прототип · данные не для реальных платежей</span>
          </span>
        </div>
      </header>

      <main className="main-container">
        {/* Scenario switcher for evaluating lifecycle states */}
        <section className="scenario-bar" aria-label="Переключатель состояний заявки для демо">
          <div className="scenario-bar-head">
            <span className="scenario-bar-label">
              <SlidersHorizontal size={13} aria-hidden="true" />
              <span>Состояние заявки (демо-переключатель)</span>
            </span>
            <span className="scenario-bar-hint">
              По умолчанию показаны исходные данные ТЗ (9/10 · 131 786 ₽). Переключайте, чтобы
              оценить все этапы.
            </span>
          </div>
          <div className="scenario-tabs" role="tablist" aria-label="Сценарии состояния заявки">
            {SCENARIO_ORDER.map((id) => {
              const preview = buildScenarioView(ORDER, id, false);
              const isActive =
                scenarioId === id ||
                (scenarioId === 'approval_needed' && approvedReplacement && id === 'ready_unpaid');
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`scenario-tab ${isActive ? 'is-active' : ''}`}
                  onClick={() => handleSelectScenario(id)}
                >
                  <span>{preview.switcherLabel}</span>
                  <span className="scenario-tab-badge">{preview.switcherBadge}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Hero section: Left = order status & timeline; Right = amount, shipping waves, invoice CTA */}
        <div className="hero-grid">
          <section className="sheet-card" aria-label="Статус обработки заявки">
            <div className="order-head-row">
              <div className="order-title-group">
                <span className="order-kicker">Заявка на поставку материалов</span>
                <h1 className="order-title">
                  Заявка <span className="order-number-mono">№ {ORDER.number}</span>
                </h1>
              </div>

              {approvedReplacement && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setScenarioId('approval_needed');
                    setApprovedReplacement(false);
                  }}
                >
                  <RotateCcw size={13} />
                  <span>Вернуть к согласованию</span>
                </button>
              )}
            </div>

            <div className="dual-status-row">
              <span className={`status-pill ${processingBadgeTone}`}>
                <span className="status-pill-prefix">Обработка:</span>
                <span>{processingBadgeText}</span>
              </span>

              <span className={`status-pill tone-${paymentMeta.tone}`}>
                <CreditCard size={14} aria-hidden="true" />
                <span className="status-pill-prefix">Оплата:</span>
                <span>{paymentMeta.label}</span>
              </span>
            </div>

            <StatusTimeline
              currentStage={scenario.processingStage}
              matchedCount={summary.matchedCount}
              totalCount={summary.totalItemsCount}
            />

            <div className="status-narrative">
              <h2 className="status-headline">{scenario.statusHeadline}</h2>
              <p className="status-body">{scenario.statusExplanation}</p>

              <div
                className={`next-step-callout ${scenario.buyerActionRequired ? 'needs-action' : ''}`}
              >
                <span className="next-step-icon" aria-hidden="true">
                  {scenario.buyerActionRequired ? (
                    <AlertCircle size={18} />
                  ) : scenario.processingStage === 'shipping' ? (
                    <CheckCircle2 size={18} />
                  ) : (
                    <Clock size={18} />
                  )}
                </span>
                <div>
                  <span className="next-step-title">
                    {scenario.buyerActionRequired
                      ? `Требуется ваше действие: ${scenario.buyerActionLabel}`
                      : 'Что дальше · действий от вас сейчас не требуется'}
                  </span>
                  <span>{scenario.nextStepText}</span>
                </div>
              </div>
            </div>
          </section>

          <aside className="sheet-card summary-card" aria-label="Итоговая сумма и счёт на оплату">
            <div className="summary-amount-block">
              <span className="summary-label">{scenario.totalLabel}</span>
              <div
                className={`summary-amount ${summary.matchedCount === 0 ? 'is-pending' : ''}`}
                data-testid="order-total"
              >
                {summary.matchedCount > 0
                  ? formatRubFromKopecks(summary.matchedTotalKopecks)
                  : 'Ожидает расчёта'}
              </div>
              <p className={`summary-note ${summary.hasUnpricedItems ? 'is-warning' : ''}`}>
                {scenario.totalNote}
              </p>
            </div>

            <div className="waves-box" aria-label="Сроки отгрузки по позициям">
              <span className="waves-title">Сроки отгрузки по позициям</span>
              {summary.shippingWaves.map((wave) => (
                <div key={wave.eta} className="wave-row">
                  <span className="wave-eta">
                    <Truck size={14} aria-hidden="true" />
                    <span>{wave.eta}</span>
                  </span>
                  <span className="wave-count">
                    {wave.itemsCount} поз. · {formatRubFromKopecks(wave.subtotalKopecks)}
                  </span>
                </div>
              ))}
              {summary.pendingCount > 0 && (
                <div className="wave-row">
                  <span className="wave-eta" style={{ color: 'var(--pvc-amber)' }}>
                    <Clock size={14} aria-hidden="true" />
                    <span>Уточняется (идёт подбор)</span>
                  </span>
                  <span className="wave-count" style={{ color: 'var(--pvc-amber)' }}>
                    {summary.pendingCount} поз.
                  </span>
                </div>
              )}
              {summary.approvalCount > 0 && (
                <div className="wave-row">
                  <span className="wave-eta" style={{ color: 'var(--pipe-steel)' }}>
                    <AlertCircle size={14} aria-hidden="true" />
                    <span>Ждёт согласования замены</span>
                  </span>
                  <span className="wave-count" style={{ color: 'var(--pipe-steel)' }}>
                    {summary.approvalCount} поз. · +
                    {formatRubFromKopecks(
                      summary.potentialWithApprovalKopecks - summary.matchedTotalKopecks,
                    )}
                  </span>
                </div>
              )}
            </div>

            <div className="invoice-block">
              {scenario.invoiceAvailable ? (
                <>
                  <div className="invoice-actions">
                    <a
                      href={invoiceHref}
                      download={ORDER.invoice.filename}
                      className="btn btn-primary"
                    >
                      <Download size={16} aria-hidden="true" />
                      <span>
                        {scenario.invoiceIsPreliminary
                          ? `Скачать предварительный счёт ${ORDER.invoice.number}`
                          : `Скачать счёт ${ORDER.invoice.number} (PDF)`}
                      </span>
                    </a>
                    <a
                      href={invoiceHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary"
                      title="Открыть PDF в новой вкладке"
                      aria-label="Открыть учебный PDF-счёт в новой вкладке"
                    >
                      <ExternalLink size={16} aria-hidden="true" />
                      <span>Открыть</span>
                    </a>
                  </div>
                  <div className="invoice-footnote">
                    <FileText size={13} aria-hidden="true" />
                    <span>
                      {ORDER.invoice.filename} · {ORDER.invoice.note}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <button type="button" className="btn" disabled aria-disabled="true">
                    <Download size={16} aria-hidden="true" />
                    <span>Счёт ещё не сформирован</span>
                  </button>
                  <div className="invoice-footnote">
                    <Info size={13} aria-hidden="true" />
                    <span>{scenario.invoiceUnavailableReason}</span>
                  </div>
                </>
              )}
            </div>
          </aside>
        </div>

        {/* Payer details strip */}
        <PayerCard payer={ORDER.payer} />

        {/* Specification table & mobile cards */}
        <ItemsTable
          allItems={scenario.items}
          filteredItems={filteredItems}
          activeFilter={activeFilter}
          onFilterChange={setActiveFilter}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          totalLabel={scenario.totalLabel}
          totalNote={scenario.totalNote}
          matchedTotalKopecks={summary.matchedTotalKopecks}
          hasAnyPriced={summary.matchedCount > 0}
          onApproveReplacement={() => setApprovedReplacement(true)}
        />

        {/* Compact status model reference for reviewers */}
        <details className="model-details">
          <summary>
            <span>Как устроена система статусов и переходов (пояснение к прототипу)</span>
            <ChevronRight size={16} aria-hidden="true" />
          </summary>
          <div className="model-grid">
            <div className="model-col">
              <h3>Контур 1 — Обработка заявки (работа менеджера и склада)</h3>
              <ul>
                <li>
                  <strong>Принята:</strong> заявка зарегистрирована, позиции ещё не оценены.
                </li>
                <li>
                  <strong>Подбор позиций:</strong> часть позиций уже оценена (в ТЗ 9/10), часть
                  ожидает ответа поставщика — итог явно помечен как предварительный.
                </li>
                <li>
                  <strong>Требует согласования (ответвление):</strong> найден аналог или изменилась
                  комплектность — требуется подтверждение покупателя.
                </li>
                <li>
                  <strong>Предложение готово:</strong> все позиции оценены, итог зафиксирован, счёт
                  финальный.
                </li>
                <li>
                  <strong>Сборка и отгрузка → Завершена:</strong> заказ комплектуется и отгружается
                  по волнам сроков.
                </li>
              </ul>
            </div>
            <div className="model-col">
              <h3>Контур 2 — Оплата счёта (независим от подбора)</h3>
              <ul>
                <li>
                  <strong>Счёт не выставлен:</strong> до оценки первых позиций.
                </li>
                <li>
                  <strong>Не оплачена · предварительный счёт:</strong> 9/10 позиций оценены, можно
                  показать счёт бухгалтерии для планирования, но итог обновится после 10-й строки.
                </li>
                <li>
                  <strong>Ожидает оплаты:</strong> финальное предложение готово, отгрузка стартует
                  после поступления средств.
                </li>
                <li>
                  <strong>Оплачена:</strong> деньги поступили, отгрузка запущена; если менеджер
                  корректирует позицию, контуры не смешиваются.
                </li>
              </ul>
            </div>
          </div>
        </details>
      </main>

      <footer className="app-footer">
        <div className="app-footer-inner">
          <span>
            Учебный прототип кабинета покупателя · Дмитрий Мишин (@imadeuss), декабрь 2026
          </span>
          <span>
            All Rights Reserved · Исключительно для оценки тестового задания · Учебные данные и
            счёт не для оплаты
          </span>
        </div>
      </footer>
    </div>
  );
}

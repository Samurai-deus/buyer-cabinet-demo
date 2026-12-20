import { useMemo, useState } from 'react';
import { Download, ExternalLink } from 'lucide-react';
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

  const processingDotClass =
    scenario.processingStage === 'approval_required'
      ? 'is-amber'
      : scenario.processingStage === 'shipping' || scenario.processingStage === 'completed'
        ? 'is-green'
        : scenario.processingStage === 'received'
          ? ''
          : 'is-blue';

  const paymentDotClass =
    paymentMeta.tone === 'success'
      ? 'is-green'
      : paymentMeta.tone === 'warning'
        ? 'is-amber'
        : paymentMeta.tone === 'accent'
          ? 'is-blue'
          : '';

  const processingStatusText =
    scenario.processingStage === 'received'
      ? 'Принята в работу · 0 из 10 позиций'
      : scenario.processingStage === 'matching'
        ? `Подбор позиций · готово ${summary.matchedCount} из ${summary.totalItemsCount}`
        : scenario.processingStage === 'approval_required'
          ? `Требуется согласование замены · ${summary.matchedCount} из ${summary.totalItemsCount}`
          : scenario.processingStage === 'ready'
            ? `Предложение готово · ${summary.matchedCount} из ${summary.totalItemsCount}`
            : 'Сборка и отгрузка';

  const handleSelectScenario = (id: ScenarioId) => {
    setScenarioId(id);
    setApprovedReplacement(false);
    setActiveFilter('all');
  };

  return (
    <div className="app-shell">
      {/* Slim dark preview bar — clearly separates demo controls from the actual product screen */}
      <aside className="preview-bar" aria-label="Переключатель состояний заявки для проверки">
        <div className="preview-bar-inner">
          <div className="preview-bar-left">
            <span className="preview-bar-tag">Демо-состояние:</span>
            <div className="preview-tabs" role="tablist" aria-label="Сценарии состояния заявки">
              {SCENARIO_ORDER.map((id) => {
                const preview = buildScenarioView(ORDER, id, false);
                const effectiveId: ScenarioId =
                  scenarioId === 'approval_needed' && approvedReplacement
                    ? 'ready_unpaid'
                    : scenarioId;
                const isActive = effectiveId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`preview-tab ${isActive ? 'is-active' : ''}`}
                    onClick={() => handleSelectScenario(id)}
                  >
                    {preview.switcherLabel}
                  </button>
                );
              })}
            </div>
          </div>
          <span className="preview-bar-note">Учебные данные · счёт не для оплаты</span>
        </div>
      </aside>

      <header className="portal-header">
        <div className="portal-header-inner">
          <nav className="portal-nav" aria-label="Навигация">
            <span className="portal-name">Кабинет покупателя</span>
            <span className="portal-sep">/</span>
            <span>Заявки</span>
            <span className="portal-sep">/</span>
            <span className="portal-current">№ {ORDER.number}</span>
          </nav>
          <span className="portal-meta-note">{ORDER.payer.name}</span>
        </div>
      </header>

      <main className="doc-main">
        <section className="order-top" aria-label="Сводка по заявке">
          <div>
            <div className="order-heading-line">
              <h1 className="order-h1">
                Заявка <span className="mono">№ {ORDER.number}</span>
              </h1>
              {approvedReplacement && (
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => {
                    setScenarioId('approval_needed');
                    setApprovedReplacement(false);
                  }}
                >
                  Вернуть к согласованию
                </button>
              )}
            </div>

            <dl className="status-kv">
              <dt>Обработка</dt>
              <dd>
                <span className="status-main">
                  <span className={`status-dot ${processingDotClass}`} aria-hidden="true" />
                  <span>{processingStatusText}</span>
                </span>
              </dd>

              <dt>Оплата</dt>
              <dd>
                <span className="status-main">
                  <span className={`status-dot ${paymentDotClass}`} aria-hidden="true" />
                  <span>{paymentMeta.label}</span>
                </span>
                <span className="status-sub">{paymentMeta.hint}</span>
              </dd>
            </dl>

            <StatusTimeline
              currentStage={scenario.processingStage}
              matchedCount={summary.matchedCount}
              totalCount={summary.totalItemsCount}
            />

            <p className="status-copy">
              <strong>{scenario.statusHeadline}.</strong> {scenario.statusExplanation}
            </p>

            {scenario.buyerActionRequired ? (
              <div className="action-strip">
                <span className="action-strip-label">Нужно действие:</span>
                <span>
                  {scenario.buyerActionLabel}. {scenario.nextStepText}
                </span>
              </div>
            ) : (
              <p className="next-line">{scenario.nextStepText}</p>
            )}
          </div>

          <aside className="summary-col" aria-label="Сумма и счёт">
            <div>
              <div className="total-caption">{scenario.totalLabel}</div>
              <div
                className={`total-figure ${summary.matchedCount === 0 ? 'is-pending' : ''}`}
                data-testid="order-total"
              >
                {summary.matchedCount > 0
                  ? formatRubFromKopecks(summary.matchedTotalKopecks)
                  : 'На расчёте'}
              </div>
              <p className={`total-caveat ${summary.hasUnpricedItems ? 'is-amber' : ''}`}>
                {scenario.totalNote}
              </p>
            </div>

            <div className="waves-list" aria-label="Сроки отгрузки">
              <div className="waves-heading">Сроки отгрузки после оплаты</div>
              {summary.shippingWaves.map((wave) => (
                <div key={wave.eta} className="wave-item">
                  <span>{wave.eta.replace(' после оплаты', '')}</span>
                  <span className="wave-val">
                    {wave.itemsCount} поз. · {formatRubFromKopecks(wave.subtotalKopecks)}
                  </span>
                </div>
              ))}
              {summary.pendingCount > 0 && (
                <div className="wave-item is-amber">
                  <span>Уточняется (идёт подбор)</span>
                  <span className="wave-val">{summary.pendingCount} поз.</span>
                </div>
              )}
              {summary.approvalCount > 0 && (
                <div className="wave-item is-amber">
                  <span>Ждёт согласования аналога</span>
                  <span className="wave-val">
                    {summary.approvalCount} поз. · +
                    {formatRubFromKopecks(
                      summary.potentialWithApprovalKopecks - summary.matchedTotalKopecks,
                    )}
                  </span>
                </div>
              )}
            </div>

            {scenario.invoiceAvailable ? (
              <>
                <div className="invoice-actions">
                  <a
                    href={invoiceHref}
                    download={ORDER.invoice.filename}
                    className="btn-solid"
                  >
                    <Download size={15} aria-hidden="true" />
                    <span>
                      {scenario.invoiceIsPreliminary
                        ? `Скачать предв. счёт ${ORDER.invoice.number}`
                        : `Скачать счёт ${ORDER.invoice.number} (PDF)`}
                    </span>
                  </a>
                  <a
                    href={invoiceHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-link"
                  >
                    <span>Открыть PDF</span>
                    <ExternalLink size={13} aria-hidden="true" />
                  </a>
                </div>
                <div className="invoice-caption">
                  {ORDER.invoice.filename} · {ORDER.invoice.note}
                </div>
              </>
            ) : (
              <>
                <div className="invoice-actions">
                  <button type="button" className="btn-solid" disabled aria-disabled="true">
                    <Download size={15} aria-hidden="true" />
                    <span>Счёт ещё не выставлен</span>
                  </button>
                </div>
                <div className="invoice-caption">{scenario.invoiceUnavailableReason}</div>
              </>
            )}
          </aside>
        </section>

        <PayerCard payer={ORDER.payer} />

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

        <details className="status-docs">
          <summary>Пояснение к модели статусов и переходов</summary>
          <div className="docs-cols">
            <div>
              <h3>Контур 1 — Обработка заявки</h3>
              <ul>
                <li>Принята — заявка зарегистрирована, позиции ещё не оценены.</li>
                <li>
                  Подбор позиций — часть позиций оценена (в ТЗ 9/10), оставшаяся ждёт ответа
                  поставщика; итог помечен как предварительный.
                </li>
                <li>
                  Требует согласования — менеджер предложил аналог, нужно подтверждение покупателя.
                </li>
                <li>Предложение готово — все 10 позиций оценены, сумма зафиксирована.</li>
                <li>Сборка и отгрузка → Завершена — отгрузка по волнам сроков и закрытие.</li>
              </ul>
            </div>
            <div>
              <h3>Контур 2 — Оплата счёта</h3>
              <ul>
                <li>Счёт не выставлен — до оценки первых позиций.</li>
                <li>
                  Не оплачена · предварительный счёт — доступен для планирования, обновится после
                  подбора 10-й позиции.
                </li>
                <li>Ожидает оплаты — финальный счёт готов, отгрузка стартует после оплаты.</li>
                <li>Оплачена — платёж подтверждён, заказ передан в комплектацию.</li>
              </ul>
            </div>
          </div>
        </details>
      </main>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <span>Дмитрий Мишин (@imadeuss), декабрь 2026</span>
          <span>
            All Rights Reserved · Прототип исключительно для оценки тестового задания · Данные и
            счёт учебные
          </span>
        </div>
      </footer>
    </div>
  );
}

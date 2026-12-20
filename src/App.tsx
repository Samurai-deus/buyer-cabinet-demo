import { useMemo, useState } from 'react';
import {
  Building2,
  ClipboardList,
  Download,
  Eye,
  FileText,
  RotateCcw,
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
import { InvoicePreview } from './components/InvoicePreview';

const ORDER = rawOrderJson as RawOrderData;

type ActiveTab = 'order' | 'invoice' | 'requisites';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('order');
  const [scenarioId, setScenarioId] = useState<ScenarioId>('default_tz');
  const [approvedReplacement, setApprovedReplacement] = useState(false);
  const [activeFilter, setActiveFilter] = useState<ItemFilterId>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const effectiveScenarioId: ScenarioId =
    scenarioId === 'approval_needed' && approvedReplacement ? 'ready_unpaid' : scenarioId;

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

  const matchedPercent = Math.round((summary.matchedCount / summary.totalItemsCount) * 100);
  const pendingPercent = 100 - matchedPercent;

  const processingChipClass =
    scenario.processingStage === 'approval_required'
      ? 'is-amber'
      : scenario.processingStage === 'shipping' || scenario.processingStage === 'completed'
        ? 'is-green'
        : scenario.processingStage === 'received'
          ? 'is-neutral'
          : 'is-blue';

  const processingShortLabel =
    scenario.processingStage === 'received'
      ? 'Принята · 0/10'
      : scenario.processingStage === 'matching'
        ? `В подборе · ${summary.matchedCount}/${summary.totalItemsCount}`
        : scenario.processingStage === 'approval_required'
          ? 'Ждёт согласования'
          : scenario.processingStage === 'ready'
            ? 'Предложение готово'
            : 'Сборка и отгрузка';

  const invPayBadgeClass =
    scenario.paymentStatus === 'paid'
      ? 'is-paid'
      : scenario.paymentStatus === 'not_issued'
        ? 'is-none'
        : 'is-unpaid';

  const handleSelectScenario = (id: ScenarioId) => {
    setScenarioId(id);
    setApprovedReplacement(false);
    setActiveFilter('all');
  };

  return (
    <div className="cabinet-layout">
      {/* Left Cabinet Sidebar */}
      <aside className="sidebar" aria-label="Меню кабинета покупателя">
        <div className="sidebar-top">
          <div className="brand-lockup">
            <span className="brand-badge" aria-hidden="true">
              ПС
            </span>
            <div className="brand-text">
              <span className="brand-name">Портал снабжения</span>
              <span className="brand-sub">B2B-кабинет покупателя</span>
            </div>
          </div>

          <nav className="side-nav-group" aria-label="Разделы заявки">
            <span className="side-nav-label">Заявка № {ORDER.number}</span>

            <button
              type="button"
              className={`side-nav-btn ${activeTab === 'order' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('order')}
            >
              <span className="side-nav-left">
                <ClipboardList size={16} aria-hidden="true" />
                <span>Заявка и позиции</span>
              </span>
              <span className="side-nav-pill">
                {summary.matchedCount}/{summary.totalItemsCount}
              </span>
            </button>

            <button
              type="button"
              className={`side-nav-btn ${activeTab === 'invoice' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('invoice')}
            >
              <span className="side-nav-left">
                <FileText size={16} aria-hidden="true" />
                <span>Счёт на оплату</span>
              </span>
              <span className="side-nav-pill">PDF</span>
            </button>

            <button
              type="button"
              className={`side-nav-btn ${activeTab === 'requisites' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('requisites')}
            >
              <span className="side-nav-left">
                <Building2 size={16} aria-hidden="true" />
                <span>Реквизиты и статусы</span>
              </span>
            </button>
          </nav>
        </div>

        <div className="sidebar-bottom">
          <div className="buyer-mini">
            <span className="buyer-mini-name">{ORDER.payer.name}</span>
            <span className="buyer-mini-inn mono">ИНН {ORDER.payer.inn}</span>
          </div>

          <div className="demo-box" aria-label="Переключатель состояний для проверки">
            <div className="demo-box-title">
              <span>Состояние демо</span>
              <span>5 этапов</span>
            </div>
            <div className="demo-list" role="tablist" aria-label="Сценарии заявки">
              {SCENARIO_ORDER.map((id) => {
                const preview = buildScenarioView(ORDER, id, false);
                const isActive = effectiveScenarioId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`demo-opt ${isActive ? 'is-active' : ''}`}
                    onClick={() => handleSelectScenario(id)}
                  >
                    <span>{preview.switcherLabel}</span>
                    <span className="demo-opt-meta">
                      {id === 'default_tz'
                        ? '9/10'
                        : id === 'received_new'
                          ? '0/10'
                          : id === 'approval_needed'
                            ? '9+1'
                            : id === 'ready_unpaid'
                              ? '10/10'
                              : 'Опл.'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="workspace">
        {/* Mobile sticky header */}
        <header className="mobile-topbar">
          <div className="mobile-topbar-row">
            <div className="brand-lockup" style={{ padding: 0 }}>
              <span className="brand-badge" style={{ width: 28, height: 28, fontSize: 13 }}>
                ПС
              </span>
              <span className="brand-name" style={{ fontSize: 14 }}>
                № {ORDER.number}
              </span>
            </div>

            <select
              className="mobile-demo-select"
              aria-label="Демо-состояние заявки"
              value={effectiveScenarioId}
              onChange={(e) => handleSelectScenario(e.target.value as ScenarioId)}
            >
              {SCENARIO_ORDER.map((id) => {
                const preview = buildScenarioView(ORDER, id, false);
                return (
                  <option key={id} value={id}>
                    Демо: {preview.switcherLabel}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="mobile-tabs">
            <button
              type="button"
              className={`mobile-tab ${activeTab === 'order' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('order')}
            >
              Заявка
            </button>
            <button
              type="button"
              className={`mobile-tab ${activeTab === 'invoice' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('invoice')}
            >
              Счёт PDF
            </button>
            <button
              type="button"
              className={`mobile-tab ${activeTab === 'requisites' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('requisites')}
            >
              Реквизиты
            </button>
          </div>
        </header>

        <main className="workspace-inner">
          {/* Top Title Row */}
          <div className="page-head">
            <div className="page-title-block">
              <span className="page-crumb">
                {ORDER.payer.name} · ИНН {ORDER.payer.inn}
              </span>
              <div className="page-h1-row">
                <h1 className="page-h1">
                  Заявка <span className="mono">№ {ORDER.number}</span>
                </h1>
                <span className={`status-chip ${processingChipClass}`}>
                  <span className="dot" aria-hidden="true" />
                  <span>{processingShortLabel}</span>
                </span>
              </div>
            </div>

            <div className="page-head-actions">
              {approvedReplacement && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setScenarioId('approval_needed');
                    setApprovedReplacement(false);
                  }}
                >
                  <RotateCcw size={13} />
                  <span>Сбросить согласование</span>
                </button>
              )}

              {activeTab !== 'invoice' && scenario.invoiceAvailable && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setActiveTab('invoice')}
                >
                  <Eye size={14} aria-hidden="true" />
                  <span>Просмотр счёта</span>
                </button>
              )}

              {scenario.invoiceAvailable && (
                <a
                  href={invoiceHref}
                  download={ORDER.invoice.filename}
                  className="btn btn-yellow btn-sm"
                >
                  <Download size={14} aria-hidden="true" />
                  <span>Скачать счёт PDF</span>
                </a>
              )}
            </div>
          </div>

          {activeTab === 'order' && (
            <>
              {/* Visual Order Tracker */}
              <section className="panel tracker-panel" aria-label="Ход обработки заявки">
                <div className="tracker-top">
                  <h2 className="tracker-headline">{scenario.statusHeadline}</h2>
                  <span
                    className={`tracker-action-badge ${
                      scenario.buyerActionRequired ? 'is-required' : ''
                    }`}
                  >
                    {scenario.buyerActionRequired
                      ? `Нужно действие: ${scenario.buyerActionLabel}`
                      : 'Действий от вас сейчас не требуется'}
                  </span>
                </div>

                <StatusTimeline
                  currentStage={scenario.processingStage}
                  matchedCount={summary.matchedCount}
                  totalCount={summary.totalItemsCount}
                />

                <div className="tracker-footer">
                  <span className="tracker-footer-text">{scenario.nextStepText}</span>
                  {scenario.processingStage === 'approval_required' && (
                    <button
                      type="button"
                      className="btn btn-yellow btn-sm"
                      onClick={() => setApprovedReplacement(true)}
                    >
                      Согласовать замену № 10 (+5 680 ₽)
                    </button>
                  )}
                </div>
              </section>

              {/* 2 Fintech Widgets: Amount + Dark Invoice Card */}
              <div className="widgets-grid">
                <section className="panel amount-widget" aria-label="Сумма и отгрузка">
                  <div>
                    <div className="widget-kicker">
                      <span>{scenario.totalLabel}</span>
                      <span className="mono">
                        {summary.matchedCount} / {summary.totalItemsCount} поз.
                      </span>
                    </div>

                    <div className="big-sum-row">
                      <div
                        className={`big-sum ${summary.matchedCount === 0 ? 'is-pending' : ''}`}
                        data-testid="order-total"
                      >
                        {summary.matchedCount > 0
                          ? formatRubFromKopecks(summary.matchedTotalKopecks)
                          : 'На расчёте'}
                      </div>
                      {summary.matchedCount > 0 && (
                        <span
                          className={`sum-qualifier ${!summary.hasUnpricedItems ? 'is-final' : ''}`}
                        >
                          {summary.hasUnpricedItems
                            ? 'Предварительно · уточнится'
                            : 'Итог зафиксирован'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="match-progress">
                    <div className="match-bar" aria-hidden="true">
                      <div className="match-bar-fill" style={{ width: `${matchedPercent}%` }} />
                      {pendingPercent > 0 && (
                        <div
                          className="match-bar-pending"
                          style={{ width: `${pendingPercent}%` }}
                        />
                      )}
                    </div>
                    <div className="match-caption">{scenario.totalNote}</div>
                  </div>

                  <div className="waves-compact" aria-label="Сроки отгрузки">
                    {summary.shippingWaves.map((wave) => (
                      <div key={wave.eta} className="wave-chip">
                        <span>{wave.eta.replace(' после оплаты', '')}</span>
                        <strong>
                          {wave.itemsCount} поз. · {formatRubFromKopecks(wave.subtotalKopecks)}
                        </strong>
                      </div>
                    ))}
                    {summary.pendingCount > 0 && (
                      <div className="wave-chip is-amber">
                        <span>Идёт подбор</span>
                        <strong>{summary.pendingCount} поз. · на расчёте</strong>
                      </div>
                    )}
                    {summary.approvalCount > 0 && (
                      <div className="wave-chip is-amber">
                        <span>На согласовании</span>
                        <strong>
                          {summary.approvalCount} поз. · +
                          {formatRubFromKopecks(
                            summary.potentialWithApprovalKopecks - summary.matchedTotalKopecks,
                          )}
                        </strong>
                      </div>
                    )}
                  </div>
                </section>

                <aside className="panel invoice-widget" aria-label="Счёт на оплату">
                  <div>
                    <div className="widget-kicker">
                      <span>Оплата и документы</span>
                      <span className={`inv-pay-badge ${invPayBadgeClass}`}>
                        {paymentMeta.label}
                      </span>
                    </div>
                    <div className="inv-doc-head" style={{ marginTop: '8px' }}>
                      <div>
                        <div className="inv-num">Счёт {ORDER.invoice.number}</div>
                        <div className="inv-meta" style={{ marginTop: '6px' }}>
                          {paymentMeta.hint}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {scenario.invoiceAvailable ? (
                      <div className="inv-buttons">
                        <a
                          href={invoiceHref}
                          download={ORDER.invoice.filename}
                          className="btn btn-yellow"
                        >
                          <Download size={15} aria-hidden="true" />
                          <span>Скачать PDF</span>
                        </a>
                        <button
                          type="button"
                          className="btn btn-dark-ghost"
                          onClick={() => setActiveTab('invoice')}
                        >
                          <Eye size={15} aria-hidden="true" />
                          <span>Открыть счёт</span>
                        </button>
                      </div>
                    ) : (
                      <button type="button" className="btn" disabled aria-disabled="true">
                        Счёт ещё не сформирован
                      </button>
                    )}
                    <div className="inv-disclaimer">
                      {ORDER.invoice.filename} · {ORDER.invoice.note}
                    </div>
                  </div>
                </aside>
              </div>

              {/* Specification Table */}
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
            </>
          )}

          {activeTab === 'invoice' && (
            <InvoicePreview
              order={ORDER}
              scenario={scenario}
              summary={summary}
              invoiceHref={invoiceHref}
            />
          )}

          {activeTab === 'requisites' && <PayerCard payer={ORDER.payer} />}
        </main>

        <footer className="workspace-footer">
          <span>Дмитрий Мишин (@imadeuss), декабрь 2026</span>
          <span>
            All Rights Reserved · Прототип для оценки тестового задания · Учебные данные и счёт не
            для оплаты
          </span>
        </footer>
      </div>
    </div>
  );
}

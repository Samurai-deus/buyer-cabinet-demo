import {
  Check,
  Clock,
  CornerDownRight,
  PackageSearch,
  Search,
  Truck,
} from 'lucide-react';
import { formatRubFromKopecks } from '../domain/money';
import type { ItemFilterId, RawOrderItem } from '../types/order';

interface ItemsTableProps {
  allItems: readonly RawOrderItem[];
  filteredItems: readonly RawOrderItem[];
  activeFilter: ItemFilterId;
  onFilterChange: (next: ItemFilterId) => void;
  searchQuery: string;
  onSearchChange: (next: string) => void;
  totalLabel: string;
  totalNote: string;
  matchedTotalKopecks: number;
  hasAnyPriced: boolean;
  onApproveReplacement: () => void;
}

export function ItemsTable({
  allItems,
  filteredItems,
  activeFilter,
  onFilterChange,
  searchQuery,
  onSearchChange,
  totalLabel,
  totalNote,
  matchedTotalKopecks,
  hasAnyPriced,
  onApproveReplacement,
}: ItemsTableProps) {
  const matchedCount = allItems.filter((i) => i.status === 'matched').length;
  const unpricedCount = allItems.length - matchedCount;
  const fastCount = allItems.filter((i) => (i.shippingEta ?? '').includes('2-3')).length;
  const standardCount = allItems.filter((i) => (i.shippingEta ?? '').includes('5-7')).length;

  const filters: Array<{ id: ItemFilterId; label: string; count: number }> = [
    { id: 'all', label: 'Все позиции', count: allItems.length },
    { id: 'matched', label: 'Подобраны', count: matchedCount },
    { id: 'pending', label: 'Ожидают подбора', count: unpricedCount },
    { id: 'eta_fast', label: 'Отгрузка 2–3 р.д.', count: fastCount },
    { id: 'eta_standard', label: 'Отгрузка 5–7 р.д.', count: standardCount },
  ];

  const renderEta = (item: RawOrderItem) => {
    if (item.status === 'pending' || !item.shippingEta) {
      return (
        <span className="eta-chip is-pending">
          <Clock size={13} aria-hidden="true" />
          Уточняется
        </span>
      );
    }
    const isFast = item.shippingEta.includes('2-3');
    return (
      <span className={`eta-chip ${isFast ? 'is-fast' : ''}`}>
        <Truck size={13} aria-hidden="true" />
        {item.shippingEta}
      </span>
    );
  };

  return (
    <section className="spec-card" aria-label="Товарные позиции заявки">
      <div className="spec-header">
        <div className="spec-title-row">
          <h2 className="spec-title">Спецификация заявки</h2>
          <span className="spec-subtitle">
            Показано {filteredItems.length} из {allItems.length} позиций · слева ваш запрос, ниже
            подобранный товар поставщика
          </span>
        </div>

        <div className="spec-controls">
          <div className="filter-pills" role="tablist" aria-label="Фильтр товарных позиций">
            {filters.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={activeFilter === f.id}
                className={`filter-pill ${activeFilter === f.id ? 'is-active' : ''}`}
                onClick={() => onFilterChange(f.id)}
              >
                <span>{f.label}</span>
                <span className="filter-count">{f.count}</span>
              </button>
            ))}
          </div>

          <div className="search-box">
            <Search size={15} className="search-icon" aria-hidden="true" />
            <input
              type="search"
              className="search-input"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Поиск по названию, DN, артикулу…"
              aria-label="Поиск по позициям заявки"
            />
          </div>
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="empty-state">
          <PackageSearch size={28} aria-hidden="true" />
          <div>По выбранному фильтру и запросу позиций не найдено.</div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              onFilterChange('all');
              onSearchChange('');
            }}
          >
            Сбросить фильтры
          </button>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="spec-table-wrap">
            <table className="spec-table">
              <thead>
                <tr>
                  <th>№</th>
                  <th>Позиция заявки → Предложение поставщика</th>
                  <th className="col-num">Кол-во</th>
                  <th className="col-num">Цена</th>
                  <th className="col-num">Сумма</th>
                  <th>Срок отгрузки</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => {
                  const rowClass =
                    item.status === 'pending'
                      ? 'is-pending'
                      : item.status === 'approval_needed'
                        ? 'is-approval'
                        : '';
                  return (
                    <tr key={item.id} className={rowClass}>
                      <td className="row-idx">{item.id}</td>
                      <td>
                        <div className="item-mapping">
                          <div className="item-client-line">
                            <span className="item-role-tag">Ваш запрос</span>
                            <span className="item-client-name">{item.clientName}</span>
                          </div>

                          {item.status === 'pending' ? (
                            <div className="pending-callout">
                              <span className="pending-callout-title">
                                <Clock size={14} aria-hidden="true" />
                                Идёт подбор поставщика
                              </span>
                              <span className="pending-callout-desc">
                                Менеджер проверяет наличие и цену. Позиция не бесплатна и пока не
                                включена в предварительный итог.
                              </span>
                            </div>
                          ) : (
                            <div className="item-supplier-line">
                              <CornerDownRight
                                size={15}
                                className="item-arrow"
                                aria-hidden="true"
                              />
                              <div className="item-supplier-content">
                                <span className="item-role-tag">
                                  {item.status === 'approval_needed'
                                    ? 'Предложен аналог (требуется согласование)'
                                    : 'Подобрано поставщиком'}
                                </span>
                                <span className="item-supplier-name">{item.supplierName}</span>
                                {item.supplierSku && (
                                  <span className="item-sku">Арт. {item.supplierSku}</span>
                                )}
                                {item.status === 'approval_needed' && (
                                  <div className="approval-callout">
                                    <span className="approval-callout-text">
                                      {item.replacementNote}
                                    </span>
                                    <div>
                                      <button
                                        type="button"
                                        className="btn btn-amber btn-sm"
                                        onClick={onApproveReplacement}
                                      >
                                        <Check size={14} />
                                        <span>Согласовать аналог (+5 680 ₽)</span>
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="col-num">
                        {item.quantity} {item.unit}
                      </td>
                      <td className="col-num">
                        {item.unitPriceKopecks === null ? (
                          <span className="price-pending-badge">На расчёте</span>
                        ) : (
                          formatRubFromKopecks(item.unitPriceKopecks)
                        )}
                      </td>
                      <td className="col-num">
                        {item.lineTotalKopecks === null ? (
                          <span className="price-pending-badge">На расчёте</span>
                        ) : item.status === 'approval_needed' ? (
                          <span title="Будет добавлено к итогу после подтверждения">
                            +{formatRubFromKopecks(item.lineTotalKopecks)}
                          </span>
                        ) : (
                          <strong>{formatRubFromKopecks(item.lineTotalKopecks)}</strong>
                        )}
                      </td>
                      <td>{renderEta(item)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile card layout */}
          <div className="spec-mobile-list" aria-label="Карточки товарных позиций">
            {filteredItems.map((item) => {
              const cardClass = [
                'mobile-item-card',
                item.status === 'pending' ? 'is-pending' : '',
                item.status === 'approval_needed' ? 'is-approval' : '',
              ]
                .filter(Boolean)
                .join(' ');
              return (
                <article key={item.id} className={cardClass}>
                  <div className="mobile-card-top">
                    <span className="row-idx">Позиция № {item.id}</span>
                    {renderEta(item)}
                  </div>

                  <div className="item-mapping">
                    <div className="item-client-line">
                      <span className="item-role-tag">Ваш запрос</span>
                      <span className="item-client-name">{item.clientName}</span>
                    </div>

                    {item.status === 'pending' ? (
                      <div className="pending-callout">
                        <span className="pending-callout-title">
                          <Clock size={14} aria-hidden="true" />
                          Идёт подбор поставщика
                        </span>
                        <span className="pending-callout-desc">
                          Позиция не бесплатна — цена появится после подбора и обновит итог.
                        </span>
                      </div>
                    ) : (
                      <div className="item-supplier-line">
                        <CornerDownRight size={15} className="item-arrow" aria-hidden="true" />
                        <div className="item-supplier-content">
                          <span className="item-role-tag">
                            {item.status === 'approval_needed'
                              ? 'Предложен аналог'
                              : 'Подобрано поставщиком'}
                          </span>
                          <span className="item-supplier-name">{item.supplierName}</span>
                          {item.supplierSku && (
                            <span className="item-sku">Арт. {item.supplierSku}</span>
                          )}
                          {item.status === 'approval_needed' && (
                            <div className="approval-callout">
                              <span className="approval-callout-text">{item.replacementNote}</span>
                              <button
                                type="button"
                                className="btn btn-amber btn-sm"
                                onClick={onApproveReplacement}
                              >
                                <Check size={14} />
                                <span>Согласовать аналог (+5 680 ₽)</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mobile-metrics-grid">
                    <div className="mobile-metric">
                      <span className="mobile-metric-label">Количество</span>
                      <span className="mobile-metric-value">
                        {item.quantity} {item.unit}
                      </span>
                    </div>
                    <div className="mobile-metric">
                      <span className="mobile-metric-label">Цена</span>
                      <span className="mobile-metric-value">
                        {item.unitPriceKopecks === null
                          ? 'На расчёте'
                          : formatRubFromKopecks(item.unitPriceKopecks)}
                      </span>
                    </div>
                    <div className="mobile-metric">
                      <span className="mobile-metric-label">Сумма</span>
                      <span className="mobile-metric-value">
                        {item.lineTotalKopecks === null
                          ? 'На расчёте'
                          : item.status === 'approval_needed'
                            ? `+${formatRubFromKopecks(item.lineTotalKopecks)}`
                            : formatRubFromKopecks(item.lineTotalKopecks)}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <div className="spec-footer">
        <div className="spec-footer-note">{totalNote}</div>
        <div className="spec-footer-total">
          <span className="spec-footer-total-label">{totalLabel}</span>
          <span className="spec-footer-total-value">
            {hasAnyPriced ? formatRubFromKopecks(matchedTotalKopecks) : 'На расчёте'}
          </span>
        </div>
      </div>
    </section>
  );
}

import { Search } from 'lucide-react';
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
    { id: 'all', label: 'Все', count: allItems.length },
    { id: 'matched', label: 'Подобраны', count: matchedCount },
    { id: 'pending', label: 'Ждут подбора', count: unpricedCount },
    { id: 'eta_fast', label: '2–3 раб. дня', count: fastCount },
    { id: 'eta_standard', label: '5–7 раб. дней', count: standardCount },
  ];

  const formatShortEta = (eta: string | null, status: RawOrderItem['status']) => {
    if (status === 'pending' || !eta) return 'уточняется';
    return eta.replace(' рабочих дня после оплаты', ' р.д.').replace(' рабочих дней после оплаты', ' р.д.');
  };

  return (
    <section className="spec-section" aria-label="Товарные позиции заявки">
      <div className="spec-top">
        <h2 className="spec-h2">Спецификация</h2>
        <span className="spec-hint">
          Показано {filteredItems.length} из {allItems.length} · сверху позиция вашей заявки, ниже
          предложение поставщика
        </span>
      </div>

      <div className="spec-toolbar">
        <div className="tab-strip" role="tablist" aria-label="Фильтр товарных позиций">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={activeFilter === f.id}
              className={`tab-btn ${activeFilter === f.id ? 'is-active' : ''}`}
              onClick={() => onFilterChange(f.id)}
            >
              <span>{f.label}</span>
              <span className="tab-cnt">{f.count}</span>
            </button>
          ))}
        </div>

        <div className="search-wrap">
          <Search size={14} className="search-ico" aria-hidden="true" />
          <input
            type="search"
            className="search-field"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Поиск по названию, DN, артикулу…"
            aria-label="Поиск по позициям заявки"
          />
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="empty-box">
          <div>По выбранному фильтру позиций не найдено.</div>
          <button
            type="button"
            className="btn-outline"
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
          <div className="table-wrap">
            <table className="items-table">
              <thead>
                <tr>
                  <th>№</th>
                  <th>Позиция заявки / предложение поставщика</th>
                  <th className="num">Кол-во</th>
                  <th className="num">Цена</th>
                  <th className="num">Сумма</th>
                  <th>Отгрузка после оплаты</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => {
                  const rowCls =
                    item.status === 'pending'
                      ? 'row-pending'
                      : item.status === 'approval_needed'
                        ? 'row-approval'
                        : '';
                  return (
                    <tr key={item.id} className={rowCls}>
                      <td className="col-idx">{item.id}</td>
                      <td>
                        <div className="pair-cell">
                          <div className="pair-client">{item.clientName}</div>

                          {item.status === 'pending' ? (
                            <div className="pair-pending-text">
                              <span className="status-dot is-amber" aria-hidden="true" />
                              <span>
                                Идёт подбор у поставщиков — не бесплатная позиция, в предварительный
                                итог не входит
                              </span>
                            </div>
                          ) : (
                            <div className="pair-supplier">
                              <span className="pair-supplier-prefix">
                                {item.status === 'approval_needed'
                                  ? 'Предложен аналог: '
                                  : 'Поставщик: '}
                              </span>
                              <span>{item.supplierName}</span>
                              {item.supplierSku && (
                                <span className="pair-sku">{item.supplierSku}</span>
                              )}
                            </div>
                          )}

                          {item.status === 'approval_needed' && (
                            <div className="pair-approval-row">
                              <button
                                type="button"
                                className="btn-solid"
                                style={{ padding: '6px 12px', fontSize: '12.5px' }}
                                onClick={onApproveReplacement}
                              >
                                Согласовать аналог (+5 680 ₽)
                              </button>
                              <span className="pair-approval-note">{item.replacementNote}</span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="num">
                        {item.quantity} {item.unit}
                      </td>
                      <td className="num">
                        {item.unitPriceKopecks === null ? (
                          <span className="price-unpriced">на расчёте</span>
                        ) : (
                          formatRubFromKopecks(item.unitPriceKopecks)
                        )}
                      </td>
                      <td className="num">
                        {item.lineTotalKopecks === null ? (
                          <span className="price-unpriced">на расчёте</span>
                        ) : item.status === 'approval_needed' ? (
                          <span>+{formatRubFromKopecks(item.lineTotalKopecks)}</span>
                        ) : (
                          <strong>{formatRubFromKopecks(item.lineTotalKopecks)}</strong>
                        )}
                      </td>
                      <td>
                        <span
                          className={`eta-text ${item.status === 'pending' ? 'is-pending' : ''}`}
                          title={item.shippingEta ?? 'Срок отгрузки уточняется'}
                        >
                          {formatShortEta(item.shippingEta, item.status)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mobile-list" aria-label="Список товарных позиций">
            {filteredItems.map((item) => {
              const rowCls = [
                'mobile-row',
                item.status === 'pending' ? 'row-pending' : '',
                item.status === 'approval_needed' ? 'row-approval' : '',
              ]
                .filter(Boolean)
                .join(' ');
              return (
                <article key={item.id} className={rowCls}>
                  <div className="mobile-row-head">
                    <span className="mobile-num">Позиция № {item.id}</span>
                    <span
                      className={`eta-text ${item.status === 'pending' ? 'is-pending' : ''}`}
                    >
                      {item.status === 'pending'
                        ? 'Срок уточняется'
                        : `Отгрузка: ${formatShortEta(item.shippingEta, item.status)}`}
                    </span>
                  </div>

                  <div className="pair-client">{item.clientName}</div>

                  {item.status === 'pending' ? (
                    <div className="pair-pending-text">
                      <span className="status-dot is-amber" aria-hidden="true" />
                      <span>Идёт подбор у поставщиков — пока не входит в итог</span>
                    </div>
                  ) : (
                    <div className="pair-supplier">
                      <span className="pair-supplier-prefix">
                        {item.status === 'approval_needed' ? 'Аналог: ' : 'Поставщик: '}
                      </span>
                      <span>{item.supplierName}</span>
                      {item.supplierSku && <span className="pair-sku">{item.supplierSku}</span>}
                    </div>
                  )}

                  {item.status === 'approval_needed' && (
                    <div className="pair-approval-row">
                      <button
                        type="button"
                        className="btn-solid"
                        style={{ padding: '7px 12px', fontSize: '13px' }}
                        onClick={onApproveReplacement}
                      >
                        Согласовать аналог (+5 680 ₽)
                      </button>
                    </div>
                  )}

                  <div className="mobile-nums">
                    <div>
                      <span className="mobile-metric-k">Кол-во</span>
                      <span className="mobile-metric-v">
                        {item.quantity} {item.unit}
                      </span>
                    </div>
                    <div>
                      <span className="mobile-metric-k">Цена</span>
                      <span className="mobile-metric-v">
                        {item.unitPriceKopecks === null ? (
                          <span className="price-unpriced">на расчёте</span>
                        ) : (
                          formatRubFromKopecks(item.unitPriceKopecks)
                        )}
                      </span>
                    </div>
                    <div>
                      <span className="mobile-metric-k">Сумма</span>
                      <span className="mobile-metric-v">
                        {item.lineTotalKopecks === null ? (
                          <span className="price-unpriced">на расчёте</span>
                        ) : item.status === 'approval_needed' ? (
                          `+${formatRubFromKopecks(item.lineTotalKopecks)}`
                        ) : (
                          formatRubFromKopecks(item.lineTotalKopecks)
                        )}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <div className="table-summary-bar">
        <div className="table-summary-note">{totalNote}</div>
        <div className="table-summary-right">
          <span className="table-summary-label">{totalLabel}</span>
          <span className="table-summary-sum">
            {hasAnyPriced ? formatRubFromKopecks(matchedTotalKopecks) : 'на расчёте'}
          </span>
        </div>
      </div>
    </section>
  );
}

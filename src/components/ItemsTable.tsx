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
    { id: 'eta_fast', label: '2–3 р.д.', count: fastCount },
    { id: 'eta_standard', label: '5–7 р.д.', count: standardCount },
  ];

  const shortEta = (eta: string | null, status: RawOrderItem['status']) => {
    if (status === 'pending' || !eta) return 'уточняется';
    return eta
      .replace(' рабочих дня после оплаты', ' раб. дня')
      .replace(' рабочих дней после оплаты', ' раб. дней');
  };

  return (
    <section className="panel spec-panel" aria-label="Товарные позиции заявки">
      <div className="spec-head">
        <div className="spec-title-bar">
          <h2>Спецификация</h2>
          <span className="spec-count-note">
            Показано {filteredItems.length} из {allItems.length} · ваш запрос и подобранный товар
            поставщика
          </span>
        </div>

        <div className="spec-controls">
          <div className="seg-filters" role="tablist" aria-label="Фильтр товарных позиций">
            {filters.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={activeFilter === f.id}
                className={`seg-btn ${activeFilter === f.id ? 'is-active' : ''}`}
                onClick={() => onFilterChange(f.id)}
              >
                <span>{f.label}</span>
                <span className="seg-cnt">{f.count}</span>
              </button>
            ))}
          </div>

          <div className="search-box">
            <Search size={14} aria-hidden="true" />
            <input
              type="search"
              className="search-input"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Поиск по названию или артикулу"
              aria-label="Поиск по позициям заявки"
            />
          </div>
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="empty-state">
          <div>По выбранному фильтру позиций не найдено.</div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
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
          <div className="spec-table-wrap">
            <table className="spec-table">
              <thead>
                <tr>
                  <th>№</th>
                  <th>Ваш запрос / предложение поставщика</th>
                  <th className="num">Кол-во</th>
                  <th className="num">Цена</th>
                  <th className="num">Сумма</th>
                  <th>Отгрузка</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => {
                  const rowCls =
                    item.status === 'pending'
                      ? 'is-pending'
                      : item.status === 'approval_needed'
                        ? 'is-approval'
                        : '';
                  return (
                    <tr key={item.id} className={rowCls}>
                      <td className="idx-num">{item.id}</td>
                      <td>
                        <div className="item-stack">
                          <div className="item-req">{item.clientName}</div>

                          {item.status === 'pending' ? (
                            <div className="pending-inline">
                              <span className="dot" aria-hidden="true" />
                              <span>Идёт подбор у поставщиков — пока не входит в итог</span>
                            </div>
                          ) : (
                            <div className="item-sup">
                              <span className="item-sup-tag">
                                {item.status === 'approval_needed' ? 'Аналог: ' : 'Поставщик: '}
                              </span>
                              <span>{item.supplierName}</span>
                              {item.supplierSku && (
                                <span className="sku-tag">{item.supplierSku}</span>
                              )}
                            </div>
                          )}

                          {item.status === 'approval_needed' && (
                            <div className="approval-inline">
                              <button
                                type="button"
                                className="btn btn-yellow btn-sm"
                                onClick={onApproveReplacement}
                              >
                                Согласовать аналог (+5 680 ₽)
                              </button>
                              <span style={{ fontSize: '12px', color: 'var(--ink-2)' }}>
                                {item.replacementNote}
                              </span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="num">
                        {item.quantity} {item.unit}
                      </td>
                      <td className="num">
                        {item.unitPriceKopecks === null ? (
                          <span className="unpriced-tag">На расчёте</span>
                        ) : (
                          formatRubFromKopecks(item.unitPriceKopecks)
                        )}
                      </td>
                      <td className="num">
                        {item.lineTotalKopecks === null ? (
                          <span className="unpriced-tag">На расчёте</span>
                        ) : item.status === 'approval_needed' ? (
                          <span>+{formatRubFromKopecks(item.lineTotalKopecks)}</span>
                        ) : (
                          <strong>{formatRubFromKopecks(item.lineTotalKopecks)}</strong>
                        )}
                      </td>
                      <td>
                        <span className={`eta-val ${item.status === 'pending' ? 'is-amber' : ''}`}>
                          {shortEta(item.shippingEta, item.status)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mobile-spec" aria-label="Карточки позиций">
            {filteredItems.map((item) => {
              const cls = [
                'm-card',
                item.status === 'pending' ? 'is-pending' : '',
                item.status === 'approval_needed' ? 'is-approval' : '',
              ]
                .filter(Boolean)
                .join(' ');
              return (
                <article key={item.id} className={cls}>
                  <div className="m-card-head">
                    <span className="mono">Позиция № {item.id}</span>
                    <span className={`eta-val ${item.status === 'pending' ? 'is-amber' : ''}`}>
                      {shortEta(item.shippingEta, item.status)}
                    </span>
                  </div>

                  <div className="item-req">{item.clientName}</div>

                  {item.status === 'pending' ? (
                    <div className="pending-inline">
                      <span className="dot" aria-hidden="true" />
                      <span>Идёт подбор — не входит в итог</span>
                    </div>
                  ) : (
                    <div className="item-sup">
                      <span className="item-sup-tag">
                        {item.status === 'approval_needed' ? 'Аналог: ' : 'Поставщик: '}
                      </span>
                      <span>{item.supplierName}</span>
                      {item.supplierSku && <span className="sku-tag">{item.supplierSku}</span>}
                    </div>
                  )}

                  {item.status === 'approval_needed' && (
                    <div className="approval-inline">
                      <button
                        type="button"
                        className="btn btn-yellow btn-sm"
                        onClick={onApproveReplacement}
                      >
                        Согласовать аналог (+5 680 ₽)
                      </button>
                    </div>
                  )}

                  <div className="m-nums">
                    <div>
                      <span className="m-num-k">Кол-во</span>
                      <span className="m-num-v">
                        {item.quantity} {item.unit}
                      </span>
                    </div>
                    <div>
                      <span className="m-num-k">Цена</span>
                      <span className="m-num-v">
                        {item.unitPriceKopecks === null ? (
                          <span className="unpriced-tag">На расчёте</span>
                        ) : (
                          formatRubFromKopecks(item.unitPriceKopecks)
                        )}
                      </span>
                    </div>
                    <div>
                      <span className="m-num-k">Сумма</span>
                      <span className="m-num-v">
                        {item.lineTotalKopecks === null ? (
                          <span className="unpriced-tag">На расчёте</span>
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

      <div className="spec-bottom">
        <div className="spec-bottom-note">{totalNote}</div>
        <div className="spec-bottom-total">
          <span>{totalLabel}</span>
          <strong>
            {hasAnyPriced ? formatRubFromKopecks(matchedTotalKopecks) : 'На расчёте'}
          </strong>
        </div>
      </div>
    </section>
  );
}

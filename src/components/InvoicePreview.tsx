import { Download, Printer } from 'lucide-react';
import { formatRubFromKopecks } from '../domain/money';
import type { OrderSummary } from '../domain/money';
import type { RawOrderData, ScenarioView } from '../types/order';

interface InvoicePreviewProps {
  order: RawOrderData;
  scenario: ScenarioView;
  summary: OrderSummary;
  invoiceHref: string;
}

export function InvoicePreview({
  order,
  scenario,
  summary,
  invoiceHref,
}: InvoicePreviewProps) {
  const pricedItems = scenario.items.filter((it) => it.status === 'matched');
  const unpricedItems = scenario.items.filter((it) => it.status !== 'matched');

  return (
    <>
      <div className="invoice-tab-bar">
        <div style={{ fontSize: '13.5px', color: 'var(--ink-2)' }}>
          {scenario.invoiceAvailable
            ? 'Предпросмотр счёта синхронизирован с текущим составом заявки. Оригинальный учебный PDF также доступен для скачивания.'
            : scenario.invoiceUnavailableReason}
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {scenario.invoiceAvailable && (
            <>
              <a
                href={invoiceHref}
                download={order.invoice.filename}
                className="btn btn-yellow btn-sm"
              >
                <Download size={14} aria-hidden="true" />
                <span>Скачать {order.invoice.filename}</span>
              </a>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => window.print()}
              >
                <Printer size={14} aria-hidden="true" />
                <span>Печать / Сохранить PDF</span>
              </button>
            </>
          )}
        </div>
      </div>

      {!scenario.invoiceAvailable ? (
        <section className="panel" style={{ textAlign: 'center', padding: '44px 24px' }}>
          <h3 style={{ margin: '0 0 8px' }}>Счёт ещё не сформирован</h3>
          <p style={{ margin: 0, color: 'var(--ink-2)', fontSize: '14px' }}>
            {scenario.invoiceUnavailableReason}
          </p>
        </section>
      ) : (
        <article className="invoice-sheet" aria-label={`Счёт ${order.invoice.number}`}>
          <div className="inv-sheet-top">
            <div>
              <h2 className="inv-sheet-title">
                {scenario.invoiceIsPreliminary ? 'Предварительный учебный счёт' : 'Учебный счёт'}{' '}
                <span className="mono">{order.invoice.number}</span>
              </h2>
              <div className="inv-sheet-sub">
                К заявке <span className="mono">№ {order.number}</span> · включено позиций:{' '}
                {pricedItems.length} из {scenario.items.length}
              </div>
            </div>
            <span
              className={`status-chip ${
                scenario.paymentStatus === 'paid' ? 'is-green' : 'is-amber'
              }`}
            >
              <span className="dot" aria-hidden="true" />
              <span>{scenario.paymentStatus === 'paid' ? 'Оплачен' : 'Не оплачен'}</span>
            </span>
          </div>

          <div className="inv-training-banner">
            ВЫМЫШЛЕННЫЕ УЧЕБНЫЕ ДАННЫЕ · {order.invoice.note} Банковские реквизиты не указаны.
          </div>

          <div className="inv-parties">
            <div className="inv-party">
              <span className="inv-party-role">Поставщик</span>
              <span className="inv-party-name">ООО Учебный поставщик</span>
              <span className="inv-party-line">Вымышленная торговая организация</span>
              <span className="inv-party-line">Документ предназначен для демонстрации</span>
            </div>
            <div className="inv-party">
              <span className="inv-party-role">Плательщик</span>
              <span className="inv-party-name">{order.payer.name}</span>
              <span className="inv-party-line mono">
                ИНН {order.payer.inn} / КПП {order.payer.kpp}
              </span>
              <span className="inv-party-line">
                {order.payer.address} · {order.payer.email}
              </span>
            </div>
          </div>

          <div className="spec-table-wrap">
            <table className="inv-table">
              <thead>
                <tr>
                  <th>№</th>
                  <th>Товар поставщика</th>
                  <th className="num">Кол-во</th>
                  <th className="num">Цена</th>
                  <th className="num">Сумма</th>
                </tr>
              </thead>
              <tbody>
                {pricedItems.map((item, idx) => (
                  <tr key={item.id}>
                    <td className="mono" style={{ color: 'var(--ink-3)' }}>
                      {idx + 1}
                    </td>
                    <td>
                      <div>{item.supplierName}</div>
                      <div style={{ fontSize: '12px', color: 'var(--ink-3)' }}>
                        Арт. {item.supplierSku} · отгрузка: {item.shippingEta}
                      </div>
                    </td>
                    <td className="num">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="num">
                      {item.unitPriceKopecks !== null
                        ? formatRubFromKopecks(item.unitPriceKopecks)
                        : '—'}
                    </td>
                    <td className="num">
                      <strong>
                        {item.lineTotalKopecks !== null
                          ? formatRubFromKopecks(item.lineTotalKopecks)
                          : '—'}
                      </strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="inv-total-block">
            <div className="inv-total-main">
              Итого к оплате:{' '}
              <span className="mono">{formatRubFromKopecks(summary.matchedTotalKopecks)}</span>
            </div>
            <div className="inv-total-sub">
              Учебная сумма; отдельное начисление НДС не предусмотрено.
            </div>
          </div>

          <div className="inv-notes-footer">
            {unpricedItems.length > 0 ? (
              unpricedItems.map((it) => (
                <div key={it.id} style={{ color: 'var(--status-amber)', fontWeight: 500 }}>
                  Позиция № {it.id} («{it.clientName}», {it.quantity} {it.unit}) —{' '}
                  {it.status === 'approval_needed'
                    ? 'ожидает вашего согласования замены, пока не включена в счёт.'
                    : 'ожидает подбора поставщика, в счёт и итог не включена.'}
                </div>
              ))
            ) : (
              <div style={{ color: 'var(--status-green)', fontWeight: 500 }}>
                В счёт включены все {pricedItems.length} позиций заявки (демо-сценарий полного
                подбора; оригинальный файл invoice-demo.pdf содержит 9 позиций на 131 786 ₽).
              </div>
            )}
          </div>
        </article>
      )}
    </>
  );
}

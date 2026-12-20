import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { PayerInfo } from '../types/order';

interface PayerCardProps {
  payer: PayerInfo;
}

export function PayerCard({ payer }: PayerCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const text = [
      payer.name,
      `ИНН: ${payer.inn}`,
      `КПП: ${payer.kpp}`,
      `Адрес: ${payer.address}`,
      `Email: ${payer.email}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="req-grid">
      <section className="panel" aria-label="Реквизиты плательщика">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '10px',
            flexWrap: 'wrap',
          }}
        >
          <h2 style={{ margin: 0, fontSize: '17px' }}>Реквизиты плательщика</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleCopy}>
            {copied ? <Check size={13} /> : <Copy size={13} />}
            <span>{copied ? 'Скопировано' : 'Скопировать всё'}</span>
          </button>
        </div>

        <div className="req-row">
          <span className="req-k">Организация</span>
          <span className="req-v">{payer.name}</span>
        </div>
        <div className="req-row">
          <span className="req-k">ИНН / КПП</span>
          <span className="req-v mono">
            {payer.inn} / {payer.kpp}
          </span>
        </div>
        <div className="req-row">
          <span className="req-k">Юридический адрес</span>
          <span className="req-v">{payer.address}</span>
        </div>
        <div className="req-row">
          <span className="req-k">Email для счетов</span>
          <span className="req-v">{payer.email}</span>
        </div>
        {payer.isFictional && (
          <div style={{ marginTop: '10px', fontSize: '12px', color: 'var(--ink-3)' }}>
            {payer.note}
          </div>
        )}
      </section>

      <section className="panel" aria-label="Модель статусов заявки">
        <h2 style={{ margin: '0 0 10px', fontSize: '17px' }}>Как устроены статусы заявки</h2>
        <div style={{ fontSize: '13.5px', color: 'var(--ink-2)' }}>
          Статус обработки и статус оплаты разделены на два независимых контура, чтобы покупатель
          всегда отличал работу менеджера по подбору от оплаты счёта:
        </div>
        <ul className="model-list">
          <li>
            <strong>Обработка:</strong> Принята → Подбор позиций (9/10) → [Согласование аналога] →
            Предложение готово (10/10) → Сборка и отгрузка → Завершена.
          </li>
          <li>
            <strong>Оплата:</strong> Счёт не выставлен → Не оплачена (предварительный) → Ожидает
            оплаты → Оплачена.
          </li>
          <li>
            <strong>Необработанные позиции:</strong> никогда не показываются как 0 ₽; итог явно
            помечен как предварительный до оценки всех строк.
          </li>
        </ul>
      </section>
    </div>
  );
}

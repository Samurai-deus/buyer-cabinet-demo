import { useState } from 'react';
import { Building2, Check, Copy } from 'lucide-react';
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
    <section className="payer-card" aria-label="Реквизиты покупателя и плательщика">
      <div className="payer-head">
        <div className="payer-title-row">
          <Building2 size={16} color="var(--pipe-steel)" aria-hidden="true" />
          <h2 className="payer-heading">Покупатель / плательщик</h2>
          {payer.isFictional && (
            <span className="payer-fictional-badge">{payer.note}</span>
          )}
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleCopy}
          aria-label="Скопировать реквизиты плательщика"
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
          <span>{copied ? 'Скопировано' : 'Скопировать реквизиты'}</span>
        </button>
      </div>

      <div className="payer-grid">
        <div className="payer-field">
          <span className="payer-field-label">Организация</span>
          <span className="payer-field-value">{payer.name}</span>
        </div>
        <div className="payer-field">
          <span className="payer-field-label">ИНН / КПП</span>
          <span className="payer-field-value is-mono">
            {payer.inn} / {payer.kpp}
          </span>
        </div>
        <div className="payer-field">
          <span className="payer-field-label">Юридический адрес</span>
          <span className="payer-field-value">{payer.address}</span>
        </div>
        <div className="payer-field">
          <span className="payer-field-label">Почта для счетов и уведомлений</span>
          <span className="payer-field-value">{payer.email}</span>
        </div>
      </div>
    </section>
  );
}

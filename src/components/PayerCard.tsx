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
    <section className="payer-section" aria-label="Реквизиты покупателя и плательщика">
      <div className="payer-top">
        <div className="payer-label">
          <span>Покупатель и плательщик</span>
          {payer.isFictional && <span className="payer-note-muted">{payer.note}</span>}
        </div>
        <button
          type="button"
          className="btn-outline"
          onClick={handleCopy}
          aria-label="Скопировать реквизиты плательщика"
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
          <span>{copied ? 'Скопировано' : 'Скопировать реквизиты'}</span>
        </button>
      </div>

      <div className="payer-cols">
        <div className="payer-cell">
          <span className="payer-k">Организация</span>
          <span className="payer-v">{payer.name}</span>
        </div>
        <div className="payer-cell">
          <span className="payer-k">ИНН / КПП</span>
          <span className="payer-v mono">
            {payer.inn} / {payer.kpp}
          </span>
        </div>
        <div className="payer-cell">
          <span className="payer-k">Адрес</span>
          <span className="payer-v">{payer.address}</span>
        </div>
        <div className="payer-cell">
          <span className="payer-k">Email для документов</span>
          <span className="payer-v">{payer.email}</span>
        </div>
      </div>
    </section>
  );
}

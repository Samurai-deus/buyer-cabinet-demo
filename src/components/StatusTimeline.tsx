import { Check } from 'lucide-react';
import { getTimelineStepIndex, PROCESSING_TIMELINE } from '../domain/scenarios';
import type { ProcessingStageId } from '../types/order';

interface StatusTimelineProps {
  currentStage: ProcessingStageId;
  matchedCount: number;
  totalCount: number;
}

export function StatusTimeline({
  currentStage,
  matchedCount,
  totalCount,
}: StatusTimelineProps) {
  const currentIdx = getTimelineStepIndex(currentStage);
  const needsApproval = currentStage === 'approval_required';

  return (
    <ol className="stepper" aria-label="Этапы обработки заявки">
      {PROCESSING_TIMELINE.map((step, index) => {
        const isDone = index < currentIdx;
        const isCurrent = index === currentIdx;
        const isAttention = isCurrent && needsApproval;

        const cls = [
          'step-item',
          isDone ? 'is-done' : '',
          isCurrent && !isAttention ? 'is-current' : '',
          isAttention ? 'is-attention' : '',
        ]
          .filter(Boolean)
          .join(' ');

        let sub = '';
        if (step.id === 'matching' && isCurrent) {
          sub = needsApproval
            ? `Ждёт решения · ${matchedCount}/${totalCount}`
            : `Подобрано ${matchedCount} из ${totalCount}`;
        } else if (isDone) {
          sub = 'Выполнено';
        } else if (isCurrent) {
          sub = 'Текущий этап';
        }

        return (
          <li key={step.id} className={cls} aria-current={isCurrent ? 'step' : undefined}>
            <div className="step-bar-wrap">
              <span className="step-node" aria-hidden="true">
                {isDone ? <Check size={12} strokeWidth={3} /> : index + 1}
              </span>
              <span className="step-connector" aria-hidden="true" />
            </div>
            <div>
              <div className="step-name">{step.shortLabel}</div>
              {sub && <div className="step-sub">{sub}</div>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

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
    <ol className="track" aria-label="Этапы обработки заявки">
      {PROCESSING_TIMELINE.map((step, index) => {
        const isDone = index < currentIdx;
        const isCurrent = index === currentIdx;
        const isAttention = isCurrent && needsApproval;

        const cls = [
          'track-step',
          isDone ? 'is-done' : '',
          isCurrent && !isAttention ? 'is-current' : '',
          isAttention ? 'is-attention' : '',
        ]
          .filter(Boolean)
          .join(' ');

        let meta = '';
        if (step.id === 'matching' && isCurrent) {
          meta = needsApproval
            ? `Ждёт решения · ${matchedCount}/${totalCount}`
            : `Готово ${matchedCount} из ${totalCount}`;
        } else if (isDone) {
          meta = 'Пройден';
        } else if (isCurrent) {
          meta = 'Сейчас';
        }

        return (
          <li key={step.id} className={cls} aria-current={isCurrent ? 'step' : undefined}>
            <div className="track-line" aria-hidden="true" />
            <div>
              <div className="track-label">{step.shortLabel}</div>
              {meta && <div className="track-meta">{meta}</div>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

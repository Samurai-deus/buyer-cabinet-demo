import { CheckCircle2, Circle, Clock, AlertTriangle } from 'lucide-react';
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
    <div className="timeline" role="list" aria-label="Этапы обработки заявки">
      {PROCESSING_TIMELINE.map((step, index) => {
        const isDone = index < currentIdx;
        const isCurrent = index === currentIdx;
        const isAttention = isCurrent && needsApproval;

        const stepClass = [
          'timeline-step',
          isDone ? 'is-done' : '',
          isCurrent && !isAttention ? 'is-current' : '',
          isAttention ? 'is-attention' : '',
        ]
          .filter(Boolean)
          .join(' ');

        let stepSub = step.shortLabel;
        if (step.id === 'matching' && isCurrent) {
          stepSub = needsApproval
            ? `Ждёт решения (${matchedCount}/${totalCount})`
            : `Подобрано ${matchedCount} из ${totalCount}`;
        } else if (isDone) {
          stepSub = 'Выполнено';
        } else if (isCurrent) {
          stepSub = 'Текущий этап';
        } else {
          stepSub = 'Далее';
        }

        return (
          <div
            key={step.id}
            className={stepClass}
            role="listitem"
            aria-current={isCurrent ? 'step' : undefined}
          >
            <div className="timeline-bar" aria-hidden="true" />
            <div>
              <div className="timeline-step-head">
                {isDone ? (
                  <CheckCircle2 size={14} aria-hidden="true" />
                ) : isAttention ? (
                  <AlertTriangle size={14} aria-hidden="true" />
                ) : isCurrent ? (
                  <Clock size={14} aria-hidden="true" />
                ) : (
                  <Circle size={14} aria-hidden="true" />
                )}
                <span>{step.label}</span>
              </div>
              <div className="timeline-step-meta">{stepSub}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

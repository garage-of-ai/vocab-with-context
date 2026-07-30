import { WIZARD_STEPS, stepIndexOf, type StepId } from './steps';

interface StepperProps {
  current: StepId;
  reachableIndex: number;
  onGo: (step: StepId) => void;
}

export function Stepper({ current, reachableIndex, onGo }: StepperProps) {
  const currentIndex = stepIndexOf(current);

  return (
    <nav className="stepper" aria-label="Các bước tạo từ vựng">
      {WIZARD_STEPS.map((step, index) => {
        const state = index < currentIndex ? 'done' : index === currentIndex ? 'current' : 'todo';
        const disabled = index > reachableIndex;
        return (
          <button
            type="button"
            key={step.id}
            className={`step-chip ${state}`}
            disabled={disabled}
            aria-current={index === currentIndex ? 'step' : undefined}
            onClick={() => onGo(step.id)}
          >
            <span className="dot" aria-hidden="true">
              {step.mark}
            </span>
            {step.title}
          </button>
        );
      })}
    </nav>
  );
}

import React from 'react';
import { Step } from '../types';
import { Check } from 'lucide-react';

interface StepIndicatorProps {
  currentStep: Step;
  onStepClick: (step: 1 | 2 | 3) => void;
  canNavigateTo: (step: 1 | 2 | 3) => boolean;
}

const STEPS = [
  { number: 1, label: 'Room Photo & Scope' },
  { number: 2, label: 'Materials & Combination' },
  { number: 3, label: 'AI Preview' },
] as const;

export const StepIndicator: React.FC<StepIndicatorProps> = ({
  currentStep,
  onStepClick,
  canNavigateTo,
}) => {
  if (currentStep === 'home') return null;

  return (
    <div className="bg-stone-50 border-b border-stone-200 py-4 px-4 sm:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between relative">
          <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-0.5 bg-stone-200 z-0 hidden sm:block" />

          {STEPS.map((s) => {
            const isCurrent = currentStep === s.number;
            const isCompleted = typeof currentStep === 'number' && currentStep > s.number;
            const clickable = canNavigateTo(s.number);

            return (
              <button
                key={s.number}
                disabled={!clickable}
                onClick={() => clickable && onStepClick(s.number)}
                className={`relative z-10 flex flex-col sm:flex-row items-center space-y-1 sm:space-y-0 sm:space-x-3 group focus:outline-none ${
                  clickable ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'
                }`}
              >
                <div
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-xs sm:text-sm font-bold transition-all ${
                    isCurrent
                      ? 'bg-stone-900 text-white ring-4 ring-stone-200 shadow-md'
                      : isCompleted
                      ? 'bg-emerald-600 text-white'
                      : 'bg-stone-200 text-stone-600'
                  }`}
                >
                  {isCompleted ? <Check className="w-4 h-4" /> : `0${s.number}`}
                </div>
                <div className="text-center sm:text-left">
                  <span
                    className={`block text-[11px] sm:text-xs font-semibold tracking-wide ${
                      isCurrent
                        ? 'text-stone-900 font-bold'
                        : isCompleted
                        ? 'text-emerald-700'
                        : 'text-stone-500'
                    }`}
                  >
                    STEP 0{s.number}
                  </span>
                  <span
                    className={`hidden sm:block text-xs font-medium ${
                      isCurrent ? 'text-stone-900 font-semibold' : 'text-stone-600'
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

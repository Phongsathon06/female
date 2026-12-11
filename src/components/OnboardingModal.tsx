import React, { useState } from 'react';
import { Calendar, Droplets } from 'lucide-react';
import { addDays, toDateKey } from '../utils/cycleCalculator';

interface OnboardingModalProps {
  isOpen: boolean;
  onComplete: (payload: {
    lastPeriodStart: string;
    cycleLength: number;
    periodLength: number;
  }) => void;
  onSkip: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpen,
  onComplete,
  onSkip,
}) => {
  const defaultStart = addDays(toDateKey(new Date()), -10);
  const [lastPeriodStart, setLastPeriodStart] = useState(defaultStart);
  const [cycleLength, setCycleLength] = useState(28);
  const [periodLength, setPeriodLength] = useState(5);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFF0F3] text-[#E84A69]">
            <Droplets className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-extrabold text-[#231B20]">ตั้งค่ารอบล่าสุด</h2>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label htmlFor="onboard-start" className="flex items-center gap-1.5 text-xs font-semibold text-[#231B20]">
              <Calendar className="h-3.5 w-3.5 text-[#E84A69]" />
              <span>วันแรกของประจำเดือนล่าสุด</span>
            </label>
            <input
              id="onboard-start"
              type="date"
              max={toDateKey(new Date())}
              value={lastPeriodStart}
              onChange={(e) => setLastPeriodStart(e.target.value)}
              className="mt-1.5 min-h-[46px] w-full rounded-2xl border border-[#E6DCD9] bg-[#FAF8F7] px-3.5 text-sm font-semibold text-[#231B20] tabular-nums focus:border-[#E84A69] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="onboard-period" className="block text-xs font-semibold text-[#231B20]">
                มี ปจด. (วัน)
              </label>
              <input
                id="onboard-period"
                type="number"
                min={2}
                max={10}
                value={periodLength}
                onChange={(e) => setPeriodLength(Math.min(10, Math.max(2, Number(e.target.value) || 5)))}
                className="mt-1.5 min-h-[46px] w-full rounded-2xl border border-[#E6DCD9] bg-[#FAF8F7] px-3.5 text-sm font-semibold text-[#231B20] tabular-nums focus:border-[#E84A69] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="onboard-cycle" className="block text-xs font-semibold text-[#231B20]">
                ความยาวรอบ (วัน)
              </label>
              <input
                id="onboard-cycle"
                type="number"
                min={20}
                max={45}
                value={cycleLength}
                onChange={(e) => setCycleLength(Math.min(45, Math.max(20, Number(e.target.value) || 28)))}
                className="mt-1.5 min-h-[46px] w-full rounded-2xl border border-[#E6DCD9] bg-[#FAF8F7] px-3.5 text-sm font-semibold text-[#231B20] tabular-nums focus:border-[#E84A69] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 space-y-2">
          <button
            type="button"
            onClick={() =>
              onComplete({
                lastPeriodStart,
                cycleLength,
                periodLength,
              })
            }
            className="min-h-[48px] w-full rounded-2xl bg-[#E84A69] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#D43558]"
          >
            บันทึก
          </button>
          <button
            type="button"
            onClick={onSkip}
            className="min-h-[44px] w-full rounded-2xl py-2.5 text-xs font-medium text-[#6E5F66] hover:bg-[#FAF8F7]"
          >
            ข้าม
          </button>
        </div>
      </div>
    </div>
  );
};

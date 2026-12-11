import React from 'react';
import {
  Activity,
  Bot,
  CalendarDays,
  ChevronRight,
  Droplets,
  Plus,
} from 'lucide-react';
import { CycleOverview, DayLog, UserSettings } from '../types/cycle';
import {
  THAI_WEEKDAYS_SHORT,
  addDays,
  computeCycleOverview,
  formatThaiDate,
  formatThaiDayMonth,
  getDayStatus,
  parseDateKey,
  toDateKey,
} from '../utils/cycleCalculator';
import { CycleWheel } from './CycleWheel';

interface TodayViewProps {
  periodDays: string[];
  logs: Record<string, DayLog>;
  settings: UserSettings;
  selectedDateKey: string;
  onSelectDate: (dateKey: string) => void;
  onTogglePeriodDay: (dateKey: string) => void;
  onOpenLogSheet: (dateKey: string) => void;
  onOpenCalendarEdit: () => void;
  onAskAI: () => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  periodDays,
  logs,
  settings,
  selectedDateKey,
  onSelectDate,
  onTogglePeriodDay,
  onOpenLogSheet,
  onOpenCalendarEdit,
  onAskAI,
}) => {
  const todayKey = toDateKey(new Date());
  const overview: CycleOverview = computeCycleOverview(
    periodDays,
    settings,
    selectedDateKey
  );

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(todayKey, i - 4));
  const selectedLog = logs[selectedDateKey];
  const isSelectedPeriod = overview.periodSet.has(selectedDateKey);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      {/* Left: Week Strip & Cycle Wheel */}
      <div className="space-y-6 lg:col-span-7">
        <div className="rounded-3xl border border-[#F1E6E9] bg-white p-4 shadow-[0_2px_16px_-6px_rgba(120,65,85,0.06)]">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[#3A2933] tabular-nums">
              {formatThaiDate(selectedDateKey, false)}
            </span>
            {selectedDateKey !== todayKey && (
              <button
                type="button"
                onClick={() => onSelectDate(todayKey)}
                className="min-h-[36px] rounded-xl px-3 py-1 text-xs font-semibold text-[#E05A7A] hover:bg-[#FFF1F4] whitespace-nowrap shrink-0"
              >
                วันนี้
              </button>
            )}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {weekDays.map((dayKey) => {
              const d = parseDateKey(dayKey);
              const weekdayLabel = THAI_WEEKDAYS_SHORT[d.getDay()];
              const dayNum = d.getDate();
              const isSelected = dayKey === selectedDateKey;
              const isToday = dayKey === todayKey;
              const status = getDayStatus(dayKey, overview);

              return (
                <button
                  key={dayKey}
                  type="button"
                  onClick={() => onSelectDate(dayKey)}
                  className={`flex min-h-[60px] flex-col items-center justify-center rounded-2xl border transition-colors ${
                    isSelected
                      ? 'border-[#E05A7A] bg-[#E05A7A] text-white shadow-xs'
                      : status === 'logged_period'
                        ? 'border-[#F6C8D3] bg-[#FFF1F4] text-[#A82A4B]'
                        : status === 'ovulation_day' || status === 'fertile_window'
                          ? 'border-[#BBE5DC] bg-[#EEFBF8] text-[#1A6D62]'
                          : 'border-transparent bg-[#FAF3F5] text-[#3A2933] hover:bg-[#F4EAEF]'
                  }`}
                >
                  <span
                    className={`text-[11px] font-medium ${
                      isSelected ? 'text-white/90' : 'text-[#7C6570]'
                    }`}
                  >
                    {weekdayLabel}
                  </span>
                  <span className="mt-0.5 text-sm font-bold tabular-nums">{dayNum}</span>
                  <span
                    className={`mt-1 h-1 w-3 rounded-full ${
                      isSelected
                        ? 'bg-white/90'
                        : status === 'logged_period'
                          ? 'bg-[#E05A7A]'
                          : status === 'ovulation_day'
                            ? 'bg-[#2B8A7E]'
                            : status === 'predicted_period'
                              ? 'bg-[#E05A7A]/45'
                              : isToday
                                ? 'bg-[#8A6588]'
                                : 'bg-transparent'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl border border-[#F1E6E9] bg-white px-5 py-7 shadow-[0_2px_16px_-6px_rgba(120,65,85,0.06)]">
          <CycleWheel
            overview={overview}
            selectedDateKey={selectedDateKey}
            isSelectedPeriod={isSelectedPeriod}
            onTogglePeriodToday={() => onTogglePeriodDay(selectedDateKey)}
            onOpenCalendarEdit={onOpenCalendarEdit}
          />

          {overview.phase !== 'uninitialized' && (
            <div className="mt-6 grid grid-cols-3 divide-x divide-[#F2E8EB] border-t border-[#F2E8EB] pt-5 text-center">
              <div className="px-2">
                <div className="text-xs text-[#7C6570]">โอกาสตั้งครรภ์</div>
                <div
                  className={`mt-1 text-sm font-bold ${
                    overview.pregnancyChance === 'สูง'
                      ? 'text-[#1A6D62]'
                      : overview.pregnancyChance === 'ปานกลาง'
                        ? 'text-[#B86E28]'
                        : 'text-[#3A2933]'
                  }`}
                >
                  {overview.pregnancyChance}
                </div>
              </div>
              <div className="px-2">
                <div className="text-xs text-[#7C6570]">วันไข่ตก</div>
                <div className="mt-1 text-sm font-bold text-[#3A2933] tabular-nums">
                  {overview.ovulationDate ? formatThaiDayMonth(overview.ovulationDate) : '—'}
                </div>
              </div>
              <div className="px-2">
                <div className="text-xs text-[#7C6570]">รอบถัดไป</div>
                <div className="mt-1 text-sm font-bold text-[#3A2933] tabular-nums">
                  {overview.nextPeriodDate ? formatThaiDayMonth(overview.nextPeriodDate) : '—'}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right: Symptom Log, Cycle Numbers & AI Entry */}
      <div className="space-y-5 lg:col-span-5">
        <div className="rounded-3xl border border-[#F1E6E9] bg-white p-5 shadow-[0_2px_16px_-6px_rgba(120,65,85,0.06)]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFF1F4] text-[#E05A7A]">
                <Activity className="h-5 w-5" />
              </div>
              <h2 className="text-base font-bold text-[#3A2933]">อาการวันนี้</h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenLogSheet(selectedDateKey)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-[#FFF1F4] px-4 py-2 text-xs font-semibold text-[#A82A4B] transition-colors hover:bg-[#FFE4EB] whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>{selectedLog ? 'แก้ไข' : 'บันทึกอาการ'}</span>
            </button>
          </div>

          <div className="mt-4 border-t border-[#F2E8EB] pt-3.5">
            {selectedLog || isSelectedPeriod ? (
              <div className="space-y-2 text-xs text-[#3A2933]">
                {isSelectedPeriod && (
                  <div className="flex items-center gap-2 font-semibold text-[#A82A4B]">
                    <Droplets className="h-3.5 w-3.5" />
                    <span>
                      ประจำเดือน ·{' '}
                      {selectedLog?.flow === 'heavy'
                        ? 'มาก'
                        : selectedLog?.flow === 'light'
                          ? 'น้อย'
                          : selectedLog?.flow === 'spotting'
                            ? 'น้อยมาก'
                            : 'ปานกลาง'}
                    </span>
                  </div>
                )}

                {selectedLog && selectedLog.symptoms.length > 0 && (
                  <div>
                    <span className="font-semibold text-[#7C6570]">อาการ: </span>
                    {selectedLog.symptoms.join(' · ')}
                  </div>
                )}

                {selectedLog && selectedLog.moods.length > 0 && (
                  <div>
                    <span className="font-semibold text-[#7C6570]">อารมณ์: </span>
                    {selectedLog.moods.join(' · ')}
                  </div>
                )}

                {selectedLog?.discharge && (
                  <div>
                    <span className="font-semibold text-[#7C6570]">ตกขาว: </span>
                    {selectedLog.discharge}
                  </div>
                )}

                {selectedLog?.notes && (
                  <div className="rounded-xl bg-[#FAF3F5] px-3 py-2 text-[#7C6570]">
                    {selectedLog.notes}
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onOpenLogSheet(selectedDateKey)}
                className="w-full rounded-2xl bg-[#FAF3F5] px-4 py-3 text-left text-xs text-[#7C6570] transition-colors hover:bg-[#F5E9ED]"
              >
                แตะเพื่อบันทึกอาการหรืออารมณ์วันนี้
              </button>
            )}
          </div>
        </div>

        <div className="rounded-3xl border border-[#F1E6E9] bg-white p-5 shadow-[0_2px_16px_-6px_rgba(120,65,85,0.06)]">
          <div className="flex items-center justify-between text-xs text-[#7C6570] tabular-nums">
            <span className="flex items-center gap-1.5 font-medium">
              <CalendarDays className="h-4 w-4 text-[#2B8A7E]" />
              ช่วงเจริญพันธุ์
            </span>
            <span className="font-bold text-[#3A2933]">
              {overview.fertileStart && overview.fertileEnd
                ? `${formatThaiDayMonth(overview.fertileStart)} – ${formatThaiDayMonth(overview.fertileEnd)}`
                : '—'}
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-[#F2E8EB] pt-3 text-xs text-[#7C6570] tabular-nums">
            <span>รอบเดือนเฉลี่ย</span>
            <span className="font-bold text-[#3A2933]">
              {overview.averageCycleLength} วัน · ปจด. {overview.averagePeriodLength} วัน
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onAskAI}
          className="group flex w-full items-center justify-between gap-4 rounded-3xl border border-[#F5D6DE] bg-gradient-to-r from-[#FFF5F7] to-white p-5 text-left shadow-[0_2px_16px_-6px_rgba(120,65,85,0.06)] transition-colors hover:border-[#E05A7A]/60"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#E05A7A] text-white">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#3A2933]">วิเคราะห์และถาม AI</div>
              <div className="text-xs text-[#7C6570]">Gemini AI</div>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-[#8A6588] transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </div>
  );
};

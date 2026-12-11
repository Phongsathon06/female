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
        <div className="rounded-3xl border border-[#EDE7E5] bg-white p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[#231B20] tabular-nums">
              {formatThaiDate(selectedDateKey, false)}
            </span>
            {selectedDateKey !== todayKey && (
              <button
                type="button"
                onClick={() => onSelectDate(todayKey)}
                className="min-h-[36px] rounded-xl px-3 py-1 text-xs font-semibold text-[#E84A69] hover:bg-[#FFF0F3] whitespace-nowrap shrink-0"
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
                      ? 'border-[#231B20] bg-[#231B20] text-white'
                      : status === 'logged_period'
                        ? 'border-[#F8B4C2] bg-[#FFF0F3] text-[#B91C47]'
                        : status === 'ovulation_day' || status === 'fertile_window'
                          ? 'border-[#B9EBE1] bg-[#ECFDF8] text-[#0D7366]'
                          : 'border-transparent bg-[#FAF8F7] text-[#231B20] hover:bg-[#F2ECEA]'
                  }`}
                >
                  <span
                    className={`text-[11px] font-medium ${
                      isSelected ? 'text-white/80' : 'text-[#6E5F66]'
                    }`}
                  >
                    {weekdayLabel}
                  </span>
                  <span className="mt-0.5 text-sm font-bold tabular-nums">{dayNum}</span>
                  <span
                    className={`mt-1 h-1 w-3 rounded-full ${
                      status === 'logged_period'
                        ? isSelected
                          ? 'bg-[#FF8FA3]'
                          : 'bg-[#E84A69]'
                        : status === 'ovulation_day'
                          ? 'bg-[#0D7366]'
                          : status === 'predicted_period'
                            ? 'bg-[#E84A69]/40'
                            : isToday
                              ? isSelected
                                ? 'bg-white'
                                : 'bg-[#231B20]'
                              : 'bg-transparent'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl border border-[#EDE7E5] bg-white px-5 py-7">
          <CycleWheel
            overview={overview}
            selectedDateKey={selectedDateKey}
            isSelectedPeriod={isSelectedPeriod}
            onTogglePeriodToday={() => onTogglePeriodDay(selectedDateKey)}
            onOpenCalendarEdit={onOpenCalendarEdit}
          />

          {overview.phase !== 'uninitialized' && (
            <div className="mt-7 grid grid-cols-3 divide-x divide-[#EFE8E7] border-t border-[#EFE8E7] pt-5 text-center">
              <div className="px-2">
                <div className="text-xs text-[#6E5F66]">โอกาสตั้งครรภ์</div>
                <div
                  className={`mt-1 text-sm font-bold ${
                    overview.pregnancyChance === 'สูง'
                      ? 'text-[#0D7366]'
                      : overview.pregnancyChance === 'ปานกลาง'
                        ? 'text-[#B45309]'
                        : 'text-[#231B20]'
                  }`}
                >
                  {overview.pregnancyChance}
                </div>
              </div>
              <div className="px-2">
                <div className="text-xs text-[#6E5F66]">วันไข่ตก</div>
                <div className="mt-1 text-sm font-bold text-[#231B20] tabular-nums">
                  {overview.ovulationDate ? formatThaiDayMonth(overview.ovulationDate) : '—'}
                </div>
              </div>
              <div className="px-2">
                <div className="text-xs text-[#6E5F66]">รอบถัดไป</div>
                <div className="mt-1 text-sm font-bold text-[#231B20] tabular-nums">
                  {overview.nextPeriodDate ? formatThaiDayMonth(overview.nextPeriodDate) : '—'}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right: Symptom Log, Cycle Numbers & AI Entry */}
      <div className="space-y-5 lg:col-span-5">
        <div className="rounded-3xl border border-[#EDE7E5] bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFF0F3] text-[#E84A69]">
                <Activity className="h-5 w-5" />
              </div>
              <h2 className="text-base font-bold text-[#231B20]">อาการวันนี้</h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenLogSheet(selectedDateKey)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-[#231B20] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#3B2E36] whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>{selectedLog ? 'แก้ไข' : 'บันทึก'}</span>
            </button>
          </div>

          <div className="mt-4 border-t border-[#EFE8E7] pt-3.5">
            {selectedLog || isSelectedPeriod ? (
              <div className="space-y-2 text-xs text-[#231B20]">
                {isSelectedPeriod && (
                  <div className="flex items-center gap-2 font-semibold text-[#B91C47]">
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
                    <span className="font-semibold text-[#6E5F66]">อาการ: </span>
                    {selectedLog.symptoms.join(' · ')}
                  </div>
                )}

                {selectedLog && selectedLog.moods.length > 0 && (
                  <div>
                    <span className="font-semibold text-[#6E5F66]">อารมณ์: </span>
                    {selectedLog.moods.join(' · ')}
                  </div>
                )}

                {selectedLog?.discharge && (
                  <div>
                    <span className="font-semibold text-[#6E5F66]">ตกขาว: </span>
                    {selectedLog.discharge}
                  </div>
                )}

                {selectedLog?.notes && (
                  <div className="rounded-xl bg-[#FAF8F7] px-3 py-2 text-[#6E5F66]">
                    {selectedLog.notes}
                  </div>
                )}
              </div>
            ) : (
              <span className="text-xs text-[#6E5F66]">ยังไม่มีบันทึก</span>
            )}
          </div>
        </div>

        <div className="rounded-3xl border border-[#EDE7E5] bg-white p-5">
          <div className="flex items-center justify-between text-xs text-[#6E5F66] tabular-nums">
            <span className="flex items-center gap-1.5 font-medium">
              <CalendarDays className="h-4 w-4 text-[#128C7E]" />
              ช่วงเจริญพันธุ์
            </span>
            <span className="font-bold text-[#231B20]">
              {overview.fertileStart && overview.fertileEnd
                ? `${formatThaiDayMonth(overview.fertileStart)} – ${formatThaiDayMonth(overview.fertileEnd)}`
                : '—'}
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-[#EFE8E7] pt-3 text-xs text-[#6E5F66] tabular-nums">
            <span>รอบเดือนเฉลี่ย</span>
            <span className="font-bold text-[#231B20]">
              {overview.averageCycleLength} วัน · ปจด. {overview.averagePeriodLength} วัน
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onAskAI}
          className="group flex w-full items-center justify-between gap-4 rounded-3xl border border-[#E6DCD9] bg-white p-5 text-left transition-colors hover:border-[#E84A69]/50"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#E84A69] text-white">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#231B20]">วิเคราะห์และถาม AI</div>
              <div className="text-xs text-[#6E5F66]">Gemini AI</div>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-[#6E5F66] transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </div>
  );
};

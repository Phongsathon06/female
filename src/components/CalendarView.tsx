import React, { useState } from 'react';
import {
  CalendarCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Plus,
} from 'lucide-react';
import { CycleOverview, DayLog, UserSettings } from '../types/cycle';
import {
  THAI_MONTHS,
  THAI_WEEKDAYS_SHORT,
  computeCycleOverview,
  formatThaiDate,
  getDayStatus,
  toDateKey,
} from '../utils/cycleCalculator';

interface CalendarViewProps {
  periodDays: string[];
  logs: Record<string, DayLog>;
  settings: UserSettings;
  isBulkEditMode: boolean;
  onSetBulkEditMode: (active: boolean) => void;
  onTogglePeriodDay: (dateKey: string) => void;
  onOpenLogSheet: (dateKey: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  periodDays,
  logs,
  settings,
  isBulkEditMode,
  onSetBulkEditMode,
  onTogglePeriodDay,
  onOpenLogSheet,
}) => {
  const today = new Date();
  const todayKey = toDateKey(today);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  const overview: CycleOverview = computeCycleOverview(periodDays, settings, todayKey);

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
  const startWeekday = firstDayOfMonth.getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const calendarCells: Array<string | null> = [];
  for (let i = 0; i < startWeekday; i++) {
    calendarCells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const key = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    calendarCells.push(key);
  }

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear(viewYear - 1);
      setViewMonth(11);
    } else {
      setViewMonth(viewMonth - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear(viewYear + 1);
      setViewMonth(0);
    } else {
      setViewMonth(viewMonth + 1);
    }
  };

  const jumpToToday = () => {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setSelectedDateKey(todayKey);
  };

  const handleDayTap = (dateKey: string) => {
    if (isBulkEditMode) {
      onTogglePeriodDay(dateKey);
      return;
    }
    setSelectedDateKey(dateKey);
  };

  const selectedLog = logs[selectedDateKey];
  const selectedStatus = getDayStatus(selectedDateKey, overview);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      <div className="rounded-3xl border border-[#F1E6E9] bg-white p-4 shadow-[0_2px_16px_-6px_rgba(120,65,85,0.06)] sm:p-6 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="เดือนก่อนหน้า"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#F1E6E9] text-[#3A2933] hover:bg-[#FAF3F5]"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <h2 className="min-w-[138px] text-center text-base font-bold text-[#3A2933] tabular-nums">
              {THAI_MONTHS[viewMonth]} {viewYear}
            </h2>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="เดือนถัดไป"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#F1E6E9] text-[#3A2933] hover:bg-[#FAF3F5]"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={jumpToToday}
              className="min-h-[40px] rounded-xl border border-[#F1E6E9] px-3 py-1.5 text-xs font-semibold text-[#7C6570] hover:bg-[#FAF3F5] whitespace-nowrap shrink-0"
            >
              วันนี้
            </button>
            <button
              type="button"
              onClick={() => onSetBulkEditMode(!isBulkEditMode)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isBulkEditMode
                  ? 'bg-[#5F3F58] text-white'
                  : 'bg-[#FFF1F4] text-[#A82A4B] hover:bg-[#FFE4EB]'
              }`}
            >
              {isBulkEditMode ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>เสร็จสิ้น</span>
                </>
              ) : (
                <>
                  <CalendarCheck className="h-3.5 w-3.5" />
                  <span>แก้ไขวันมี ปจด.</span>
                </>
              )}
            </button>
          </div>
        </div>

        {isBulkEditMode && (
          <div className="mt-3 rounded-2xl bg-[#FFF4F6] px-4 py-2 text-xs font-medium text-[#A82A4B]">
            แตะวันที่ในปฏิทินเพื่อเพิ่มหรือลบวันที่มีประจำเดือน
          </div>
        )}

        <div className="mt-5 grid grid-cols-7 gap-1 text-center">
          {THAI_WEEKDAYS_SHORT.map((w) => (
            <div key={w} className="py-1.5 text-xs font-semibold text-[#7C6570]">
              {w}
            </div>
          ))}
        </div>

        <div className="mt-1 grid grid-cols-7 gap-1.5">
          {calendarCells.map((cellKey, idx) => {
            if (!cellKey) {
              return <div key={`empty-${idx}`} className="min-h-[46px]" />;
            }

            const dayNumber = Number(cellKey.split('-')[2]);
            const status = getDayStatus(cellKey, overview);
            const hasLog = !!logs[cellKey] && (
              logs[cellKey].symptoms.length > 0 ||
              logs[cellKey].moods.length > 0 ||
              !!logs[cellKey].notes ||
              !!logs[cellKey].discharge
            );
            const isToday = cellKey === todayKey;
            const isSelected = !isBulkEditMode && cellKey === selectedDateKey;

            let cellStyle =
              'bg-transparent text-[#3A2933] hover:bg-[#FAF3F5] border border-transparent';

            if (status === 'logged_period') {
              cellStyle =
                'bg-[#E05A7A] text-white font-bold border border-[#E05A7A] hover:bg-[#CE4969]';
            } else if (status === 'predicted_period') {
              cellStyle =
                'bg-[#FFF5F7] text-[#A82A4B] border border-dashed border-[#E05A7A]/60 font-semibold';
            } else if (status === 'ovulation_day') {
              cellStyle =
                'bg-[#2B8A7E] text-white font-bold border border-[#2B8A7E]';
            } else if (status === 'fertile_window') {
              cellStyle =
                'bg-[#EEFBF8] text-[#1A6D62] border border-[#BBE5DC] font-semibold';
            }

            return (
              <button
                key={cellKey}
                type="button"
                onClick={() => handleDayTap(cellKey)}
                className={`relative flex min-h-[46px] flex-col items-center justify-center rounded-2xl text-sm transition-transform active:scale-95 tabular-nums ${cellStyle} ${
                  isSelected ? 'ring-2 ring-[#8A6588] ring-offset-2' : ''
                }`}
              >
                <span>{dayNumber}</span>
                <span className="mt-0.5 flex items-center gap-0.5">
                  {isToday && (
                    <span
                      className={`h-1 w-1 rounded-full ${
                        status === 'logged_period' || status === 'ovulation_day'
                          ? 'bg-white'
                          : 'bg-[#5F3F58]'
                      }`}
                    />
                  )}
                  {hasLog && (
                    <span
                      className={`h-1 w-2 rounded-full ${
                        status === 'logged_period' || status === 'ovulation_day'
                          ? 'bg-white/80'
                          : 'bg-[#8A6588]'
                      }`}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#F2E8EB] pt-4 text-xs text-[#7C6570]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-[#E05A7A]" />
            ประจำเดือน
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full border border-dashed border-[#E05A7A] bg-[#FFF5F7]" />
            คาดการณ์
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full border border-[#BBE5DC] bg-[#EEFBF8]" />
            ช่วงไข่ตก
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-[#2B8A7E]" />
            วันไข่ตก
          </span>
        </div>
      </div>

      <div className="rounded-3xl border border-[#F1E6E9] bg-white p-5 shadow-[0_2px_16px_-6px_rgba(120,65,85,0.06)] lg:col-span-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-bold text-[#3A2933] tabular-nums">
            {formatThaiDate(selectedDateKey, false)}
          </h3>
          <button
            type="button"
            onClick={() => onOpenLogSheet(selectedDateKey)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-[#E05A7A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#CE4969] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>บันทึกอาการ</span>
          </button>
        </div>

        <div className="mt-4 rounded-2xl bg-[#FAF3F5] p-4">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-[#7C6570]">สถานะ</span>
            <span
              className={`font-bold ${
                selectedStatus === 'logged_period' || selectedStatus === 'predicted_period'
                  ? 'text-[#A82A4B]'
                  : selectedStatus === 'ovulation_day' || selectedStatus === 'fertile_window'
                    ? 'text-[#1A6D62]'
                    : 'text-[#3A2933]'
              }`}
            >
              {selectedStatus === 'logged_period'
                ? 'มีประจำเดือน'
                : selectedStatus === 'predicted_period'
                  ? 'คาดการณ์ประจำเดือน'
                  : selectedStatus === 'ovulation_day'
                    ? 'วันไข่ตก'
                    : selectedStatus === 'fertile_window'
                      ? 'ช่วงเจริญพันธุ์'
                      : 'ปกติ'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onTogglePeriodDay(selectedDateKey)}
            className={`mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition-colors ${
              selectedStatus === 'logged_period'
                ? 'border-[#E05A7A] bg-[#FFF1F4] text-[#A82A4B]'
                : 'border-[#EFE2E6] bg-white text-[#3A2933] hover:bg-[#FAF3F5]'
            }`}
          >
            <Droplets className="h-3.5 w-3.5" />
            <span>
              {selectedStatus === 'logged_period' ? 'ยกเลิกวันมี ปจด.' : 'มีประจำเดือนวันนี้'}
            </span>
          </button>
        </div>

        <div className="mt-4 border-t border-[#F2E8EB] pt-4">
          {selectedLog ? (
            <div className="space-y-2 text-xs text-[#3A2933]">
              {selectedLog.symptoms.length > 0 && (
                <div>
                  <span className="font-semibold text-[#7C6570]">อาการ: </span>
                  {selectedLog.symptoms.join(' · ')}
                </div>
              )}
              {selectedLog.moods.length > 0 && (
                <div>
                  <span className="font-semibold text-[#7C6570]">อารมณ์: </span>
                  {selectedLog.moods.join(' · ')}
                </div>
              )}
              {selectedLog.discharge && (
                <div>
                  <span className="font-semibold text-[#7C6570]">ตกขาว: </span>
                  {selectedLog.discharge}
                </div>
              )}
              {selectedLog.waterGlasses && (
                <div className="tabular-nums">
                  <span className="font-semibold text-[#7C6570]">ดื่มน้ำ: </span>
                  {selectedLog.waterGlasses} แก้ว
                </div>
              )}
              {selectedLog.notes && (
                <div className="rounded-xl bg-[#FAF3F5] p-3 text-[#7C6570]">
                  {selectedLog.notes}
                </div>
              )}
            </div>
          ) : (
            <span className="text-xs text-[#7C6570]">ยังไม่มีบันทึกอาการ</span>
          )}
        </div>
      </div>
    </div>
  );
};

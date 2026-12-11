import React from 'react';
import { CalendarCheck, Droplets } from 'lucide-react';
import { CycleOverview } from '../types/cycle';

interface CycleWheelProps {
  overview: CycleOverview;
  selectedDateKey: string;
  isSelectedPeriod: boolean;
  onTogglePeriodToday: () => void;
  onOpenCalendarEdit: () => void;
}

export const CycleWheel: React.FC<CycleWheelProps> = ({
  overview,
  isSelectedPeriod,
  onTogglePeriodToday,
  onOpenCalendarEdit,
}) => {
  const size = 268;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 108;
  const strokeWidth = 15;
  const circumference = 2 * Math.PI * radius;

  const totalDays = Math.max(21, overview.averageCycleLength || 28);
  const periodDaysCount = Math.min(totalDays - 10, overview.averagePeriodLength || 5);
  const ovulationDayIdx = Math.max(periodDaysCount + 2, totalDays - 14);
  const fertileStartIdx = Math.max(periodDaysCount + 1, ovulationDayIdx - 5);
  const fertileEndIdx = Math.min(totalDays - 1, ovulationDayIdx + 1);

  const dayToAngle = (dayOneBased: number) => {
    const clamped = Math.max(1, Math.min(totalDays, dayOneBased));
    return ((clamped - 1) / totalDays) * 360 - 90;
  };

  const arcLengthForDays = (count: number) => (count / totalDays) * circumference;
  const offsetForStartDay = (startDayOneBased: number) =>
    -(((startDayOneBased - 1) / totalDays) * circumference);

  const currentDay = overview.currentCycleDay;
  const markerAngleDeg = currentDay ? dayToAngle(Math.min(currentDay, totalDays)) : -90;
  const markerRad = (markerAngleDeg * Math.PI) / 180;
  const markerX = cx + radius * Math.cos(markerRad);
  const markerY = cy + radius * Math.sin(markerRad);

  const ovuAngleDeg = dayToAngle(ovulationDayIdx);
  const ovuRad = (ovuAngleDeg * Math.PI) / 180;
  const ovuX = cx + radius * Math.cos(ovuRad);
  const ovuY = cy + radius * Math.sin(ovuRad);

  const phaseAccent =
    overview.phase === 'menstrual'
      ? '#E84A69'
      : overview.phase === 'ovulation'
        ? '#128C7E'
        : overview.phase === 'late'
          ? '#B45309'
          : '#8B5E83';

  const centerBg =
    overview.phase === 'menstrual'
      ? 'from-[#FFF1F4] to-white'
      : overview.phase === 'ovulation'
        ? 'from-[#ECFDF8] to-white'
        : overview.phase === 'late'
          ? 'from-[#FFFBEB] to-white'
          : 'from-[#FAF4F7] to-white';

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex items-center justify-center">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="overflow-visible select-none"
          aria-label="วงล้อสถานะรอบเดือน"
        >
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="#EFE8E7"
            strokeWidth={strokeWidth}
          />

          {overview.phase !== 'uninitialized' && (
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke="#E84A69"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={`${arcLengthForDays(periodDaysCount)} ${circumference}`}
              strokeDashoffset={offsetForStartDay(1)}
              transform={`rotate(-90 ${cx} ${cy})`}
            />
          )}

          {overview.phase !== 'uninitialized' && (
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke="#128C7E"
              strokeOpacity={0.35}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={`${arcLengthForDays(fertileEndIdx - fertileStartIdx + 1)} ${circumference}`}
              strokeDashoffset={offsetForStartDay(fertileStartIdx)}
              transform={`rotate(-90 ${cx} ${cy})`}
            />
          )}

          {overview.phase !== 'uninitialized' && (
            <circle
              cx={ovuX}
              cy={ovuY}
              r={5.5}
              fill="#0D7366"
              stroke="#FFFFFF"
              strokeWidth={2}
            />
          )}

          {currentDay !== null && (
            <circle
              cx={markerX}
              cy={markerY}
              r={10.5}
              fill={phaseAccent}
              stroke="#FFFFFF"
              strokeWidth={3.5}
            />
          )}
        </svg>

        <div
          className={`absolute inset-[34px] flex flex-col items-center justify-center rounded-full border border-[#EFE8E7] bg-gradient-to-b ${centerBg} px-4 text-center`}
        >
          <span
            className="text-xs font-semibold tracking-tight"
            style={{ color: phaseAccent }}
          >
            {overview.phase === 'uninitialized'
              ? 'เริ่มบันทึก'
              : overview.phaseSubtitle}
          </span>

          <div className="mt-1.5 text-2xl font-extrabold leading-tight tracking-tight text-[#231B20] tabular-nums">
            {overview.phase === 'uninitialized'
              ? 'รอบเดือน'
              : overview.phaseTitle}
          </div>

          {currentDay !== null && overview.phase !== 'menstrual' && (
            <span className="mt-1.5 text-xs text-[#6E5F66] tabular-nums">
              วันที่ {currentDay} ของรอบ
            </span>
          )}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={onTogglePeriodToday}
          className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
            isSelectedPeriod
              ? 'border border-[#E84A69] bg-[#FFF0F3] text-[#B91C47] hover:bg-[#FFE4EA]'
              : 'bg-[#E84A69] text-white shadow-sm hover:bg-[#D43558]'
          }`}
        >
          <Droplets className="h-4 w-4 shrink-0" />
          <span>{isSelectedPeriod ? 'ยกเลิกวันมี ปจด.' : 'บันทึกประจำเดือน'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenCalendarEdit}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border border-[#E6DCD9] bg-white px-4 py-2.5 text-sm font-medium text-[#231B20] transition-colors hover:bg-[#F5F0EE] whitespace-nowrap shrink-0"
        >
          <CalendarCheck className="h-4 w-4 text-[#6E5F66] shrink-0" />
          <span>เลือกหลายวัน</span>
        </button>
      </div>
    </div>
  );
};

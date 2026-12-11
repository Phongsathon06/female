import {
  CycleOverview,
  CyclePhaseId,
  DayLog,
  DayPredictionStatus,
  PeriodCluster,
  UserSettings,
} from '../types/cycle';

export const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

export const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

export const THAI_WEEKDAYS_SHORT = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDays(key: string, days: number): string {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

export function diffDays(laterKey: string, earlierKey: string): number {
  const a = parseDateKey(laterKey);
  const b = parseDateKey(earlierKey);
  const ms = a.getTime() - b.getTime();
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

export function formatThaiDate(key: string, shortMonth = true): string {
  const d = parseDateKey(key);
  const monthName = shortMonth
    ? THAI_MONTHS_SHORT[d.getMonth()]
    : THAI_MONTHS[d.getMonth()];
  return `${d.getDate()} ${monthName} ${d.getFullYear()}`;
}

export function formatThaiDayMonth(key: string): string {
  const d = parseDateKey(key);
  return `${d.getDate()} ${THAI_MONTHS_SHORT[d.getMonth()]}`;
}

export function clusterPeriodDays(periodDays: string[]): PeriodCluster[] {
  if (periodDays.length === 0) return [];
  const sorted = Array.from(new Set(periodDays)).sort();
  const groups: string[][] = [];

  for (const day of sorted) {
    if (groups.length === 0) {
      groups.push([day]);
      continue;
    }
    const lastGroup = groups[groups.length - 1];
    const lastDay = lastGroup[lastGroup.length - 1];
    if (diffDays(day, lastDay) <= 2) {
      lastGroup.push(day);
    } else {
      groups.push([day]);
    }
  }

  return groups.map((group, idx) => {
    const startDate = group[0];
    const endDate = group[group.length - 1];
    const periodLength = diffDays(endDate, startDate) + 1;
    let cycleLength: number | null = null;
    if (idx < groups.length - 1) {
      const nextStart = groups[idx + 1][0];
      const len = diffDays(nextStart, startDate);
      if (len >= 15 && len <= 65) {
        cycleLength = len;
      }
    }
    return {
      id: startDate,
      startDate,
      endDate,
      periodLength,
      cycleLength,
    };
  });
}

function weightedAverage(values: number[], fallback: number): number {
  if (values.length === 0) return fallback;
  const recent = values.slice(-6);
  let weightedSum = 0;
  let weightTotal = 0;
  recent.forEach((val, idx) => {
    const weight = idx + 1;
    weightedSum += val * weight;
    weightTotal += weight;
  });
  return Math.round(weightedSum / weightTotal);
}

export function computeCycleOverview(
  periodDays: string[],
  settings: UserSettings,
  referenceDateKey = toDateKey(new Date())
): CycleOverview {
  const periodSet = new Set(periodDays);
  const clusters = clusterPeriodDays(periodDays);

  const validCycleLengths = clusters
    .map((c) => c.cycleLength)
    .filter((len): len is number => len !== null && len >= 18 && len <= 50);

  const validPeriodLengths = clusters
    .map((c) => c.periodLength)
    .filter((len) => len >= 1 && len <= 12);

  const averageCycleLength = weightedAverage(
    validCycleLengths,
    settings.defaultCycleLength || 28
  );
  const averagePeriodLength = Math.min(
    10,
    Math.max(2, weightedAverage(validPeriodLengths, settings.defaultPeriodLength || 5))
  );
  const lutealLength = settings.lutealLength || 14;

  const predictedPeriodDates = new Set<string>();
  const fertileDates = new Set<string>();
  const ovulationDates = new Set<string>();

  if (clusters.length === 0) {
    return {
      cycles: [],
      averageCycleLength,
      averagePeriodLength,
      currentCycleDay: null,
      daysUntilNextPeriod: null,
      daysLate: 0,
      nextPeriodDate: null,
      ovulationDate: null,
      fertileStart: null,
      fertileEnd: null,
      phase: 'uninitialized',
      phaseTitle: 'ยังไม่มีข้อมูล',
      phaseSubtitle: 'บันทึกวันมีประจำเดือนล่าสุด',
      pregnancyChance: 'ต่ำ',
      predictedPeriodDates,
      fertileDates,
      ovulationDates,
      periodSet,
    };
  }

  const pastOrCurrentClusters = clusters.filter((c) => c.startDate <= referenceDateKey);
  const anchorCluster =
    pastOrCurrentClusters.length > 0
      ? pastOrCurrentClusters[pastOrCurrentClusters.length - 1]
      : clusters[0];

  const currentCycleDay =
    anchorCluster.startDate <= referenceDateKey
      ? diffDays(referenceDateKey, anchorCluster.startDate) + 1
      : null;

  const latestCluster = clusters[clusters.length - 1];
  const nextPeriodStart = addDays(latestCluster.startDate, averageCycleLength);

  const calcCycleFertile = (cycleEndPeriodStart: string) => {
    const ovuDate = addDays(cycleEndPeriodStart, -lutealLength);
    ovulationDates.add(ovuDate);
    for (let offset = -5; offset <= 1; offset++) {
      const fDate = addDays(ovuDate, offset);
      if (!periodSet.has(fDate)) {
        fertileDates.add(fDate);
      }
    }
    return ovuDate;
  };

  for (let i = 0; i < clusters.length - 1; i++) {
    calcCycleFertile(clusters[i + 1].startDate);
  }

  let primaryNextPeriodStart = nextPeriodStart;
  let primaryOvuDate = calcCycleFertile(nextPeriodStart);

  for (let cycleIdx = 0; cycleIdx < 5; cycleIdx++) {
    const pStart = addDays(latestCluster.startDate, averageCycleLength * (cycleIdx + 1));
    for (let d = 0; d < averagePeriodLength; d++) {
      const pDay = addDays(pStart, d);
      if (!periodSet.has(pDay)) {
        predictedPeriodDates.add(pDay);
      }
    }
    const ovu = calcCycleFertile(pStart);
    if (cycleIdx === 0) {
      primaryNextPeriodStart = pStart;
      primaryOvuDate = ovu;
    }
  }

  const fertileStart = addDays(primaryOvuDate, -5);
  const fertileEnd = addDays(primaryOvuDate, 1);

  const rawDiff = diffDays(primaryNextPeriodStart, referenceDateKey);
  const daysLate = rawDiff < 0 ? Math.abs(rawDiff) : 0;
  const daysUntilNextPeriod = rawDiff >= 0 ? rawDiff : null;

  let phase: CyclePhaseId = 'follicular';
  let phaseTitle = 'หลังประจำเดือน';
  let phaseSubtitle = 'ช่วงฟอลลิคูลาร์';
  let pregnancyChance: 'สูง' | 'ปานกลาง' | 'ต่ำ' = 'ต่ำ';

  if (periodSet.has(referenceDateKey)) {
    phase = 'menstrual';
    const dayInPeriod = diffDays(referenceDateKey, anchorCluster.startDate) + 1;
    phaseTitle = `วันที่ ${dayInPeriod}`;
    phaseSubtitle = 'ช่วงมีประจำเดือน';
    pregnancyChance = 'ต่ำ';
  } else if (ovulationDates.has(referenceDateKey)) {
    phase = 'ovulation';
    phaseTitle = 'วันไข่ตก';
    phaseSubtitle = 'โอกาสตั้งครรภ์สูง';
    pregnancyChance = 'สูง';
  } else if (fertileDates.has(referenceDateKey)) {
    phase = 'ovulation';
    phaseTitle = 'ช่วงไข่ตก';
    phaseSubtitle = 'โอกาสตั้งครรภ์สูง';
    pregnancyChance = 'สูง';
  } else if (daysLate > 0) {
    phase = 'late';
    phaseTitle = `เลย ${daysLate} วัน`;
    phaseSubtitle = 'เลยกำหนดคาดการณ์';
    pregnancyChance = 'ต่ำ';
  } else if (
    referenceDateKey === addDays(fertileStart, -1) ||
    referenceDateKey === addDays(fertileEnd, 1)
  ) {
    pregnancyChance = 'ปานกลาง';
    if (referenceDateKey > fertileEnd) {
      phase = 'luteal';
      phaseTitle = daysUntilNextPeriod !== null ? `อีก ${daysUntilNextPeriod} วัน` : 'ก่อนมีประจำเดือน';
      phaseSubtitle = 'ประจำเดือนรอบถัดไป';
    } else {
      phase = 'follicular';
      phaseTitle = `วันที่ ${currentCycleDay ?? 1}`;
      phaseSubtitle = 'ใกล้ช่วงไข่ตก';
    }
  } else if (referenceDateKey > fertileEnd) {
    phase = 'luteal';
    phaseTitle =
      daysUntilNextPeriod !== null ? `อีก ${daysUntilNextPeriod} วัน` : 'ก่อนมีประจำเดือน';
    phaseSubtitle = 'ประจำเดือนรอบถัดไป';
    pregnancyChance = 'ต่ำ';
  } else {
    phase = 'follicular';
    phaseTitle = `วันที่ ${currentCycleDay ?? 1}`;
    phaseSubtitle = 'ช่วงหลังประจำเดือน';
    pregnancyChance = 'ต่ำ';
  }

  return {
    cycles: [...clusters].reverse(),
    averageCycleLength,
    averagePeriodLength,
    currentCycleDay,
    daysUntilNextPeriod,
    daysLate,
    nextPeriodDate: primaryNextPeriodStart,
    ovulationDate: primaryOvuDate,
    fertileStart,
    fertileEnd,
    phase,
    phaseTitle,
    phaseSubtitle,
    pregnancyChance,
    predictedPeriodDates,
    fertileDates,
    ovulationDates,
    periodSet,
  };
}

export function getDayStatus(dateKey: string, overview: CycleOverview): DayPredictionStatus {
  if (overview.periodSet.has(dateKey)) return 'logged_period';
  if (overview.predictedPeriodDates.has(dateKey)) return 'predicted_period';
  if (overview.ovulationDates.has(dateKey)) return 'ovulation_day';
  if (overview.fertileDates.has(dateKey)) return 'fertile_window';
  return 'normal';
}

export function buildAISummaryPayload(
  overview: CycleOverview,
  logs: Record<string, DayLog>,
  referenceDateKey = toDateKey(new Date())
) {
  const recentLogs = Object.values(logs)
    .filter((l) => l.date <= referenceDateKey)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 14)
    .map((l) => ({
      date: l.date,
      flow: l.flow,
      symptoms: l.symptoms,
      moods: l.moods,
      discharge: l.discharge,
      notes: l.notes,
    }));

  return {
    currentCycleDay: overview.currentCycleDay,
    currentPhase: `${overview.phaseSubtitle} (${overview.phaseTitle})`,
    averageCycleLength: overview.averageCycleLength,
    averagePeriodLength: overview.averagePeriodLength,
    nextPeriodDate: overview.nextPeriodDate,
    ovulationDate: overview.ovulationDate,
    recentCycles: overview.cycles.slice(0, 6).map((c) => ({
      startDate: c.startDate,
      cycleLength: c.cycleLength,
      periodLength: c.periodLength,
    })),
    recentLogs,
  };
}

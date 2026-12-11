export type FlowLevel = 'none' | 'spotting' | 'light' | 'medium' | 'heavy';

export interface DayLog {
  date: string; // YYYY-MM-DD
  flow: FlowLevel;
  symptoms: string[];
  moods: string[];
  discharge?: string;
  intimacy?: 'none' | 'protected' | 'unprotected';
  waterGlasses?: number;
  notes?: string;
  updatedAt: string;
}

export interface UserSettings {
  profileName: string;
  defaultCycleLength: number;
  defaultPeriodLength: number;
  lutealLength: number;
  pinCode: string | null;
  onboardingDone: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface AIAnalysisResult {
  headline: string;
  regularityStatus: string;
  phaseInsight: string;
  symptomPatterns: string[];
  selfCareTips: string[];
  doctorNote: string;
  generatedAt: string;
}

export interface CycleAppState {
  periodDays: string[];
  logs: Record<string, DayLog>;
  settings: UserSettings;
  aiChatHistory: ChatMessage[];
  lastAnalysis: AIAnalysisResult | null;
}

export interface PeriodCluster {
  id: string;
  startDate: string;
  endDate: string;
  periodLength: number;
  cycleLength: number | null;
}

export type CyclePhaseId =
  | 'menstrual'
  | 'follicular'
  | 'ovulation'
  | 'luteal'
  | 'late'
  | 'uninitialized';

export type DayPredictionStatus =
  | 'logged_period'
  | 'predicted_period'
  | 'ovulation_day'
  | 'fertile_window'
  | 'normal';

export interface CycleOverview {
  cycles: PeriodCluster[];
  averageCycleLength: number;
  averagePeriodLength: number;
  currentCycleDay: number | null;
  daysUntilNextPeriod: number | null;
  daysLate: number;
  nextPeriodDate: string | null;
  ovulationDate: string | null;
  fertileStart: string | null;
  fertileEnd: string | null;
  phase: CyclePhaseId;
  phaseTitle: string;
  phaseSubtitle: string;
  pregnancyChance: 'สูง' | 'ปานกลาง' | 'ต่ำ';
  predictedPeriodDates: Set<string>;
  fertileDates: Set<string>;
  ovulationDates: Set<string>;
  periodSet: Set<string>;
}

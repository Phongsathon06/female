import { CycleAppState, UserSettings } from '../types/cycle';

const STORAGE_KEY = 'flowcal_local_state_v1';
const LEGACY_STORAGE_KEY = 'lunaflow_local_state_v1';

export const DEFAULT_SETTINGS: UserSettings = {
  profileName: '',
  defaultCycleLength: 28,
  defaultPeriodLength: 5,
  lutealLength: 14,
  pinCode: null,
  onboardingDone: false,
};

export const INITIAL_STATE: CycleAppState = {
  periodDays: [],
  logs: {},
  settings: DEFAULT_SETTINGS,
  aiChatHistory: [],
  lastAnalysis: null,
};

export function loadLocalState(): CycleAppState {
  if (typeof window === 'undefined') return INITIAL_STATE;
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<CycleAppState>;
    return {
      periodDays: Array.isArray(parsed.periodDays) ? parsed.periodDays : [],
      logs: parsed.logs && typeof parsed.logs === 'object' ? parsed.logs : {},
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
      },
      aiChatHistory: Array.isArray(parsed.aiChatHistory) ? parsed.aiChatHistory : [],
      lastAnalysis: parsed.lastAnalysis || null,
    };
  } catch {
    return INITIAL_STATE;
  }
}

export function saveLocalState(state: CycleAppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Unable to save FlowCal data to localStorage:', err);
  }
}

export function exportStateAsJson(state: CycleAppState): string {
  return JSON.stringify(
    {
      app: 'FlowCal',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: state,
    },
    null,
    2
  );
}

export function parseImportedJson(raw: string): CycleAppState | null {
  try {
    const parsed = JSON.parse(raw);
    const payload = parsed?.data ? parsed.data : parsed;
    if (!payload || !Array.isArray(payload.periodDays)) {
      return null;
    }
    return {
      periodDays: payload.periodDays.filter((d: unknown) => typeof d === 'string'),
      logs: payload.logs && typeof payload.logs === 'object' ? payload.logs : {},
      settings: {
        ...DEFAULT_SETTINGS,
        ...(payload.settings || {}),
        onboardingDone: true,
      },
      aiChatHistory: Array.isArray(payload.aiChatHistory) ? payload.aiChatHistory : [],
      lastAnalysis: payload.lastAnalysis || null,
    };
  } catch {
    return null;
  }
}

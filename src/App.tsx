import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Bot,
  CalendarDays,
  Heart,
  Plus,
} from 'lucide-react';
import { AICompanionView } from './components/AICompanionView';
import { CalendarView } from './components/CalendarView';
import { DayLogSheet } from './components/DayLogSheet';
import { InsightsSettingsView } from './components/InsightsSettingsView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OnboardingModal } from './components/OnboardingModal';
import { PinLockScreen } from './components/PinLockScreen';
import { PWAInstallButton } from './components/PWAInstallButton';
import { TodayView } from './components/TodayView';
import {
  AIAnalysisResult,
  ChatMessage,
  CycleAppState,
  DayLog,
  UserSettings,
} from './types/cycle';
import {
  addDays,
  computeCycleOverview,
  toDateKey,
} from './utils/cycleCalculator';
import {
  INITIAL_STATE,
  loadLocalState,
  saveLocalState,
} from './utils/storage';

type TabId = 'today' | 'calendar' | 'ai' | 'insights';

export default function App() {
  const [state, setState] = useState<CycleAppState>(() => loadLocalState());
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() =>
    toDateKey(new Date())
  );
  const [logSheetDateKey, setLogSheetDateKey] = useState<string | null>(null);
  const [isBulkEditMode, setIsBulkEditMode] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState<boolean>(
    () => !loadLocalState().settings.pinCode
  );

  useEffect(() => {
    saveLocalState(state);
  }, [state]);

  const overview = computeCycleOverview(
    state.periodDays,
    state.settings,
    toDateKey(new Date())
  );

  if (state.settings.pinCode && !isUnlocked) {
    return (
      <PinLockScreen
        expectedPin={state.settings.pinCode}
        onUnlock={() => setIsUnlocked(true)}
      />
    );
  }

  const handleTogglePeriodDay = (dateKey: string) => {
    if (
      state.periodDays.length === 0 &&
      !state.settings.onboardingDone &&
      activeTab === 'today'
    ) {
      setShowOnboarding(true);
      return;
    }

    setState((prev) => {
      const exists = prev.periodDays.includes(dateKey);
      const nextPeriodDays = exists
        ? prev.periodDays.filter((d) => d !== dateKey)
        : [...prev.periodDays, dateKey].sort();

      return {
        ...prev,
        periodDays: nextPeriodDays,
        settings: {
          ...prev.settings,
          onboardingDone: true,
        },
      };
    });
  };

  const handleSaveDayLog = ({
    dateKey,
    isPeriodDay,
    log,
  }: {
    dateKey: string;
    isPeriodDay: boolean;
    log: DayLog;
  }) => {
    setState((prev) => {
      const hasPeriod = prev.periodDays.includes(dateKey);
      let nextPeriodDays = prev.periodDays;
      if (isPeriodDay && !hasPeriod) {
        nextPeriodDays = [...prev.periodDays, dateKey].sort();
      } else if (!isPeriodDay && hasPeriod) {
        nextPeriodDays = prev.periodDays.filter((d) => d !== dateKey);
      }

      const hasLogContent =
        log.flow !== 'none' ||
        log.symptoms.length > 0 ||
        log.moods.length > 0 ||
        !!log.discharge ||
        !!log.intimacy ||
        !!log.waterGlasses ||
        !!log.notes;

      const nextLogs = { ...prev.logs };
      if (hasLogContent) {
        nextLogs[dateKey] = log;
      } else {
        delete nextLogs[dateKey];
      }

      return {
        ...prev,
        periodDays: nextPeriodDays,
        logs: nextLogs,
        settings: {
          ...prev.settings,
          onboardingDone: true,
        },
      };
    });
  };

  const handleDeleteDayLog = (dateKey: string) => {
    setState((prev) => {
      const nextLogs = { ...prev.logs };
      delete nextLogs[dateKey];
      return {
        ...prev,
        periodDays: prev.periodDays.filter((d) => d !== dateKey),
        logs: nextLogs,
      };
    });
  };

  const handleOnboardingComplete = ({
    lastPeriodStart,
    cycleLength,
    periodLength,
  }: {
    lastPeriodStart: string;
    cycleLength: number;
    periodLength: number;
  }) => {
    const newDays: string[] = [];
    for (let i = 0; i < periodLength; i++) {
      const d = addDays(lastPeriodStart, i);
      if (d <= toDateKey(new Date())) {
        newDays.push(d);
      }
    }
    setState((prev) => ({
      ...prev,
      periodDays: Array.from(new Set([...prev.periodDays, ...newDays])).sort(),
      settings: {
        ...prev.settings,
        defaultCycleLength: cycleLength,
        defaultPeriodLength: periodLength,
        onboardingDone: true,
      },
    }));
    setShowOnboarding(false);
  };

  const navItems: Array<{
    id: TabId;
    label: string;
    mobileLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'today', label: 'วันนี้', mobileLabel: 'วันนี้', icon: Heart },
    { id: 'calendar', label: 'ปฏิทิน', mobileLabel: 'ปฏิทิน', icon: CalendarDays },
    { id: 'ai', label: 'ผู้ช่วย AI', mobileLabel: 'AI', icon: Bot },
    { id: 'insights', label: 'สถิติ & ตั้งค่า', mobileLabel: 'ตั้งค่า', icon: BarChart3 },
  ];

  return (
    <div className="min-h-dvh bg-[#FDF9FA] text-[#3A2933]">
      <OfflineIndicator />

      {/* Desktop Top Navigation Bar */}
      <header className="sticky top-0 z-30 hidden border-b border-[#F2E8EB] bg-[#FFFCFD]/90 backdrop-blur-md md:block">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className="text-xl font-extrabold tracking-tight text-[#A82A4B] whitespace-nowrap shrink-0"
          >
            FlowCal
          </button>

          <nav className="flex items-center gap-7" aria-label="เมนูหลัก">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#E05A7A]'
                      : 'text-[#7C6570] hover:text-[#3A2933]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-[#E05A7A]" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setLogSheetDateKey(selectedDateKey)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#E05A7A] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#CE4969] whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>บันทึกอาการ</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Top App Bar */}
      <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b border-[#F2E8EB] bg-[#FFFCFD]/90 px-4 backdrop-blur-md md:hidden pt-safe">
        <button
          type="button"
          onClick={() => setActiveTab('today')}
          className="text-base font-extrabold tracking-tight text-[#A82A4B] whitespace-nowrap shrink-0"
        >
          FlowCal
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton variant="compact" />
          <button
            type="button"
            onClick={() => setLogSheetDateKey(selectedDateKey)}
            aria-label="บันทึกอาการ"
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-[#E05A7A] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#CE4969] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>บันทึก</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-5 pb-24 sm:px-6 md:pt-8 md:pb-12">
        {state.periodDays.length === 0 && !state.settings.onboardingDone && activeTab === 'today' && (
          <div className="mb-6 flex items-center justify-between gap-4 rounded-3xl border border-[#F6C8D3] bg-[#FFF4F6] px-5 py-3.5">
            <span className="text-xs font-semibold text-[#A82A4B]">
              ตั้งค่าวันมีประจำเดือนล่าสุด
            </span>
            <button
              type="button"
              onClick={() => setShowOnboarding(true)}
              className="min-h-[40px] rounded-xl bg-[#E05A7A] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#CE4969] whitespace-nowrap shrink-0"
            >
              ตั้งค่า
            </button>
          </div>
        )}

        {activeTab === 'today' && (
          <TodayView
            periodDays={state.periodDays}
            logs={state.logs}
            settings={state.settings}
            selectedDateKey={selectedDateKey}
            onSelectDate={setSelectedDateKey}
            onTogglePeriodDay={handleTogglePeriodDay}
            onOpenLogSheet={(dateKey) => setLogSheetDateKey(dateKey)}
            onOpenCalendarEdit={() => {
              setIsBulkEditMode(true);
              setActiveTab('calendar');
            }}
            onAskAI={() => setActiveTab('ai')}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarView
            periodDays={state.periodDays}
            logs={state.logs}
            settings={state.settings}
            isBulkEditMode={isBulkEditMode}
            onSetBulkEditMode={setIsBulkEditMode}
            onTogglePeriodDay={handleTogglePeriodDay}
            onOpenLogSheet={(dateKey) => setLogSheetDateKey(dateKey)}
          />
        )}

        {activeTab === 'ai' && (
          <AICompanionView
            overview={overview}
            logs={state.logs}
            chatHistory={state.aiChatHistory}
            lastAnalysis={state.lastAnalysis}
            onUpdateAnalysis={(analysis: AIAnalysisResult) =>
              setState((prev) => ({ ...prev, lastAnalysis: analysis }))
            }
            onAppendMessages={(messages: ChatMessage[]) =>
              setState((prev) => ({
                ...prev,
                aiChatHistory: [...prev.aiChatHistory, ...messages],
              }))
            }
            onClearChat={() =>
              setState((prev) => ({ ...prev, aiChatHistory: [] }))
            }
          />
        )}

        {activeTab === 'insights' && (
          <InsightsSettingsView
            state={state}
            overview={overview}
            onUpdateSettings={(partial: Partial<UserSettings>) =>
              setState((prev) => ({
                ...prev,
                settings: { ...prev.settings, ...partial },
              }))
            }
            onImportState={(nextState: CycleAppState) => setState(nextState)}
            onResetAllData={() => setState(INITIAL_STATE)}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="เมนูหลัก"
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#F2E8EB] bg-[#FFFCFD]/95 backdrop-blur-md md:hidden pb-safe"
      >
        <div className="grid h-[60px] grid-cols-4 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex min-h-[44px] flex-col items-center justify-center transition-colors ${
                  active ? 'text-[#E05A7A]' : 'text-[#7C6570]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="mt-1 text-[11px] font-semibold tracking-tight whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <DayLogSheet
        isOpen={logSheetDateKey !== null}
        dateKey={logSheetDateKey || selectedDateKey}
        isPeriodDay={
          logSheetDateKey ? state.periodDays.includes(logSheetDateKey) : false
        }
        existingLog={logSheetDateKey ? state.logs[logSheetDateKey] : undefined}
        onClose={() => setLogSheetDateKey(null)}
        onSave={handleSaveDayLog}
        onDeleteLog={handleDeleteDayLog}
      />

      <OnboardingModal
        isOpen={showOnboarding}
        onComplete={handleOnboardingComplete}
        onSkip={() => {
          setState((prev) => ({
            ...prev,
            settings: { ...prev.settings, onboardingDone: true },
          }));
          setShowOnboarding(false);
        }}
      />
    </div>
  );
}

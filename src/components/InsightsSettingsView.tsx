import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Lock,
  Play,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { CycleAppState, CycleOverview, UserSettings } from '../types/cycle';
import { formatThaiDate } from '../utils/cycleCalculator';
import { exportStateAsJson, parseImportedJson } from '../utils/storage';
import { PWAInstallButton } from './PWAInstallButton';

interface InsightsSettingsViewProps {
  state: CycleAppState;
  overview: CycleOverview;
  onUpdateSettings: (partial: Partial<UserSettings>) => void;
  onImportState: (nextState: CycleAppState) => void;
  onResetAllData: () => void;
}

export const InsightsSettingsView: React.FC<InsightsSettingsViewProps> = ({
  state,
  overview,
  onUpdateSettings,
  onImportState,
  onResetAllData,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pinDraft, setPinDraft] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showPlayStoreGuide, setShowPlayStoreGuide] = useState(false);

  const symptomCounts: Record<string, number> = {};
  Object.values(state.logs).forEach((log) => {
    log.symptoms.forEach((s) => {
      symptomCounts[s] = (symptomCounts[s] || 0) + 1;
    });
  });
  const topSymptoms = Object.entries(symptomCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const handleExport = () => {
    const json = exportStateAsJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `flowcal-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage('ส่งออกไฟล์สำรองแล้ว');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseImportedJson(text);
      if (!parsed) {
        setStatusMessage('ไฟล์ไม่ถูกต้อง');
        return;
      }
      onImportState(parsed);
      setStatusMessage('กู้คืนข้อมูลแล้ว');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSavePin = () => {
    if (pinDraft.length === 4 && /^\d{4}$/.test(pinDraft)) {
      onUpdateSettings({ pinCode: pinDraft });
      setPinDraft('');
      setStatusMessage('ตั้งรหัส PIN แล้ว');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      <div className="space-y-6 lg:col-span-6">
        <div className="rounded-3xl border border-[#EDE7E5] bg-white p-5 sm:p-6">
          <h2 className="text-base font-bold text-[#231B20]">ประวัติรอบเดือน</h2>

          <div className="mt-4 grid grid-cols-2 gap-3 border-b border-[#EFE8E7] pb-4">
            <div className="rounded-2xl bg-[#FAF8F7] p-3.5">
              <div className="text-xs text-[#6E5F66]">รอบเฉลี่ย</div>
              <div className="mt-1 text-2xl font-extrabold text-[#231B20] tabular-nums">
                {overview.averageCycleLength} <span className="text-sm font-medium">วัน</span>
              </div>
            </div>
            <div className="rounded-2xl bg-[#FFF0F3] p-3.5">
              <div className="text-xs text-[#B91C47]">มี ปจด. เฉลี่ย</div>
              <div className="mt-1 text-2xl font-extrabold text-[#B91C47] tabular-nums">
                {overview.averagePeriodLength} <span className="text-sm font-medium">วัน</span>
              </div>
            </div>
          </div>

          {overview.cycles.length > 0 ? (
            <div className="mt-4 space-y-3.5">
              {overview.cycles.slice(0, 6).map((c, idx) => {
                const barWidth = c.cycleLength
                  ? Math.min(100, Math.max(25, Math.round((c.cycleLength / 40) * 100)))
                  : Math.min(100, Math.max(15, Math.round((c.periodLength / 40) * 100)));
                return (
                  <div key={c.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span className="font-semibold text-[#231B20]">
                        {idx === 0 ? 'ล่าสุด · ' : ''}
                        {formatThaiDate(c.startDate, true)}
                      </span>
                      <span className="text-[#6E5F66]">
                        {c.cycleLength ? `${c.cycleLength} วัน · ` : ''}
                        ปจด. {c.periodLength} วัน
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F3ECEA]">
                      <div
                        className="h-full rounded-full bg-[#E84A69]"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-4 text-xs text-[#6E5F66]">ยังไม่มีข้อมูล</p>
          )}
        </div>

        <div className="rounded-3xl border border-[#EDE7E5] bg-white p-5 sm:p-6">
          <h3 className="text-base font-bold text-[#231B20]">อาการที่พบบ่อย</h3>
          {topSymptoms.length > 0 ? (
            <div className="mt-3 space-y-2">
              {topSymptoms.map(([name, count]) => (
                <div
                  key={name}
                  className="flex items-center justify-between border-b border-[#F3ECEA] pb-2 text-sm last:border-b-0 last:pb-0"
                >
                  <span className="text-[#231B20]">{name}</span>
                  <span className="text-xs font-semibold text-[#6E5F66] tabular-nums">
                    {count} วัน
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-xs text-[#6E5F66]">ยังไม่มีข้อมูล</p>
          )}
        </div>
      </div>

      <div className="space-y-6 lg:col-span-6">
        {statusMessage && (
          <div className="flex items-center gap-2 rounded-2xl border border-[#B9EBE1] bg-[#ECFDF8] px-4 py-3 text-xs font-medium text-[#0D7366]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        <div className="rounded-3xl border border-[#EDE7E5] bg-white p-5 sm:p-6">
          <h2 className="text-base font-bold text-[#231B20]">ติดตั้งลงมือถือ (iPhone / Android)</h2>

          <div className="mt-4 space-y-3">
            <PWAInstallButton variant="primary" />

            <button
              type="button"
              onClick={() => setShowPlayStoreGuide(!showPlayStoreGuide)}
              className="flex min-h-[44px] w-full items-center justify-between rounded-2xl border border-[#E6DCD9] bg-[#FAF8F7] px-4 py-3 text-xs font-semibold text-[#231B20] hover:bg-[#F2ECEA]"
            >
              <span className="flex items-center gap-2">
                <Play className="h-4 w-4 text-[#128C7E]" />
                <span>วิธีแปลงลง Play Store (.aab)</span>
              </span>
              <span>{showPlayStoreGuide ? 'ซ่อน' : 'ดู'}</span>
            </button>

            {showPlayStoreGuide && (
              <div className="space-y-1.5 rounded-2xl border border-[#EDE7E5] bg-[#FAF8F7] p-4 text-xs leading-relaxed text-[#231B20]">
                <p>1. Deploy แอพเพื่อรับลิงก์ HTTPS</p>
                <p>
                  2. ใช้ <span className="font-mono font-semibold">pwabuilder.com</span> สร้างไฟล์ <code className="font-mono">.aab</code>
                </p>
                <p>3. อัปโหลดขึ้น Google Play Console</p>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-3xl border border-[#EDE7E5] bg-white p-5 sm:p-6">
          <h3 className="text-base font-bold text-[#231B20]">ตั้งค่ารอบเดือน &amp; PIN</h3>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="cycle-len-input" className="block text-xs font-medium text-[#6E5F66]">
                รอบเดือน (วัน)
              </label>
              <input
                id="cycle-len-input"
                type="number"
                min={20}
                max={45}
                value={state.settings.defaultCycleLength}
                onChange={(e) =>
                  onUpdateSettings({
                    defaultCycleLength: Math.min(45, Math.max(20, Number(e.target.value) || 28)),
                  })
                }
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E6DCD9] bg-[#FAF8F7] px-3 text-sm font-semibold text-[#231B20] tabular-nums focus:border-[#E84A69] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="period-len-input" className="block text-xs font-medium text-[#6E5F66]">
                มี ปจด. (วัน)
              </label>
              <input
                id="period-len-input"
                type="number"
                min={2}
                max={10}
                value={state.settings.defaultPeriodLength}
                onChange={(e) =>
                  onUpdateSettings({
                    defaultPeriodLength: Math.min(10, Math.max(2, Number(e.target.value) || 5)),
                  })
                }
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E6DCD9] bg-[#FAF8F7] px-3 text-sm font-semibold text-[#231B20] tabular-nums focus:border-[#E84A69] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5 border-t border-[#EFE8E7] pt-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#231B20]">
                <Lock className="h-4 w-4 text-[#8B5E83]" />
                <span>PIN ล็อกเครื่อง</span>
              </div>
              {state.settings.pinCode && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateSettings({ pinCode: null });
                    setStatusMessage('ปิดรหัส PIN แล้ว');
                  }}
                  className="text-xs font-semibold text-[#B91C47] hover:underline"
                >
                  ปิด PIN
                </button>
              )}
            </div>

            {!state.settings.pinCode ? (
              <div className="mt-2.5 flex items-center gap-2">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={pinDraft}
                  onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="เลข 4 หลัก"
                  className="min-h-[44px] flex-1 rounded-xl border border-[#E6DCD9] bg-[#FAF8F7] px-3 text-sm tracking-widest text-[#231B20] tabular-nums focus:border-[#E84A69] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSavePin}
                  disabled={pinDraft.length !== 4}
                  className="min-h-[44px] rounded-xl bg-[#231B20] px-4 text-xs font-semibold text-white disabled:opacity-40"
                >
                  ตั้งรหัส
                </button>
              </div>
            ) : (
              <p className="mt-1.5 text-xs text-[#0D7366]">เปิดใช้งานอยู่</p>
            )}
          </div>
        </div>

        <div className="rounded-3xl border border-[#EDE7E5] bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2 text-base font-bold text-[#231B20]">
            <ShieldCheck className="h-5 w-5 text-[#128C7E]" />
            <span>สำรองข้อมูลในเครื่อง</span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border border-[#E6DCD9] bg-[#FAF8F7] px-4 text-xs font-semibold text-[#231B20] hover:bg-[#F2ECEA]"
            >
              <Download className="h-4 w-4 text-[#E84A69]" />
              <span>ส่งออก (.json)</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border border-[#E6DCD9] bg-[#FAF8F7] px-4 text-xs font-semibold text-[#231B20] hover:bg-[#F2ECEA]"
            >
              <Upload className="h-4 w-4 text-[#128C7E]" />
              <span>กู้คืนข้อมูล</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          <div className="mt-4 border-t border-[#EFE8E7] pt-4">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#B91C47] hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>ล้างข้อมูลทั้งหมด</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#FFF5F7] p-3">
                <span className="text-xs font-medium text-[#9F1239]">ยืนยันลบทั้งหมด?</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[36px] rounded-xl bg-white px-3 text-xs font-medium text-[#231B20]"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetAllData();
                      setConfirmReset(false);
                      setStatusMessage('ล้างข้อมูลแล้ว');
                    }}
                    className="min-h-[36px] rounded-xl bg-[#B91C47] px-3 text-xs font-semibold text-white"
                  >
                    ยืนยัน
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { Droplets, Minus, Plus, Trash2, X } from 'lucide-react';
import { DayLog, FlowLevel } from '../types/cycle';
import { formatThaiDate } from '../utils/cycleCalculator';

interface DayLogSheetProps {
  isOpen: boolean;
  dateKey: string;
  isPeriodDay: boolean;
  existingLog?: DayLog;
  onClose: () => void;
  onSave: (payload: {
    dateKey: string;
    isPeriodDay: boolean;
    log: DayLog;
  }) => void;
  onDeleteLog: (dateKey: string) => void;
}

const FLOW_OPTIONS: Array<{ value: FlowLevel; label: string }> = [
  { value: 'spotting', label: 'น้อยมาก' },
  { value: 'light', label: 'น้อย' },
  { value: 'medium', label: 'ปานกลาง' },
  { value: 'heavy', label: 'มาก' },
];

const SYMPTOM_OPTIONS = [
  'ปวดท้องน้อย',
  'ปวดหลัง',
  'เจ็บคัดหน้าอก',
  'ปวดหัว',
  'อ่อนเพลีย',
  'ท้องอืด',
  'สิวขึ้น',
  'อยากของหวาน',
  'คลื่นไส้',
  'นอนไม่หลับ',
];

const MOOD_OPTIONS = [
  'สดใส',
  'ปกติ',
  'อ่อนไหว',
  'หงุดหงิด',
  'กังวล',
  'เหนื่อยล้า',
];

const DISCHARGE_OPTIONS = ['แห้ง', 'เหนียวข้น', 'ครีม', 'ใสคล้ายไข่ขาว'];

const INTIMACY_OPTIONS: Array<{ value: 'none' | 'protected' | 'unprotected'; label: string }> = [
  { value: 'none', label: 'ไม่มี' },
  { value: 'protected', label: 'ป้องกัน' },
  { value: 'unprotected', label: 'ไม่ป้องกัน' },
];

export const DayLogSheet: React.FC<DayLogSheetProps> = ({
  isOpen,
  dateKey,
  isPeriodDay,
  existingLog,
  onClose,
  onSave,
  onDeleteLog,
}) => {
  const [periodChecked, setPeriodChecked] = useState(isPeriodDay);
  const [flow, setFlow] = useState<FlowLevel>('none');
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [moods, setMoods] = useState<string[]>([]);
  const [discharge, setDischarge] = useState<string>('');
  const [intimacy, setIntimacy] = useState<'none' | 'protected' | 'unprotected'>('none');
  const [waterGlasses, setWaterGlasses] = useState<number>(0);
  const [notes, setNotes] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    setPeriodChecked(isPeriodDay);
    setFlow(existingLog?.flow && existingLog.flow !== 'none' ? existingLog.flow : isPeriodDay ? 'medium' : 'none');
    setSymptoms(existingLog?.symptoms || []);
    setMoods(existingLog?.moods || []);
    setDischarge(existingLog?.discharge || '');
    setIntimacy(existingLog?.intimacy || 'none');
    setWaterGlasses(existingLog?.waterGlasses || 0);
    setNotes(existingLog?.notes || '');
  }, [isOpen, dateKey, isPeriodDay, existingLog]);

  if (!isOpen) return null;

  const toggleItem = (list: string[], setList: (next: string[]) => void, item: string) => {
    if (list.includes(item)) {
      setList(list.filter((v) => v !== item));
    } else {
      setList([...list, item]);
    }
  };

  const handleTogglePeriod = () => {
    const next = !periodChecked;
    setPeriodChecked(next);
    if (next && flow === 'none') {
      setFlow('medium');
    } else if (!next) {
      setFlow('none');
    }
  };

  const handleSave = () => {
    const finalFlow: FlowLevel = periodChecked ? (flow === 'none' ? 'medium' : flow) : 'none';
    onSave({
      dateKey,
      isPeriodDay: periodChecked,
      log: {
        date: dateKey,
        flow: finalFlow,
        symptoms,
        moods,
        discharge: discharge || undefined,
        intimacy: intimacy === 'none' ? undefined : intimacy,
        waterGlasses: waterGlasses > 0 ? waterGlasses : undefined,
        notes: notes.trim() || undefined,
        updatedAt: new Date().toISOString(),
      },
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#3A2933]/35 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="flex max-h-[90dvh] w-full max-w-lg flex-col rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="shrink-0 border-b border-[#F2E8EB] px-5 pt-3 pb-3.5">
          <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#E9DCE1] sm:hidden" />
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#3A2933] tabular-nums">
              {formatThaiDate(dateKey, false)}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิด"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#7C6570] hover:bg-[#FAF3F5]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          <section>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF1F4] text-[#E05A7A]">
                  <Droplets className="h-4 w-4" />
                </div>
                <span className="text-sm font-semibold text-[#3A2933]">ประจำเดือน</span>
              </div>
              <button
                type="button"
                onClick={handleTogglePeriod}
                className={`min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  periodChecked
                    ? 'bg-[#E05A7A] text-white'
                    : 'border border-[#EFE2E6] bg-[#FAF3F5] text-[#3A2933] hover:bg-[#F5E9ED]'
                }`}
              >
                {periodChecked ? 'มีประจำเดือน' : 'ไม่มี'}
              </button>
            </div>

            {periodChecked && (
              <div className="mt-3 grid grid-cols-4 gap-2">
                {FLOW_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFlow(opt.value)}
                    className={`min-h-[44px] rounded-xl border px-2 py-2 text-xs font-medium transition-colors ${
                      flow === opt.value
                        ? 'border-[#E05A7A] bg-[#FFF1F4] text-[#A82A4B]'
                        : 'border-[#F1E6E9] bg-white text-[#7C6570] hover:bg-[#FAF3F5]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </section>

          <section>
            <h3 className="mb-2.5 text-sm font-semibold text-[#3A2933]">อาการ</h3>
            <div className="flex flex-wrap gap-2">
              {SYMPTOM_OPTIONS.map((item) => {
                const active = symptoms.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleItem(symptoms, setSymptoms, item)}
                    className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#E05A7A] bg-[#FFF1F4] text-[#A82A4B]'
                        : 'border-[#EFE2E6] bg-[#FAF3F5] text-[#3A2933] hover:bg-[#F5E9ED]'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </section>

          <section>
            <h3 className="mb-2.5 text-sm font-semibold text-[#3A2933]">อารมณ์</h3>
            <div className="flex flex-wrap gap-2">
              {MOOD_OPTIONS.map((item) => {
                const active = moods.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleItem(moods, setMoods, item)}
                    className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#8A6588] bg-[#F8F2F7] text-[#5F3F58]'
                        : 'border-[#EFE2E6] bg-[#FAF3F5] text-[#3A2933] hover:bg-[#F5E9ED]'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </section>

          <section>
            <h3 className="mb-2.5 text-sm font-semibold text-[#3A2933]">ตกขาว</h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {DISCHARGE_OPTIONS.map((item) => {
                const active = discharge === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setDischarge(active ? '' : item)}
                    className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#2B8A7E] bg-[#EEFBF8] text-[#1A6D62]'
                        : 'border-[#EFE2E6] bg-[#FAF3F5] text-[#7C6570] hover:bg-[#F5E9ED]'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <h3 className="mb-2 text-sm font-semibold text-[#3A2933]">เพศสัมพันธ์</h3>
              <div className="grid grid-cols-3 gap-1.5">
                {INTIMACY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setIntimacy(opt.value)}
                    className={`min-h-[42px] rounded-xl border px-2 py-2 text-xs font-medium transition-colors ${
                      intimacy === opt.value
                        ? 'border-[#8A6588] bg-[#5F3F58] text-white'
                        : 'border-[#EFE2E6] bg-[#FAF3F5] text-[#7C6570]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-sm font-semibold text-[#3A2933]">ดื่มน้ำ</h3>
              <div className="flex min-h-[42px] items-center justify-between rounded-xl border border-[#EFE2E6] bg-[#FAF3F5] px-3">
                <button
                  type="button"
                  onClick={() => setWaterGlasses(Math.max(0, waterGlasses - 1))}
                  aria-label="ลด"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#EFE2E6] bg-white text-[#3A2933]"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="text-sm font-bold text-[#3A2933] tabular-nums">
                  {waterGlasses} แก้ว
                </span>
                <button
                  type="button"
                  onClick={() => setWaterGlasses(Math.min(16, waterGlasses + 1))}
                  aria-label="เพิ่ม"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#EFE2E6] bg-white text-[#3A2933]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </section>

          <section>
            <label htmlFor="day-notes" className="mb-2 block text-sm font-semibold text-[#3A2933]">
              โน้ต
            </label>
            <textarea
              id="day-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="บันทึกเพิ่มเติม..."
              className="w-full rounded-2xl border border-[#EFE2E6] bg-[#FAF3F5] px-3.5 py-2.5 text-sm text-[#3A2933] placeholder:text-[#B29BA6] focus:border-[#E05A7A] focus:bg-white focus:outline-none"
            />
          </section>
        </div>

        <div className="flex shrink-0 items-center gap-2.5 border-t border-[#F2E8EB] px-5 py-4 pb-safe">
          {(existingLog || isPeriodDay) && (
            <button
              type="button"
              onClick={() => {
                onDeleteLog(dateKey);
                onClose();
              }}
              aria-label="ลบ"
              className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-2xl border border-[#F6C8D3] bg-[#FFF1F4] text-[#A82A4B] hover:bg-[#FFE4EB]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            className="min-h-[48px] flex-1 rounded-2xl bg-[#E05A7A] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#CE4969]"
          >
            บันทึก
          </button>
        </div>
      </div>
    </div>
  );
};

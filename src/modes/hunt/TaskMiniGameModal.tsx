import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { audioEngine } from '../../lib/audioEngine';
import { HuntTaskStation } from './types';

interface TaskMiniGameModalProps {
  task: HuntTaskStation | null;
  onComplete: (taskId: string) => void;
  onClose: () => void;
}

const WIRE_COLORS = [
  { id: 'red', label: 'MERAH', hex: '#ef4444' },
  { id: 'blue', label: 'BIRU', hex: '#38bdf8' },
  { id: 'amber', label: 'EMAS', hex: '#f5b951' },
  { id: 'green', label: 'HIJAU', hex: '#34d399' },
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * 5 Fast, Tactile Mini-Games for Protocol Hunt Crew Tasks (Mobile + Desktop friendly)
 */
export function TaskMiniGameModal({
  task,
  onComplete,
  onClose,
}: TaskMiniGameModalProps) {
  const [completedAnim, setCompletedAnim] = useState(false);

  // 1. Download Data progress
  const [downloadPct, setDownloadPct] = useState(0);
  const [downloading, setDownloading] = useState(false);

  // 2. Keypad 4-digit code
  const targetCode = useMemo(
    () =>
      task ? String(1000 + Math.floor(Math.random() * 9000)) : '1234',
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [task?.id]
  );
  const [typedCode, setTypedCode] = useState('');

  // 3. Wires matching
  const rightWires = useMemo(
    () => shuffle(WIRE_COLORS),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [task?.id]
  );
  const [selectedLeftWire, setSelectedLeftWire] = useState<string | null>(null);
  const [matchedWires, setMatchedWires] = useState<string[]>([]);

  // 4. Calibrate Power (hit 3 moving bars inside green zone)
  const [calibStage, setCalibStage] = useState(0);
  const [calibPos, setCalibPos] = useState(0);

  // 5. Keycard Swipe slider
  const [swipeVal, setSwipeVal] = useState(0);

  useEffect(() => {
    setCompletedAnim(false);
    setDownloadPct(0);
    setDownloading(false);
    setTypedCode('');
    setSelectedLeftWire(null);
    setMatchedWires([]);
    setCalibStage(0);
    setCalibPos(0);
    setSwipeVal(0);
  }, [task?.id]);

  // Download timer
  useEffect(() => {
    if (!downloading || !task || task.type !== 'download') return;
    const id = window.setInterval(() => {
      setDownloadPct((p) => {
        if (p >= 100) {
          window.clearInterval(id);
          return 100;
        }
        return p + 5;
      });
    }, 110);
    return () => window.clearInterval(id);
  }, [downloading, task]);

  // Calibrate oscillator
  useEffect(() => {
    if (!task || task.type !== 'calibrate' || completedAnim) return;
    const id = window.setInterval(() => {
      setCalibPos((p) => (p + 4.2 + calibStage * 1.4) % 100);
    }, 30);
    return () => window.clearInterval(id);
  }, [calibStage, completedAnim, task]);

  const finishTask = () => {
    if (!task || completedAnim) return;
    setCompletedAnim(true);
    audioEngine.playUiConfirm();
    window.setTimeout(() => {
      onComplete(task.id);
    }, 650);
  };

  useEffect(() => {
    if (downloadPct >= 100 && task?.type === 'download') {
      finishTask();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [downloadPct]);

  if (!task) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md font-sans"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-3xl border border-white/14 bg-[#0b0f19]/95 p-5 sm:p-6 shadow-2xl space-y-4"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="block text-[9px] font-bold tracking-[0.2em] uppercase text-amber-300">
              CREW TASK
            </span>
            <h3 className="text-base font-bold text-white">{task.title}</h3>
          </div>
          <button
            type="button"
            onClick={() => {
              audioEngine.playUiClick();
              onClose();
            }}
            className="w-8 h-8 rounded-full bg-white/[0.08] text-neutral-300 hover:bg-white/[0.15] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {completedAnim ? (
          <div className="py-10 flex flex-col items-center justify-center gap-2 text-emerald-300">
            <CheckCircle2 className="w-12 h-12 animate-bounce" />
            <span className="text-sm font-bold tracking-wider uppercase">
              TASK SELESAI!
            </span>
          </div>
        ) : (
          <>
            {/* 1. DOWNLOAD DATA */}
            {task.type === 'download' && (
              <div className="space-y-4 py-2">
                <p className="text-xs text-neutral-300">
                  Tekan tombol di bawah untuk menyinkronkan file enkripsi ke server utama.
                </p>
                <div className="h-4 w-full rounded-full bg-white/10 overflow-hidden border border-white/10">
                  <div
                    style={{ width: `${downloadPct}%` }}
                    className="h-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all duration-100"
                  />
                </div>
                <div className="text-center font-mono text-sm font-bold text-sky-200">
                  {downloadPct}%
                </div>
                <button
                  type="button"
                  disabled={downloading}
                  onClick={() => {
                    audioEngine.playUiClick();
                    setDownloading(true);
                  }}
                  className="w-full py-3 rounded-2xl bg-sky-500 hover:bg-sky-400 text-neutral-950 font-bold text-xs uppercase tracking-wider disabled:opacity-50 cursor-pointer"
                >
                  {downloading ? 'MENGUNDUH...' : 'MULAI SINKRONISASI'}
                </button>
              </div>
            )}

            {/* 2. KEYPAD DECRYPTION */}
            {task.type === 'keypad' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/[0.06] border border-white/10">
                  <span className="text-[10px] text-neutral-400 uppercase font-semibold">
                    Kode Target:
                  </span>
                  <span className="font-mono text-lg font-bold tracking-[0.25em] text-amber-300">
                    {targetCode}
                  </span>
                </div>
                <div className="px-3.5 py-2.5 rounded-xl bg-black/60 border border-emerald-400/30 text-center font-mono text-xl font-bold tracking-[0.3em] text-emerald-300 min-h-[46px]">
                  {typedCode || '----'}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'].map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        audioEngine.playUiClick();
                        if (k === 'C') {
                          setTypedCode('');
                        } else if (k === 'OK') {
                          if (typedCode === targetCode) finishTask();
                          else setTypedCode('');
                        } else if (typedCode.length < 4) {
                          const next = typedCode + k;
                          setTypedCode(next);
                          if (next === targetCode) finishTask();
                        }
                      }}
                      className={`py-2.5 rounded-xl font-mono text-sm font-bold border transition-colors cursor-pointer ${
                        k === 'OK'
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                          : k === 'C'
                            ? 'bg-red-500/15 border-red-400/40 text-red-200'
                            : 'bg-white/[0.06] border-white/10 text-white hover:bg-white/[0.14]'
                      }`}
                    >
                      {k}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 3. WIRES MATCHING */}
            {task.type === 'wires' && (
              <div className="space-y-3">
                <p className="text-xs text-neutral-300">
                  Pilih kabel kiri lalu sambungkan ke warna yang sama di kanan ({matchedWires.length}/4).
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    {WIRE_COLORS.map((w) => {
                      const done = matchedWires.includes(w.id);
                      const selected = selectedLeftWire === w.id;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          disabled={done}
                          onClick={() => {
                            audioEngine.playUiClick();
                            setSelectedLeftWire(w.id);
                          }}
                          style={{ borderColor: selected ? '#fff' : w.hex }}
                          className={`w-full py-2.5 px-3 rounded-xl border-2 text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                            done ? 'opacity-35 bg-white/5' : selected ? 'bg-white/20 scale-105' : 'bg-white/[0.06]'
                          }`}
                        >
                          <span style={{ color: w.hex }}>{w.label}</span>
                          <span
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: w.hex }}
                          />
                        </button>
                      );
                    })}
                  </div>
                  <div className="space-y-2">
                    {rightWires.map((w) => {
                      const done = matchedWires.includes(w.id);
                      return (
                        <button
                          key={w.id}
                          type="button"
                          disabled={done || !selectedLeftWire}
                          onClick={() => {
                            if (selectedLeftWire === w.id) {
                              audioEngine.playUiConfirm();
                              const next = [...matchedWires, w.id];
                              setMatchedWires(next);
                              setSelectedLeftWire(null);
                              if (next.length >= WIRE_COLORS.length) finishTask();
                            } else {
                              audioEngine.playUiClick();
                              setSelectedLeftWire(null);
                            }
                          }}
                          style={{ borderColor: w.hex }}
                          className={`w-full py-2.5 px-3 rounded-xl border-2 text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                            done ? 'opacity-35 bg-emerald-500/20' : 'bg-white/[0.06] hover:bg-white/[0.14]'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: w.hex }}
                          />
                          <span style={{ color: w.hex }}>{w.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* 4. POWER CALIBRATION */}
            {task.type === 'calibrate' && (
              <div className="space-y-4 py-2">
                <p className="text-xs text-neutral-300">
                  Tekan <strong>KUNCI</strong> saat indikator berada di zona hijau ({calibStage}/3).
                </p>
                <div className="relative h-8 w-full rounded-xl bg-white/10 border border-white/15 overflow-hidden">
                  {/* Green sweet spot 38%..62% */}
                  <div className="absolute inset-y-0 left-[38%] w-[24%] bg-emerald-500/35 border-x border-emerald-400" />
                  {/* Moving needle */}
                  <div
                    style={{ left: `${calibPos}%` }}
                    className="absolute inset-y-0 w-2 -translate-x-1/2 bg-amber-300 shadow-[0_0_12px_rgba(251,191,36,1)]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (calibPos >= 36 && calibPos <= 64) {
                      audioEngine.playUiConfirm();
                      const next = calibStage + 1;
                      setCalibStage(next);
                      if (next >= 3) finishTask();
                    } else {
                      audioEngine.playUiClick();
                    }
                  }}
                  className="w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs uppercase tracking-wider cursor-pointer"
                >
                  KUNCI KALIBRASI ({calibStage}/3)
                </button>
              </div>
            )}

            {/* 5. KEYCARD SWIPE */}
            {task.type === 'keycard' && (
              <div className="space-y-4 py-2">
                <p className="text-xs text-neutral-300">
                  Geser kartu akses VIP dari kiri sampai ujung kanan untuk verifikasi.
                </p>
                <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/20 to-rose-500/20 border border-amber-400/35 text-center">
                  <span className="text-[10px] font-bold tracking-[0.22em] text-amber-200 uppercase">
                    VIP ACCESS CARD · {swipeVal}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={swipeVal}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setSwipeVal(v);
                    if (v >= 96) finishTask();
                  }}
                  className="w-full accent-amber-400 h-3 cursor-pointer"
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

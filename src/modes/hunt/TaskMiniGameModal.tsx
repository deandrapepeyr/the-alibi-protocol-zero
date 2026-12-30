import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, X } from 'lucide-react';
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
  { id: 'purple', label: 'UNGU', hex: '#c084fc' },
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function randomDigits(len: number): string {
  let s = '';
  for (let i = 0; i < len; i++) s += String(Math.floor(Math.random() * 10));
  return s;
}

/**
 * 5 Longer, Challenging, Object-Themed Crew Task Mini-Games (~8–15s each so Impostors have real stalking windows!):
 * - download (Server Rack): Slow sync + 2 mid-transfer signal drops requiring manual RECONNECT
 * - keypad (Owner Safe): 2 stages × 6-digit random security codes (1 typo resets current stage!)
 * - wires (Photocopier): 2 sequential panels × 5 colors (wrong wire short-circuits & resets panel!)
 * - calibrate (Drone): 5 progressively faster & narrower green sweet-spots (miss drops you back 1 stage!)
 * - keycard (Espresso Machine): Lock portafilter pressure in 76%..88% precision zone, then hold brew for 4s
 */
export function TaskMiniGameModal({
  task,
  onComplete,
  onClose,
}: TaskMiniGameModalProps) {
  const [completedAnim, setCompletedAnim] = useState(false);
  const [errorFlash, setErrorFlash] = useState<string | null>(null);

  // 1. Server Rack Sync (with 2 packet-drop interruptions)
  const [downloadPct, setDownloadPct] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [signalDropped, setSignalDropped] = useState(false);
  const [dropsHandled, setDropsHandled] = useState(0);

  // 2. Owner Safe 2-Stage 6-Digit Keypad
  const [keypadStage, setKeypadStage] = useState<1 | 2>(1);
  const codeStage1 = useMemo(
    () => (task ? randomDigits(6) : '123456'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [task?.id]
  );
  const codeStage2 = useMemo(
    () => (task ? randomDigits(6) : '654321'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [task?.id]
  );
  const [typedCode, setTypedCode] = useState('');

  // 3. Photocopier Wires (2 panels × 5 colors)
  const [wirePanel, setWirePanel] = useState<1 | 2>(1);
  const [rightWires, setRightWires] = useState(() => shuffle(WIRE_COLORS));
  const [selectedLeftWire, setSelectedLeftWire] = useState<string | null>(null);
  const [matchedWires, setMatchedWires] = useState<string[]>([]);

  // 4. Drone Calibration (5 stages, smooth rAF bounce needle + live ref for instant accurate hit detection)
  const [calibStage, setCalibStage] = useState(0);
  const [calibPos, setCalibPos] = useState(0);
  const calibPosRef = useRef(0);

  // 5. Espresso Machine (Precision pressure lock 76..88% + 4s extraction)
  const [espressoVal, setEspressoVal] = useState(10);
  const [espressoPhase, setEspressoPhase] = useState<'pressure' | 'brewing'>('pressure');
  const [brewPct, setBrewPct] = useState(0);

  const flashError = (msg: string) => {
    audioEngine.playSignalJamError();
    setErrorFlash(msg);
    window.setTimeout(() => setErrorFlash((cur) => (cur === msg ? null : cur)), 1400);
  };

  useEffect(() => {
    setCompletedAnim(false);
    setErrorFlash(null);
    setDownloadPct(0);
    setDownloading(false);
    setSignalDropped(false);
    setDropsHandled(0);
    setKeypadStage(1);
    setTypedCode('');
    setWirePanel(1);
    setRightWires(shuffle(WIRE_COLORS));
    setSelectedLeftWire(null);
    setMatchedWires([]);
    setCalibStage(0);
    setCalibPos(0);
    setEspressoVal(10);
    setEspressoPhase('pressure');
    setBrewPct(0);
  }, [task?.id]);

  const finishTask = () => {
    if (!task || completedAnim) return;
    setCompletedAnim(true);
    audioEngine.playUiConfirm();
    window.setTimeout(() => {
      onComplete(task.id);
    }, 700);
  };

  // Server sync loop with 2 forced packet drops at 34% and 72%
  useEffect(() => {
    if (!downloading || signalDropped || !task || task.type !== 'download' || completedAnim) {
      return;
    }
    const id = window.setInterval(() => {
      setDownloadPct((p) => {
        if (p >= 100) {
          window.clearInterval(id);
          return 100;
        }
        const next = p + 2;
        if (dropsHandled === 0 && next >= 34) {
          setSignalDropped(true);
          audioEngine.playSignalJamError();
          return 34;
        }
        if (dropsHandled === 1 && next >= 72) {
          setSignalDropped(true);
          audioEngine.playSignalJamError();
          return 72;
        }
        return next;
      });
    }, 160);
    return () => window.clearInterval(id);
  }, [completedAnim, downloading, dropsHandled, signalDropped, task]);

  useEffect(() => {
    if (downloadPct >= 100 && task?.type === 'download') {
      finishTask();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [downloadPct]);

  // Drone calibration needle driven by smooth 60fps requestAnimationFrame (ping-pong 0..100..0)
  useEffect(() => {
    if (!task || task.type !== 'calibrate' || completedAnim) return;
    let rafId = 0;
    let phase = 0;
    let lastTime = performance.now();
    // Comfortable, fair speed: ~1.5s per sweep on stage 0, up to ~0.9s on stage 4
    const speedRadPerSec = 1.9 + calibStage * 0.36;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      phase += dt * speedRadPerSec;
      const pos = 50 + Math.sin(phase) * 46; // smoothly oscillates 4%..96%
      calibPosRef.current = pos;
      setCalibPos(pos);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [calibStage, completedAnim, task]);

  // Espresso extraction timer (~4.5s)
  useEffect(() => {
    if (!task || task.type !== 'keycard' || espressoPhase !== 'brewing' || completedAnim) return;
    const id = window.setInterval(() => {
      setBrewPct((p) => {
        if (p >= 100) {
          window.clearInterval(id);
          return 100;
        }
        return p + 3;
      });
    }, 130);
    return () => window.clearInterval(id);
  }, [completedAnim, espressoPhase, task]);

  useEffect(() => {
    if (brewPct >= 100 && task?.type === 'keycard') {
      finishTask();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brewPct]);

  if (!task) return null;

  const activeTargetCode = keypadStage === 1 ? codeStage1 : codeStage2;
  const calibZoneWidth = Math.max(16, 26 - calibStage * 2.2);
  const calibMin = 50 - calibZoneWidth / 2;
  const calibMax = 50 + calibZoneWidth / 2;
  const isNeedleInGreen = calibPos >= calibMin - 2.5 && calibPos <= calibMax + 2.5;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md font-sans"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-3xl border border-white/20 bg-[#0d1220] p-5 sm:p-6 shadow-[0_24px_80px_rgba(0,0,0,0.9)] space-y-4"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="block text-[9px] font-bold tracking-[0.2em] uppercase text-amber-300">
              CREW TASK · FOKUS PENUH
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

        {errorFlash && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-red-500/20 border border-red-400/50 text-xs font-semibold text-red-200">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorFlash}</span>
          </div>
        )}

        {completedAnim ? (
          <div className="py-10 flex flex-col items-center justify-center gap-2 text-emerald-300">
            <CheckCircle2 className="w-12 h-12 animate-bounce" />
            <span className="text-sm font-bold tracking-wider uppercase">
              TASK SELESAI!
            </span>
          </div>
        ) : (
          <>
            {/* 1. SERVER RACK SYNC (Slow + 2 Signal Drops) */}
            {task.type === 'download' && (
              <div className="space-y-4 py-1">
                <p className="text-xs text-neutral-300">
                  Sinkronkan log rak server. Jika koneksi terputus di tengah jalan, segera klik <strong>RECONNECT</strong>!
                </p>
                <div className="h-4 w-full rounded-full bg-white/10 overflow-hidden border border-white/10">
                  <div
                    style={{ width: `${downloadPct}%` }}
                    className={`h-full transition-all duration-150 ${
                      signalDropped
                        ? 'bg-red-500 animate-pulse'
                        : 'bg-gradient-to-r from-sky-500 to-emerald-400'
                    }`}
                  />
                </div>
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className={signalDropped ? 'text-red-300 font-bold' : 'text-neutral-400'}>
                    {signalDropped
                      ? '⚠ SINYAL TERPUTUS!'
                      : downloading
                        ? 'Mentransfer paket enkripsi...'
                        : 'Siap sinkronisasi'}
                  </span>
                  <span className="font-bold text-sky-200">{downloadPct}%</span>
                </div>
                {signalDropped ? (
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playUiConfirm();
                      setDropsHandled((n) => n + 1);
                      setSignalDropped(false);
                    }}
                    className="w-full py-3 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 animate-pulse cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>RECONNECT SERVER</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={downloading}
                    onClick={() => {
                      audioEngine.playUiClick();
                      setDownloading(true);
                    }}
                    className="w-full py-3 rounded-2xl bg-sky-500 hover:bg-sky-400 text-neutral-950 font-bold text-xs uppercase tracking-wider disabled:opacity-50 cursor-pointer"
                  >
                    {downloading ? 'SINKRONISASI BERJALAN...' : 'MULAI SINKRONISASI'}
                  </button>
                )}
              </div>
            )}

            {/* 2. OWNER SAFE: 2-STAGE × 6-DIGIT KEYPAD */}
            {task.type === 'keypad' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  <span>Verifikasi Brankas Tahap {keypadStage} / 2</span>
                  <span className="text-neutral-400">Salah = Reset!</span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/[0.06] border border-white/10">
                  <span className="text-[10px] text-neutral-400 uppercase font-semibold">
                    Kode:
                  </span>
                  <span className="font-mono text-base font-bold tracking-[0.22em] text-amber-300">
                    {activeTargetCode}
                  </span>
                </div>
                <div className="px-3.5 py-2.5 rounded-xl bg-black/60 border border-emerald-400/30 text-center font-mono text-lg font-bold tracking-[0.25em] text-emerald-300 min-h-[44px]">
                  {typedCode.padEnd(6, '-')}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'].map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        audioEngine.playUiClick();
                        if (k === 'C') {
                          setTypedCode('');
                        } else if (k === 'OK') {
                          if (typedCode === activeTargetCode) {
                            if (keypadStage === 1) {
                              audioEngine.playUiConfirm();
                              setKeypadStage(2);
                              setTypedCode('');
                            } else {
                              finishTask();
                            }
                          } else {
                            setTypedCode('');
                            flashError('Kode salah! Ulangi tahap ini.');
                          }
                        } else if (typedCode.length < 6) {
                          const next = typedCode + k;
                          // Strict digit-by-digit check: wrong digit resets immediately!
                          if (activeTargetCode[next.length - 1] !== k) {
                            setTypedCode('');
                            flashError('Salah tekan angka! Kode di-reset.');
                            return;
                          }
                          setTypedCode(next);
                          if (next === activeTargetCode) {
                            if (keypadStage === 1) {
                              audioEngine.playUiConfirm();
                              setKeypadStage(2);
                              setTypedCode('');
                            } else {
                              finishTask();
                            }
                          }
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

            {/* 3. PHOTOCOPIER WIRES: 2 PANELS × 5 COLORS (Wrong wire resets panel!) */}
            {task.type === 'wires' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                  <span className="text-amber-300">Panel Kabel {wirePanel} / 2</span>
                  <span className="text-neutral-400">
                    {matchedWires.length}/{WIRE_COLORS.length} tersambung
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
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
                          className={`w-full py-2 px-2.5 rounded-xl border-2 text-[11px] font-bold flex items-center justify-between transition-all cursor-pointer ${
                            done ? 'opacity-30 bg-white/5' : selected ? 'bg-white/20 scale-105' : 'bg-white/[0.06]'
                          }`}
                        >
                          <span style={{ color: w.hex }}>{w.label}</span>
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: w.hex }} />
                        </button>
                      );
                    })}
                  </div>
                  <div className="space-y-1.5">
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
                              if (next.length >= WIRE_COLORS.length) {
                                if (wirePanel === 1) {
                                  setWirePanel(2);
                                  setMatchedWires([]);
                                  setRightWires(shuffle(WIRE_COLORS));
                                } else {
                                  finishTask();
                                }
                              }
                            } else {
                              setSelectedLeftWire(null);
                              setMatchedWires([]);
                              flashError('Korslet! Salah warna kabel — panel di-reset.');
                            }
                          }}
                          style={{ borderColor: w.hex }}
                          className={`w-full py-2 px-2.5 rounded-xl border-2 text-[11px] font-bold flex items-center justify-between transition-all cursor-pointer ${
                            done ? 'opacity-30 bg-emerald-500/20' : 'bg-white/[0.06] hover:bg-white/[0.14]'
                          }`}
                        >
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: w.hex }} />
                          <span style={{ color: w.hex }}>{w.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* 4. DRONE CALIBRATION: 5 STAGES (Smooth Ping-Pong Needle + Instant PointerDown Hit Detection) */}
            {task.type === 'calibrate' && (
              <div className="space-y-4 py-2">
                <p className="text-xs text-neutral-300">
                  Kunci <strong>5 rotor drone</strong> saat jarum masuk zona hijau ({calibStage}/5). Meleset = mundur 1 tahap!
                </p>
                <div className="relative h-10 w-full rounded-xl bg-white/10 border border-white/15 overflow-hidden">
                  <div
                    style={{ left: `${calibMin}%`, width: `${calibZoneWidth}%` }}
                    className={`absolute inset-y-0 border-x-2 transition-colors duration-75 ${
                      isNeedleInGreen
                        ? 'bg-emerald-400/55 border-emerald-300'
                        : 'bg-emerald-500/30 border-emerald-400/80'
                    }`}
                  />
                  <div
                    style={{ left: `${calibPos}%` }}
                    className={`absolute inset-y-0 w-2.5 -translate-x-1/2 rounded-sm ${
                      isNeedleInGreen
                        ? 'bg-white shadow-[0_0_14px_rgba(52,211,153,1)]'
                        : 'bg-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.9)]'
                    }`}
                  />
                </div>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    const livePos = calibPosRef.current;
                    // Fair tolerance (+/- 3.5%) matching the needle's visual width so touching green ALWAYS counts!
                    if (livePos >= calibMin - 3.5 && livePos <= calibMax + 3.5) {
                      audioEngine.playUiConfirm();
                      const next = calibStage + 1;
                      setCalibStage(next);
                      if (next >= 5) finishTask();
                    } else {
                      setCalibStage((s) => Math.max(0, s - 1));
                      flashError('Meleset! Kalibrasi mundur 1 tahap.');
                    }
                  }}
                  className="touch-none w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] text-neutral-950 font-bold text-xs uppercase tracking-wider cursor-pointer"
                >
                  KUNCI ROTOR ({calibStage}/5)
                </button>
              </div>
            )}

            {/* 5. ESPRESSO MACHINE: PRECISION PRESSURE ZONE (76..88%) + 4.5s EXTRACTION */}
            {task.type === 'keycard' && (
              <div className="space-y-4 py-1">
                {espressoPhase === 'pressure' ? (
                  <>
                    <p className="text-xs text-neutral-300">
                      Atur tekanan mesin espresso tepat di zona hijau (<strong>76–88 BAR</strong>), lalu klik <strong>MULAI SEDUH</strong>.
                    </p>
                    <div className="relative h-8 w-full rounded-xl bg-slate-900 border border-white/20 overflow-hidden">
                      <div className="absolute inset-y-0 left-[76%] w-[12%] bg-emerald-500/55 border-x-2 border-emerald-300 z-10" />
                      <div
                        style={{ width: `${espressoVal}%` }}
                        className={`h-full transition-all duration-75 ${
                          espressoVal >= 76 && espressoVal <= 88
                            ? 'bg-emerald-400'
                            : 'bg-amber-400'
                        }`}
                      />
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={espressoVal}
                      onChange={(e) => setEspressoVal(Number(e.target.value))}
                      className="w-full accent-amber-400 h-3 cursor-pointer"
                    />
                    <div className="text-center font-mono text-xs font-bold text-amber-200">
                      TEKANAN: {espressoVal} BAR
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (espressoVal >= 76 && espressoVal <= 88) {
                          audioEngine.playUiConfirm();
                          setEspressoPhase('brewing');
                        } else {
                          setEspressoVal(10);
                          flashError('Tekanan meleset dari 76–88 BAR! Ulangi.');
                        }
                      }}
                      className="w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs uppercase tracking-wider cursor-pointer"
                    >
                      KUNCI TEKANAN &amp; SEDUH
                    </button>
                  </>
                ) : (
                  <div className="space-y-3 py-2">
                    <p className="text-xs text-emerald-200 text-center font-semibold">
                      ☕ Menyeduh espresso... tetap waspada sekitar!
                    </p>
                    <div className="h-4 w-full rounded-full bg-white/10 overflow-hidden border border-white/10">
                      <div
                        style={{ width: `${brewPct}%` }}
                        className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-100"
                      />
                    </div>
                    <div className="text-center font-mono text-sm font-bold text-amber-200">
                      {brewPct}%
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

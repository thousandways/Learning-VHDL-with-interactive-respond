import React, { useState, useEffect, useRef } from "react";
import { lessons } from "./data/lessons";
import { Lesson, FPGABoardInputs, FPGABoardOutputs } from "./types";
import { FPGAVisualizer } from "./components/FPGAVisualizer";
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Cpu, 
  HelpCircle, 
  BookOpen, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  Code,
  Layers,
  ChevronRight,
  TrendingUp,
  FileCode,
  Terminal,
  ArrowRight,
  RefreshCw,
  Lightbulb,
  Zap
} from "lucide-react";

export default function App() {
  // UI State
  const [activeLessonId, setActiveLessonId] = useState<string>("stopwatch"); // Load Stopwatch first to show maximum interactive hardware beauty!
  const [editorMode, setEditorMode] = useState<"edit" | "generate">("edit");
  const [userVHDLCode, setUserVHDLCode] = useState<string>("");
  const [aiFeedback, setAiFeedback] = useState<string>("");
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string>("");

  // AI Prompt Generator input
  const [generatePrompt, setGeneratePrompt] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatedSuccess, setGeneratedSuccess] = useState<boolean>(false);

  // Simulation Clock state
  const [isClockRunning, setIsClockRunning] = useState<boolean>(false);
  const [wavesTick, setWavesTick] = useState<number>(0);

  // Lesson state variables
  const activeLesson = lessons.find(l => l.id === activeLessonId) || lessons[0];

  // Simulated HW values state
  const [boardInputs, setBoardInputs] = useState<FPGABoardInputs>({
    switches: Array(8).fill(false),
    buttons: Array(4).fill(false),
    clk: false,
    rst: false
  });

  const [boardOutputs, setBoardOutputs] = useState<FPGABoardOutputs>({
    leds: Array(8).fill(false),
    rgbLed: "off",
    sevenSegmentDigits: ["0", "0", "0", "0"],
    customViewData: null
  });

  // Track button states for rising edge detection
  const prevButtonsRef = useRef<boolean[]>(Array(4).fill(false));

  // Custom simulation registers
  // FSM Traffic Light states
  const [fsmState, setFsmState] = useState<string>("main_g_cross_r");
  const [fsmCount, setFsmCount] = useState<number>(0);

  // Stopwatch counter states
  const [stopwatchRunning, setStopwatchRunning] = useState<boolean>(false);
  const [countFrac, setCountFrac] = useState<number>(0);
  const [countSec, setCountSec] = useState<number>(0);
  const [countSec10, setCountSec10] = useState<number>(0);

  // Custom Simulator Waveform history
  // Store snapshot of signal names and values
  const [waveformHistory, setWaveformHistory] = useState<Array<{
    tick: number;
    clockSig: number;
    btn0: number;
    btn1: number;
    sw0: number;
    sw1: number;
    sw2: number;
    outLed0: number;
    outLed1: number;
    outLed2: number;
    outLed3: number;
  }>>([]);

  // Load lesson code when lesson changes
  useEffect(() => {
    setUserVHDLCode(activeLesson.defaultCode);
    setAiFeedback("");
    setAiError("");
    setWavesTick(0);
    setWaveformHistory([]);
    
    // Reset inputs
    setBoardInputs({
      switches: Array(8).fill(false),
      buttons: Array(4).fill(false),
      clk: false,
      rst: false
    });

    // Reset Simulation registers
    setFsmState("main_g_cross_r");
    setFsmCount(0);
    setStopwatchRunning(false);
    setCountFrac(0);
    setCountSec(0);
    setCountSec10(0);
    setIsClockRunning(false);
  }, [activeLessonId]);

  // Synchronous auto simulator clock loop
  useEffect(() => {
    let interval: any = null;
    if (isClockRunning) {
      // Stopwatch runs at 100ms ticks (10Hz speed in web interface for visual beauty)
      // Traffic light and logic gates run at 1s ticks (1Hz)
      const tickSpeed = activeLessonId === "stopwatch" ? 100 : 1000;
      interval = setInterval(() => {
        triggerClockPulse();
      }, tickSpeed);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isClockRunning, activeLessonId, stopwatchRunning, countFrac, countSec, countSec10, fsmState, fsmCount, boardInputs]);

  // Handle manual/auto clock ticks synchronously
  const triggerClockPulse = () => {
    setWavesTick(prev => prev + 1);

    // Toggle physical Clock signal (model high & low states)
    setBoardInputs(prev => ({ ...prev, clk: !prev.clk }));

    // 1. Evaluate Traffic Light State Machine
    if (activeLessonId === "traffic_light") {
      // If KEY0 (reset button index 0) is active, reset state
      if (boardInputs.buttons[0]) {
        setFsmState("main_g_cross_r");
        setFsmCount(0);
      } else {
        setFsmCount(c => {
          const nextCount = c + 1;
          if (nextCount >= 7) {
            setFsmState(curr => {
              if (curr === "main_g_cross_r") return "main_y_cross_r";
              if (curr === "main_y_cross_r") return "main_r_cross_g";
              if (curr === "main_r_cross_g") return "main_r_cross_y";
              return "main_g_cross_r"; // from main_r_cross_y
            });
            return 0;
          }
          return nextCount;
        });
      }
    }

    // 2. Evaluate Digital Stopwatch counters
    if (activeLessonId === "stopwatch") {
      // If KEY1 (reset button index 1) is pressed, reset counters
      if (boardInputs.buttons[1]) {
        setCountFrac(0);
        setCountSec(0);
        setCountSec10(0);
        setStopwatchRunning(false);
      } else if (stopwatchRunning) {
        setCountFrac(f => {
          const nextFrac = f + 1;
          if (nextFrac > 9) {
            setCountSec(s => {
              const nextSec = s + 1;
              if (nextSec > 9) {
                setCountSec10(s10 => {
                  const nextS10 = s10 + 1;
                  return nextS10 > 5 ? 0 : nextS10;
                });
                return 0;
              }
              return nextSec;
            });
            return 0;
          }
          return nextFrac;
        });
      }
    }
  };

  // Capture button clicks / rising edge detection
  useEffect(() => {
    const prevBtns = prevButtonsRef.current;
    
    // Check if KEY0 (buttons[0]) has a rising edge (pressed)
    if (boardInputs.buttons[0] && !prevBtns[0]) {
      if (activeLessonId === "stopwatch") {
        // Start Stop toggle
        setStopwatchRunning(r => !r);
      }
    }

    // Check if KEY1 (buttons[1]) has a rising edge
    if (boardInputs.buttons[1] && !prevBtns[1]) {
      if (activeLessonId === "stopwatch") {
        // Reset count
        setCountFrac(0);
        setCountSec(0);
        setCountSec10(0);
        setStopwatchRunning(false);
      }
    }

    // Preserve button states
    prevButtonsRef.current = [...boardInputs.buttons];
  }, [boardInputs.buttons, activeLessonId]);

  // Behavioral Combinational simulator logic
  useEffect(() => {
    const sw = boardInputs.switches;
    const btns = boardInputs.buttons;
    const clkVal = boardInputs.clk;

    let leds = Array(8).fill(false);
    let sevenSeg = ["0", "0", "0", "0"];

    if (activeLessonId === "logic_gates") {
      leds[0] = sw[0] && sw[1]; // AND
      leds[1] = sw[0] || sw[1]; // OR
      leds[2] = sw[0] !== sw[1]; // XOR
    } 
    else if (activeLessonId === "multiplexer") {
      // SW2 is the selector
      leds[0] = sw[2] ? sw[1] : sw[0];
    }
    else if (activeLessonId === "traffic_light") {
      // Map FSM to LEDs dynamically based on registered state
      const main_grn = fsmState === "main_g_cross_r";
      const main_yel = fsmState === "main_y_cross_r";
      const main_red = fsmState === "main_r_cross_g" || fsmState === "main_r_cross_y";

      const cross_grn = fsmState === "main_r_cross_g";
      const cross_yel = fsmState === "main_r_cross_y";
      const cross_red = fsmState === "main_g_cross_r" || fsmState === "main_y_cross_r";

      leds[0] = main_grn;
      leds[1] = main_yel;
      leds[2] = main_red;
      leds[3] = cross_grn;
      leds[4] = cross_yel;
      leds[5] = cross_red;
    }
    else if (activeLessonId === "stopwatch") {
      leds[0] = stopwatchRunning;
      // Displays are mapped from active registers
      sevenSeg = [String(countFrac), String(countSec), String(countSec10), "0"];
    }

    setBoardOutputs({
      leds,
      rgbLed: "off",
      sevenSegmentDigits: sevenSeg,
      customViewData: null
    });

    // Capture Waveform snapshot
    setWaveformHistory(prev => {
      const snap = {
        tick: wavesTick,
        clockSig: clkVal ? 1 : 0,
        btn0: btns[0] ? 1 : 0,
        btn1: btns[1] ? 1 : 0,
        sw0: sw[0] ? 1 : 0,
        sw1: sw[1] ? 1 : 0,
        sw2: sw[2] ? 1 : 0,
        outLed0: leds[0] ? 1 : 0,
        outLed1: leds[1] ? 1 : 0,
        outLed2: leds[2] ? 1 : 0,
        outLed3: leds[3] ? 1 : 0,
      };
      
      const newHistory = [...prev, snap];
      if (newHistory.length > 15) {
        newHistory.shift();
      }
      return newHistory;
    });

  }, [boardInputs, activeLessonId, fsmState, fsmCount, stopwatchRunning, countFrac, countSec, countSec10]);

  // API Call: Request code feedback from Senior hardware agent
  const checkVHDLDesign = async () => {
    setIsAnalyzing(true);
    setAiFeedback("");
    setAiError("");

    try {
      const response = await fetch("/api/vhdl/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: userVHDLCode,
          lessonTitle: activeLesson.title,
          objective: activeLesson.objective
        })
      });

      if (!response.ok) {
        throw new Error("Local analysis error: Code failed parser verification.");
      }

      const data = await response.json();
      setAiFeedback(data.feedback);
    } catch (err: any) {
      console.error(err);
      setAiError(err.message || "Failed to communicate with VHDL Synthesis Engine.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // API Call: Generate custom VHDL code from prompt
  const generateVHDLCode = async () => {
    if (!generatePrompt.trim()) return;
    setIsGenerating(true);
    setAiFeedback("");
    setGeneratedSuccess(false);

    try {
      const response = await fetch("/api/vhdl/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: generatePrompt,
          fpgaPlatform: "DE10-Lite / Altera Max 10 (Intel)"
        })
      });

      if (!response.ok) {
        throw new Error("Unable to synthesize block templates currently.");
      }

      const data = await response.json();
      setUserVHDLCode(data.code);
      setAiFeedback(`### Custom Module Generated Successfully\n\n${data.explanation || "Loaded custom synthesized verilog code to workspace editor!"}`);
      setEditorMode("edit");
      setGeneratedSuccess(true);
    } catch (err: any) {
      console.error(err);
      setAiError(err.message || "API server did not respond correctly.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Helper function to render timing SVG waveforms based on active lesson inputs/outputs
  const renderSVGWaveform = (signalName: string, signalKey: string) => {
    if (waveformHistory.length < 2) {
      return (
        <div className="h-6 flex items-center text-[10px] text-slate-500 font-mono">
          Waiting for ticks...
        </div>
      );
    }

    const width = 360;
    const height = 24;
    const paddingLeft = 5;
    const pointsCount = waveformHistory.length;
    const deltaX = (width - paddingLeft) / 14; // spacing along grid line

    let dAttr = "";
    
    // Build binary square waveform coordinates
    waveformHistory.forEach((snap: any, index) => {
      const val = snap[signalKey];
      const x = paddingLeft + index * deltaX;
      const y = val === 1 ? 5 : height - 5; // high (upper line) or low (bottom line)

      if (index === 0) {
        dAttr = `M ${x} ${y}`;
      } else {
        const prevVal = waveformHistory[index - 1][signalKey];
        if (prevVal !== val) {
          // Vertical step line representing clock transition or trigger edge
          const prevX = paddingLeft + (index - 1) * deltaX;
          dAttr += ` L ${x} ${prevVal === 1 ? height - 5 : 5}`;
        }
        dAttr += ` L ${x} ${y}`;
      }
    });

    return (
      <div className="flex items-center gap-3 py-1 border-b border-slate-800/80 last:border-0 hover:bg-slate-800/30 px-2 rounded transition">
        <span className="w-24 text-[10px] font-mono text-cyan-400 font-bold truncate tracking-tight">{signalName}</span>
        <div className="flex-grow bg-slate-950/60 p-1 rounded border border-slate-800/50">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-6 overflow-visible" preserveAspectRatio="none">
            {/* Horizontal grid guide */}
            <line x1="0" y1={height / 2} x2={width} y2={height / 2} stroke="#334155" strokeWidth="0.5" strokeDasharray="3,3" />
            <path d={dAttr} fill="none" stroke="#22d3ee" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="miter" className="drop-shadow-[0_0_1px_#06b6d4]" />
          </svg>
        </div>
        <span className="text-[10px] font-mono text-slate-400 min-w-[20px] text-right">
          {waveformHistory[waveformHistory.length - 1][signalKey]}
        </span>
      </div>
    );
  };

  const resetCode = () => {
    if (window.confirm("Are you sure you want to revert your code to the default template for this lesson?")) {
      setUserVHDLCode(activeLesson.defaultCode);
    }
  };

  return (
    <div id="vhdl-playground-container" className="min-h-screen bg-[#0F172A] text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-white">
      
      {/* HEADER BAR */}
      <header className="border-b border-slate-800 bg-[#0a0f1d] px-6 py-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-1 px-1.5 bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 rounded font-black text-xs tracking-wider">FPGA LAB</span>
            <h1 className="text-2xl font-black tracking-tight text-white m-0">
              VHDL <span className="text-cyan-400">FPGA</span> PLAYGROUND
            </h1>
          </div>
          <p className="text-slate-400 text-xs mt-1">Practical Digital Design Instruction & Visual Hardware Simulation Chamber</p>
        </div>
        
        {/* Environment Board Info */}
        <div className="flex gap-4 items-center">
          <div className="px-4 py-1.5 bg-slate-800/40 rounded-xl border border-slate-700/60 flex items-center gap-3">
            <div className="text-left">
              <span className="text-[9px] uppercase text-slate-500 font-bold block leading-none">Simulated Hardware</span>
              <span className="text-xs font-mono text-cyan-300 font-bold">Cyclone IV DE1-SoC / Intel</span>
            </div>
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></div>
          </div>
          <div className="w-10 h-10 bg-cyan-500 text-slate-950 rounded-xl flex items-center justify-center font-black shadow-lg shadow-cyan-500/10">
            HDL
          </div>
        </div>
      </header>

      {/* THREE BENTO REGIONS WRAPPER */}
      <main className="flex-grow p-5 lg:p-7 grid grid-cols-1 lg:grid-cols-12 gap-5 overflow-auto">

        {/* LEFT COLUMN: Lesson Select & Documentation (Bento 1 & 2) */}
        <section className="lg:col-span-3 flex flex-col gap-5 h-full">
          
          {/* Bento 1: Interactive Syllabus */}
          <div className="bg-slate-800/40 border border-slate-700/60 rounded-3xl p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-mono tracking-widest text-[#e2b85e] flex items-center gap-1.5 font-bold">
                <BookOpen size={14} /> SYSTEM LESSONS
              </h3>
              <span className="text-[9px] bg-slate-700 px-2 py-0.5 rounded text-cyan-300 font-extrabold">Active</span>
            </div>
            <div className="space-y-2 mt-1">
              {lessons.map((lesson) => {
                const isActive = lesson.id === activeLessonId;
                return (
                  <button
                    key={lesson.id}
                    onClick={() => setActiveLessonId(lesson.id)}
                    className={`w-full text-left p-3 rounded-2xl flex flex-col transition relative overflow-hidden ${
                      isActive 
                        ? "bg-cyan-500/10 border border-cyan-400/40 text-white" 
                        : "bg-slate-900/40 border border-transparent text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
                    }`}
                  >
                    {isActive && (
                      <div className="absolute top-0 right-0 h-full w-1 bg-cyan-400"></div>
                    )}
                    <span className="text-[9px] font-bold text-slate-500 tracking-wider">
                      {lesson.category} &bull; {lesson.difficulty}
                    </span>
                    <span className="text-xs font-bold leading-tight mt-1 truncate">
                      {lesson.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bento 2: Dynamic Guide documentation (Scrollable) */}
          <div className="bg-slate-800/40 border border-slate-700/60 rounded-3xl p-5 flex-grow flex flex-col gap-4 overflow-hidden relative">
            <span className="text-[9px] font-mono tracking-wider text-slate-400">SPECIFICATION BOARD</span>
            <div className="flex-grow overflow-auto pr-1 text-slate-300 text-xs space-y-4 guide-layout leading-relaxed">
              <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-2 flex items-center gap-2">
                <Layers size={18} className="text-cyan-400" />
                {activeLesson.title}
              </h2>
              <div className="p-2.5 bg-amber-500/5 text-amber-300 rounded-xl border border-amber-500/10 text-[11px] leading-snug flex items-start gap-2">
                <Lightbulb size={16} className="text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="block mb-0.5">Lesson Focus Goal:</strong>
                  {activeLesson.objective}
                </div>
              </div>
              
              {/* Process guide instructions rendered beautifully */}
              <div className="markdown-guide space-y-3 font-mono text-[11px] text-slate-400">
                <p className="font-sans text-slate-300 text-xs">
                  {descriptionCleanUp(activeLesson.description)}
                </p>
                <div className="border-t border-slate-800 pt-3">
                  <span className="text-[9px] text-[#e2b85e] font-bold block mb-2">FPGA DESIGN GUIDELINES:</span>
                  <ul className="space-y-2 font-sans text-xs">
                    <li className="flex items-start gap-1.5 text-slate-400">
                      <span className="text-cyan-400">•</span>
                      <span>Always synchronize logic inputs sequentially.</span>
                    </li>
                    <li className="flex items-start gap-1.5 text-slate-400">
                      <span className="text-cyan-400">•</span>
                      <span>Assign comprehensive fallback targets for loops.</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CENTER COLUMN: VHDL Code Editor & Wave Logic Analyzer (Bento 3 & 4) */}
        <section className="lg:col-span-5 flex flex-col gap-5 h-full">
          
          {/* Bento 3: VHDL Workstation IDE */}
          <div className="bg-slate-800/40 border border-slate-700/60 rounded-3xl p-5 flex-grow flex flex-col relative overflow-hidden">
            <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Code size={16} className="text-cyan-400" />
                <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider">VHDL Workspace</h3>
              </div>
              {/* Mode switch */}
              <div className="flex gap-1.5 p-1 bg-slate-950/80 rounded-xl border border-slate-800">
                <button
                  onClick={() => setEditorMode("edit")}
                  className={`px-3 py-1 text-[10px] font-bold rounded-lg transition ${
                    editorMode === "edit" ? "bg-cyan-500 text-slate-900 shadow-md" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Code Editor
                </button>
                <button
                  onClick={() => setEditorMode("generate")}
                  className={`px-3 py-1 text-[10px] font-bold rounded-lg transition ${
                    editorMode === "generate" ? "bg-cyan-500 text-slate-900 shadow-md" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  AI Template Maker
                </button>
              </div>
            </div>

            {editorMode === "edit" ? (
              <div className="flex-grow flex flex-col relative">
                {/* Embedded custom Editor area with line numbers */}
                <div className="flex-grow flex font-mono text-[11px] bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden focus-within:border-cyan-500/50 transition">
                  {/* Line numbers column */}
                  <div className="p-3 bg-slate-900 text-slate-500 text-right select-none w-10 border-r border-slate-800">
                    {Array.from({ length: 24 }).map((_, i) => (
                      <div key={i}>{i + 1}</div>
                    ))}
                  </div>
                  {/* Editable textarea panel */}
                  <textarea
                    id="vhdl-code-editor"
                    value={userVHDLCode}
                    onChange={(e) => setUserVHDLCode(e.target.value)}
                    placeholder="-- Write your custom VHDL script here..."
                    className="flex-grow p-3 bg-transparent text-emerald-400 resize-none outline-none overflow-auto font-mono whitespace-pre h-[280px]"
                    spellCheck={false}
                  />
                </div>
                
                {/* Execution bar */}
                <div className="flex items-center justify-between mt-3 gap-2 flex-wrap">
                  <button
                    onClick={resetCode}
                    className="px-4 py-2 hover:bg-slate-800 text-slate-400 rounded-xl text-xs font-medium transition flex items-center gap-1.5 border border-slate-700/50"
                  >
                    <RotateCcw size={13} /> Reset Template
                  </button>
                  <button
                    onClick={checkVHDLDesign}
                    disabled={isAnalyzing}
                    className="flex-grow md:flex-grow-0 px-5 py-2 bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 disabled:opacity-50 text-slate-950 font-bold rounded-xl text-xs shadow-lg shadow-cyan-600/10 transition flex items-center justify-center gap-1.5"
                  >
                    {isAnalyzing ? (
                      <>
                        <RefreshCw size={13} className="animate-spin" /> Synthesizing...
                      </>
                    ) : (
                      <>
                        <Cpu size={14} /> Analyze Synthesis & RTL
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex-grow flex flex-col justify-center gap-4 py-2">
                <div className="bg-[#1e293b]/50 border border-slate-700 rounded-2xl p-4 text-xs">
                  <h4 className="font-bold text-white mb-2 flex items-center gap-1.5 text-cyan-400">
                    <Sparkles size={14} /> Custom Block Generator
                  </h4>
                  <p className="text-slate-400 text-[11px] mb-3">
                    Input a description of a custom hardware device logic block. The system will compile a flawless, fully commented VHDL template entity & rtl architecture for you inside the active sandbox.
                  </p>
                  
                  <textarea
                    value={generatePrompt}
                    onChange={(e) => setGeneratePrompt(e.target.value)}
                    placeholder="e.g., A 4-bit synchronous decadic counter with active-high overflow carrying output..."
                    className="w-full h-24 bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-200 outline-none focus:border-cyan-500 text-xs transition"
                  />

                  {aiError && (
                    <div className="mt-2 p-2 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-[11px] rounded flex items-center gap-1.5">
                      <AlertCircle size={12} className="flex-shrink-0" />
                      <span>{aiError}</span>
                    </div>
                  )}

                  <div className="flex mt-3 justify-end gap-2">
                    <button
                      onClick={() => setEditorMode("edit")}
                      className="px-3 py-1.5 text-slate-400 hover:text-slate-200 text-xs transition"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={generateVHDLCode}
                      disabled={isGenerating || !generatePrompt.trim()}
                      className="px-4 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1.5 transition disabled:opacity-40"
                    >
                      {isGenerating ? (
                        <>
                          <RefreshCw size={12} className="animate-spin" /> Working...
                        </>
                      ) : (
                        <>
                          <Sparkles size={12} /> Synthesize Template VHDL
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bento 4: Interactive Logic Waveform Diagram */}
          <div className="bg-slate-800/40 border border-slate-700/60 rounded-3xl p-5 flex flex-col gap-3 min-h-[220px]">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <TrendingUp size={16} className="text-cyan-400" /> WAVE LOGIC ANALYZER
              </h3>
              <span className="text-[9px] font-mono text-slate-500">Live Timing Diagrams</span>
            </div>
            
            <div className="flex-grow flex flex-col justify-center space-y-1 overflow-auto max-h-[200px]">
              {activeLessonId === "logic_gates" && (
                <>
                  {renderSVGWaveform("SW0 (IN_A)", "sw0")}
                  {renderSVGWaveform("SW1 (IN_B)", "sw1")}
                  {renderSVGWaveform("LED0 (AND)", "outLed0")}
                  {renderSVGWaveform("LED1 (OR)", "outLed1")}
                  {renderSVGWaveform("LED2 (XOR)", "outLed2")}
                </>
              )}
              {activeLessonId === "multiplexer" && (
                <>
                  {renderSVGWaveform("SW0 (IN_A)", "sw0")}
                  {renderSVGWaveform("SW1 (IN_B)", "sw1")}
                  {renderSVGWaveform("SW2 (SEL_LINE)", "sw2")}
                  {renderSVGWaveform("LED0 (MUX_OUT)", "outLed0")}
                </>
              )}
              {activeLessonId === "traffic_light" && (
                <>
                  {renderSVGWaveform("CLOCK (CLK)", "clockSig")}
                  {renderSVGWaveform("BTN_RST (KEY0)", "btn0")}
                  {renderSVGWaveform("MAIN_RED", "outLed2")}
                  {renderSVGWaveform("MAIN_YEL", "outLed1")}
                  {renderSVGWaveform("MAIN_GRN", "outLed0")}
                  {renderSVGWaveform("SIDE_RED", "outLed3")}
                </>
              )}
              {activeLessonId === "stopwatch" && (
                <>
                  {renderSVGWaveform("CLOCK_100HZ", "clockSig")}
                  {renderSVGWaveform("KEY0 (START)", "btn0")}
                  {renderSVGWaveform("KEY1 (RESET)", "btn1")}
                  {renderSVGWaveform("LED0 (RUNNING)", "outLed0")}
                </>
              )}
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: FPGA Cyclone Simulation Board & AI Diagnostics (Bento 5 & 6) */}
        <section className="lg:col-span-4 flex flex-col gap-5 h-full">
          
          {/* Bento 5: Experimental FPGA Physical Board component */}
          <div className="bg-slate-850 border border-slate-700/50 rounded-3xl overflow-hidden p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold tracking-widest text-[#e2b85e] flex items-center gap-1.5">
                <Terminal size={14} /> LIVE CHIP VERIFICATION FRAME
              </span>
              <span className="text-[10px] bg-emerald-500/10 text-emerald-300 font-bold px-2 py-0.5 rounded border border-emerald-500/20">
                ACTIVE
              </span>
            </div>

            {/* Render full integrated visual hardware simulator */}
            <FPGAVisualizer
              lesson={activeLesson}
              boardInputs={boardInputs}
              setBoardInputs={setBoardInputs}
              boardOutputs={boardOutputs}
              isClockRunning={isClockRunning}
              setIsClockRunning={setIsClockRunning}
              triggerClockPulse={triggerClockPulse}
              wavesTick={wavesTick}
            />
          </div>

          {/* Bento 6: AI Diagnostic Feedback Terminal results */}
          <div className="bg-slate-800/40 border border-slate-700/60 rounded-3xl p-5 flex-grow flex flex-col gap-3 overflow-hidden relative">
            <div className="flex justify-between items-center border-b border-slate-800 pb-2">
              <h4 className="text-xs font-mono font-bold text-[#e2b85e] flex items-center gap-1.5">
                <Cpu size={14} /> RTL ANALYSIS BOARD
              </h4>
              <span className="text-[9px] font-mono text-zinc-500">IEEE VHDL Standards</span>
            </div>

            <div className="flex-grow overflow-auto pr-1 text-slate-300 font-mono text-xs text-left leading-relaxed">
              {aiFeedback ? (
                <div className="feedback-content text-[11px] text-zinc-300 whitespace-pre-wrap font-sans space-y-2">
                  {formatMarkdownContent(aiFeedback)}
                </div>
              ) : isAnalyzing ? (
                <div className="flex flex-col items-center justify-center p-8 h-full space-y-3">
                  <RefreshCw size={24} className="text-cyan-400 animate-spin" />
                  <p className="text-[10px] text-slate-400 text-center animate-pulse">Running advanced synthesize logic maps. This evaluates gates, memory structures, and clock registers...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center p-6 text-zinc-500 space-y-3">
                  <Cpu size={32} className="text-zinc-600 mb-1" />
                  <p className="text-[11px] font-sans">Synthesis reports and logic element estimates will emerge here.</p>
                  <button 
                    onClick={checkVHDLDesign}
                    className="px-4 py-1.5 bg-slate-900 border border-slate-700 text-slate-300 text-[10px] font-mono hover:border-slate-500 rounded transition"
                  >
                    Run Logic Check
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

      </main>

      {/* FOOTER CREDITS */}
      <footer className="border-t border-slate-800 bg-[#0a0f1d] px-6 py-3 flex flex-col md:flex-row justify-between items-center text-[10px] font-mono text-slate-500">
        <p>VHDL FPGA Playroom &bull; All code compiled matching standard IEEE standards.</p>
        <p>Telemetry: Cyclone-IV Model SOC / Auto Clock 100Hz</p>
      </footer>
    </div>
  );
}

// Simple text formatter for Markdown feedback elements
function formatMarkdownContent(text: string) {
  // Convert basic markdown formatting into beautiful HTML blocks
  const lines = text.split("\n");
  return (
    <div className="space-y-3 font-sans text-xs">
      {lines.map((line, idx) => {
        if (line.startsWith("###")) {
          return <h4 key={idx} className="text-sm font-bold text-white border-b border-slate-800/80 pt-2 pb-1 text-[#e2b85e]">{line.replace("###", "")}</h4>;
        }
        if (line.startsWith("##")) {
          return <h3 key={idx} className="text-md font-bold text-white pt-2 pb-1 text-cyan-400">{line.replace("##", "")}</h3>;
        }
        if (line.startsWith("-") || line.startsWith("*")) {
          // List item
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-2 text-slate-300 text-[11px]">
              <span className="text-cyan-400">&bull;</span>
              <span>{line.substring(2)}</span>
            </div>
          );
        }
        if (line.trim().startsWith("```")) {
          return null; // Skip markdown code tags
        }
        return <p key={idx} className="text-[11px] text-slate-300 leading-relaxed">{line}</p>;
      })}
    </div>
  );
}

// Simple cleanup for Markdown headers in raw description
function descriptionCleanUp(text: string): string {
  return text.replace(/###/g, "").replace(/##/g, "").trim();
}

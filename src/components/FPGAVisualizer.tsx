import React, { useState, useEffect } from "react";
import { Lesson, FPGABoardInputs, FPGABoardOutputs } from "../types";
import { ToggleLeft, ToggleRight, Play, Pause, RefreshCw, HelpCircle, Activity } from "lucide-react";

interface FPGAVisualizerProps {
  lesson: Lesson;
  boardInputs: FPGABoardInputs;
  setBoardInputs: React.Dispatch<React.SetStateAction<FPGABoardInputs>>;
  boardOutputs: FPGABoardOutputs;
  isClockRunning: boolean;
  setIsClockRunning: (running: boolean) => void;
  triggerClockPulse: () => void;
  wavesTick: number;
}

export const FPGAVisualizer: React.FC<FPGAVisualizerProps> = ({
  lesson,
  boardInputs,
  setBoardInputs,
  boardOutputs,
  isClockRunning,
  setIsClockRunning,
  triggerClockPulse,
  wavesTick
}) => {
  const { switches: swLabels, buttons: btnLabels, leds: ledLabels, hasSevenSegment, hasSpecialSimulation } = lesson.simulatorConfig;

  // Toggle switch value
  const handleToggleSwitch = (index: number) => {
    const updated = [...boardInputs.switches];
    updated[index] = !updated[index];
    setBoardInputs(prev => ({ ...prev, switches: updated }));
  };

  // Click push button (active high or low - we model press trigger)
  const handlePressButton = (index: number) => {
    const updated = [...boardInputs.buttons];
    updated[index] = true;
    setBoardInputs(prev => ({ ...prev, buttons: updated }));

    setTimeout(() => {
      setBoardInputs(prev => {
        const resetBtns = [...prev.buttons];
        resetBtns[index] = false;
        return { ...prev, buttons: resetBtns };
      });
    }, 150);
  };

  // Convert digit character to segment on/off arrays
  // Segment order: pin a, b, c, d, e, f, g
  const getSegmentsForChar = (char: string): boolean[] => {
    switch (char) {
      case "0": return [true, true, true, true, true, true, false];
      case "1": return [false, true, true, false, false, false, false];
      case "2": return [true, true, false, true, true, false, true];
      case "3": return [true, true, true, true, false, false, true];
      case "4": return [false, true, true, false, false, true, true];
      case "5": return [true, false, true, true, false, true, true];
      case "6": return [true, false, true, true, true, true, true];
      case "7": return [true, true, true, false, false, false, false];
      case "8": return [true, true, true, true, true, true, true];
      case "9": return [true, true, true, true, false, true, true];
      case "-": return [false, false, false, false, false, false, true];
      default: return [false, false, false, false, false, false, false];
    }
  };

  const renderSevenSegment = (digit: string, index: number) => {
    const active = getSegmentsForChar(digit);
    return (
      <div key={index} id={`seg-${index}`} className="relative w-11 h-20 bg-neutral-900 border border-neutral-800 p-2 rounded flex flex-col justify-between items-center select-none shadow-inner">
        {/* Helper SVG structure of a standard 7-segment layout */}
        <svg viewBox="0 0 44 80" className="w-full h-full">
          {/* Segment a */}
          <line x1="8" y1="6" x2="36" y2="6" strokeWidth="4.5" strokeLinecap="round"
                className={active[0] ? "stroke-red-500 shadow-lg glow-red" : "stroke-neutral-800"} />
          {/* Segment f */}
          <line x1="6" y1="8" x2="6" y2="38" strokeWidth="4.5" strokeLinecap="round"
                className={active[5] ? "stroke-red-500 shadow-lg glow-red" : "stroke-neutral-800"} />
          {/* Segment b */}
          <line x1="38" y1="8" x2="38" y2="38" strokeWidth="4.5" strokeLinecap="round"
                className={active[1] ? "stroke-red-500 shadow-lg glow-red" : "stroke-neutral-800"} />
          {/* Segment g */}
          <line x1="8" y1="40" x2="36" y2="40" strokeWidth="4.5" strokeLinecap="round"
                className={active[6] ? "stroke-red-500 shadow-lg glow-red" : "stroke-neutral-800"} />
          {/* Segment e */}
          <line x1="6" y1="42" x2="6" y2="72" strokeWidth="4.5" strokeLinecap="round"
                className={active[4] ? "stroke-red-500 shadow-lg glow-red" : "stroke-neutral-800"} />
          {/* Segment c */}
          <line x1="38" y1="42" x2="38" y2="72" strokeWidth="4.5" strokeLinecap="round"
                className={active[2] ? "stroke-red-500 shadow-lg glow-red" : "stroke-neutral-800"} />
          {/* Segment d */}
          <line x1="8" y1="74" x2="36" y2="74" strokeWidth="4.5" strokeLinecap="round"
                className={active[3] ? "stroke-red-500 shadow-lg glow-red" : "stroke-neutral-800"} />
        </svg>
      </div>
    );
  };

  return (
    <div id="fpga-board" className="bg-[#1f2128] border-4 border-[#2b2e38] rounded-xl p-5 shadow-2xl relative text-gray-200 flex flex-col justify-between">
      {/* Board Silk-screen Markings & Header */}
      <div className="flex justify-between items-center border-b border-neutral-700 pb-3 mb-4">
        <div>
          <h3 className="font-mono text-sm tracking-widest text-[#e2b85e] font-bold">FPGA CYCLONE IV DE1-SOC DEV CHIP</h3>
          <p className="text-[10px] font-mono text-neutral-400">HARDWARE LOGIC VERIFICATION ENGINE &bull; MODEL 1400</p>
        </div>
        <div className="flex items-center gap-3 bg-[#171922] px-3 py-1.5 rounded border border-neutral-800">
          <div className="flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-full animate-pulse ${isClockRunning ? "bg-green-500" : "bg-yellow-500"}`}></span>
            <span className="text-[10px] font-mono text-neutral-300">
              CLK: {isClockRunning ? "AUTO" : "MANUAL"}
            </span>
          </div>
          <button 
            id="clk-pulse-btn"
            onClick={triggerClockPulse}
            disabled={isClockRunning}
            className="px-2 py-0.5 bg-neutral-800 hover:bg-neutral-700 disabled:opacity-40 text-[9px] font-mono text-[#e2b85e] rounded border border-neutral-700 transition"
            title="Inject single clock step pulse"
          >
            SYS_CLK_STEP
          </button>
          <button
            onClick={() => setIsClockRunning(!isClockRunning)}
            className={`p-1 rounded transition ${isClockRunning ? "text-yellow-500 bg-yellow-500/10" : "text-green-500 bg-green-500/10"}`}
            title={isClockRunning ? "Pause clock" : "Start clock"}
          >
            {isClockRunning ? <Pause size={12} /> : <Play size={12} />}
          </button>
        </div>
      </div>

      {/* Main Board Simulation Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-5">
        {/* Left Side: Specific visual schematic matching active lesson */}
        <div className="lg:col-span-7 bg-[#171922] border border-neutral-800 rounded-lg p-4 flex flex-col justify-center items-center relative overflow-hidden min-h-[220px]">
          <span className="absolute top-2 left-2 text-[8px] font-mono text-neutral-500 tracking-wider">HARDWARE INTERFACE SCHEMATIC</span>
          
          {hasSpecialSimulation === "gates" && (
            <div className="flex flex-col items-center space-y-6 w-full max-w-sm">
              <h4 className="text-xs font-mono text-[#e2b85e] border-b border-neutral-800 pb-1 w-full text-center">Combinational Gates Schema</h4>
              <div className="grid grid-cols-3 gap-3 w-full text-center text-[10px] font-mono">
                {/* AND Gate Diagram */}
                <div className="bg-neutral-900/50 p-2 border border-neutral-800/80 rounded flex flex-col justify-between items-center h-28">
                  <span className="text-neutral-400">AND GATE</span>
                  <div className="w-14 h-10 border-2 border-green-500/80 rounded-r-full relative flex items-center justify-center bg-green-500/5 m-1">
                    <span className="text-[14px] text-green-400 font-bold">&amp;</span>
                  </div>
                  <span className={`px-1.5 py-0.5 rounded ${boardOutputs.leds[0] ? "bg-green-500/20 text-green-400" : "bg-neutral-800 text-neutral-400"}`}>
                    Y: {boardOutputs.leds[0] ? "1" : "0"}
                  </span>
                </div>

                {/* OR Gate Diagram */}
                <div className="bg-neutral-900/50 p-2 border border-neutral-800/80 rounded flex flex-col justify-between items-center h-28">
                  <span className="text-neutral-400">OR GATE</span>
                  <div className="w-14 h-10 border-2 border-blue-500/80 rounded-r-2xl rounded-l-md relative flex items-center justify-center bg-blue-500/5 m-1">
                    <span className="text-[14px] text-blue-400 font-bold">&ge;1</span>
                  </div>
                  <span className={`px-1.5 py-0.5 rounded ${boardOutputs.leds[1] ? "bg-blue-500/20 text-blue-400" : "bg-neutral-800 text-neutral-400"}`}>
                    Y: {boardOutputs.leds[1] ? "1" : "0"}
                  </span>
                </div>

                {/* XOR Gate Diagram */}
                <div className="bg-neutral-900/50 p-2 border border-neutral-800/80 rounded flex flex-col justify-between items-center h-28">
                  <span className="text-neutral-400">XOR GATE</span>
                  <div className="w-14 h-10 border-2 border-purple-500/80 rounded-r-3xl relative flex items-center justify-center bg-purple-500/5 m-1">
                    <div className="absolute left-[-2px] h-full w-1 border-r-2 border-purple-500/80 rounded-full"></div>
                    <span className="text-[14px] text-purple-400 font-bold">=1</span>
                  </div>
                  <span className={`px-1.5 py-0.5 rounded ${boardOutputs.leds[2] ? "bg-purple-500/20 text-purple-400" : "bg-neutral-800 text-neutral-400"}`}>
                    Y: {boardOutputs.leds[2] ? "1" : "0"}
                  </span>
                </div>
              </div>
            </div>
          )}

          {hasSpecialSimulation === "mux" && (
            <div className="flex flex-col items-center space-y-4 w-full">
              <h4 className="text-xs font-mono text-[#e2b85e]">2-to-1 Multiplexer Circuit</h4>
              <div className="flex items-center justify-center gap-4 py-2 w-full max-w-sm">
                {/* Inputs representation */}
                <div className="flex flex-col gap-4 text-xs font-mono">
                  <div className={`p-2 border rounded transition duration-200 ${boardInputs.switches[0] ? "border-green-500 bg-green-500/10" : "border-neutral-700 bg-neutral-900"}`}>
                    <div>A (sw0)</div>
                    <div className="text-[10px] text-neutral-400">Value: {boardInputs.switches[0] ? "1" : "0"}</div>
                  </div>
                  <div className={`p-2 border rounded transition duration-200 ${boardInputs.switches[1] ? "border-blue-500 bg-blue-500/10" : "border-neutral-700 bg-neutral-900"}`}>
                    <div>B (sw1)</div>
                    <div className="text-[10px] text-neutral-400">Value: {boardInputs.switches[1] ? "1" : "0"}</div>
                  </div>
                </div>

                {/* Draw multiplexer block */}
                <div className="relative w-16 h-28 border-2 border-[#e2b85e] rounded-lg bg-neutral-900/50 flex flex-col justify-between p-2 select-none">
                  {/* Trapiezoid look in modern UI */}
                  <span className="text-[10px] text-neutral-500 font-mono absolute top-0.5 left-1">0_A</span>
                  <span className="text-[10px] text-neutral-500 font-mono absolute bottom-0.5 left-1">1_B</span>
                  <span className="text-[9px] text-[#e2b85e] font-mono absolute bottom-1 right-1.5">Sel</span>
                  
                  <div className="flex h-full items-center justify-center font-bold text-lg font-mono text-[#e2b85e]">
                    MUX
                  </div>
                  {/* Select line pin */}
                  <div className="absolute bottom-[-10px] right-2.5 w-1 h-3 bg-[#e2b85e]"></div>
                </div>

                {/* Output indicator */}
                <div className="flex flex-col items-center justify-center font-mono">
                  <div className="text-neutral-500 text-[10px]">Select Pin: sw2</div>
                  <div className={`p-1 text-[10px] rounded border ${boardInputs.switches[2] ? "border-blue-500 text-blue-400" : "border-green-500 text-green-400"}`}>
                    Routing: {boardInputs.switches[2] ? "B (1)" : "A (0)"}
                  </div>
                  <div className="h-4 w-0.5 bg-neutral-700 my-1"></div>
                  <div className={`p-2.5 border-2 rounded-lg text-center transition duration-200 ${boardOutputs.leds[0] ? "border-amber-500 bg-amber-500/10 font-bold" : "border-neutral-700 text-neutral-500 bg-neutral-900"}`}>
                    <div>OUT (led0)</div>
                    <div className="text-xs">{boardOutputs.leds[0] ? "HIGH (1)" : "LOW (0)"}</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {hasSpecialSimulation === "traffic" && (
            <div className="flex flex-col items-center space-y-4 w-full h-full justify-between">
              <h4 className="text-xs font-mono text-[#e2b85e]">Safety Intersection Simulator</h4>
              
              {/* Crossroads 2D Diagram */}
              <div className="relative w-64 h-36 border-2 border-neutral-700 bg-neutral-950 rounded flex items-center justify-center overflow-hidden">
                {/* Roads */}
                <div className="absolute w-12 h-full bg-neutral-900 border-l border-r border-dashed border-neutral-700"></div>
                <div className="absolute h-12 w-full bg-neutral-900 border-t border-b border-dashed border-neutral-700"></div>
                
                {/* Main Road traffic light box (Top/Bottom) */}
                <div className="absolute top-1 left-16 bg-neutral-900 border border-neutral-700 px-1 py-1 rounded flex gap-1 items-center shadow-md">
                  <span className="text-[8px] font-mono text-neutral-400">MAIN</span>
                  <div className={`w-3.5 h-3.5 rounded-full border border-neutral-800 ${boardOutputs.leds[2] ? "bg-red-500 shadow-lg shadow-red-500/50" : "bg-red-950"}`}></div>
                  <div className={`w-3.5 h-3.5 rounded-full border border-neutral-800 ${boardOutputs.leds[1] ? "bg-yellow-500 shadow-lg shadow-yellow-500/50" : "bg-yellow-950"}`}></div>
                  <div className={`w-3.5 h-3.5 rounded-full border border-neutral-800 ${boardOutputs.leds[0] ? "bg-green-500 shadow-lg shadow-green-500/50" : "bg-green-950"}`}></div>
                </div>

                {/* Side Road traffic light box (Right) */}
                <div className="absolute right-1 bottom-1 bg-neutral-900 border border-neutral-700 px-1 py-1 rounded flex flex-col gap-1 items-center shadow-md">
                  <span className="text-[8px] font-mono text-neutral-400 leading-none">SIDE</span>
                  <div className={`w-3.5 h-3.5 rounded-full border border-neutral-800 ${boardOutputs.leds[5] ? "bg-red-500 shadow-lg shadow-red-500/50" : "bg-red-950"}`}></div>
                  <div className={`w-3.5 h-3.5 rounded-full border border-neutral-800 ${boardOutputs.leds[4] ? "bg-yellow-500 shadow-lg shadow-yellow-500/50" : "bg-yellow-950"}`}></div>
                  <div className={`w-3.5 h-3.5 rounded-full border border-neutral-800 ${boardOutputs.leds[3] ? "bg-green-500 shadow-lg shadow-green-500/50" : "bg-green-950"}`}></div>
                </div>

                {/* Tiny simulated cars moving based on lights! */}
                {boardOutputs.leds[0] && (
                  <div className="absolute w-3 h-2 bg-blue-500 rounded bottom-14 left-1/2 -translate-x-1/2 animate-bounce"></div>
                )}
                {boardOutputs.leds[3] && (
                  <div className="absolute w-2 h-3 bg-indigo-500 rounded left-12 top-1/2 -translate-y-1/2 animate-ping"></div>
                )}
              </div>

              <div className="text-[10px] font-mono text-neutral-400 bg-neutral-900 px-3 py-1 rounded border border-neutral-800">
                Current FSM Register: <span className="text-[#e2b85e] font-bold">
                  {boardOutputs.leds[0] && "Main G / Cross R (S0)"}
                  {boardOutputs.leds[1] && "Main Y / Cross R (S1)"}
                  {boardOutputs.leds[3] && "Main R / Cross G (S2)"}
                  {boardOutputs.leds[4] && "Main R / Cross Y (S3)"}
                  {!boardOutputs.leds[0] && !boardOutputs.leds[1] && !boardOutputs.leds[3] && !boardOutputs.leds[4] && "S_Init / S_Red"}
                </span>
              </div>
            </div>
          )}

          {hasSpecialSimulation === "stopwatch" && (
            <div className="flex flex-col items-center space-y-4 w-full">
              <h4 className="text-xs font-mono text-[#e2b85e]">Stopwatch Cascaded Registers</h4>
              <div className="flex items-center gap-2 bg-neutral-900 border border-neutral-800 rounded p-3 select-none">
                <div className="flex flex-col items-center p-1 bg-black/40 rounded">
                  <span className="text-[8px] text-neutral-500">SEC_10S</span>
                  <span className="text-lg font-mono text-[#e2b85e] font-bold">{boardOutputs.sevenSegmentDigits[2] || "0"}</span>
                </div>
                <span className="text-[#e2b85e] font-bold animate-pulse">:</span>
                <div className="flex flex-col items-center p-1 bg-black/40 rounded">
                  <span className="text-[8px] text-neutral-500">SEC_1S</span>
                  <span className="text-lg font-mono text-[#e2b85e] font-bold">{boardOutputs.sevenSegmentDigits[1] || "0"}</span>
                </div>
                <span className="text-neutral-600 font-bold">.</span>
                <div className="flex flex-col items-center p-1 bg-black/40 rounded">
                  <span className="text-[8px] text-neutral-500">FRAC_S</span>
                  <span className="text-lg font-mono text-red-400 font-bold">{boardOutputs.sevenSegmentDigits[0] || "0"}</span>
                </div>
              </div>
              <div className="flex items-center gap-3 text-[10px] font-mono">
                <div className="flex items-center gap-1.5 text-neutral-400">
                  <span className={`w-2 h-2 rounded-full ${boardOutputs.leds[0] ? "bg-green-500 animation-pulse" : "bg-neutral-700"}`}></span>
                  <span>RUNNING STATUS</span>
                </div>
                <span className="text-neutral-500">|</span>
                <span className="text-neutral-400">CLK Speed: 100 Hz</span>
              </div>
            </div>
          )}
        </div>

        {/* Right Side: 7-segment display readouts (for stopwatch / debugging) */}
        <div className="lg:col-span-5 flex flex-col justify-between bg-neutral-900 border border-neutral-800 rounded-lg p-4 relative min-h-[220px]">
          <span className="text-[8px] font-mono text-neutral-500 absolute top-2 left-2 tracking-wider">7-SEGMENT LED ILLUMINATORS</span>
          
          {hasSevenSegment ? (
            <div className="flex items-center justify-center gap-2 h-full py-4">
              {/* Decimal points */}
              {renderSevenSegment(boardOutputs.sevenSegmentDigits[2] || "-", 2)}
              {renderSevenSegment(boardOutputs.sevenSegmentDigits[1] || "-", 1)}
              <div className="w-2.5 h-full flex flex-col justify-end pb-3">
                <div className="w-2 h-2 rounded-full bg-red-500 shadow-md"></div>
              </div>
              {renderSevenSegment(boardOutputs.sevenSegmentDigits[0] || "-", 0)}
              <div className="w-11 h-20 bg-neutral-950 border border-neutral-900 rounded opacity-20 flex items-center justify-center font-mono text-xs text-neutral-700">DISP3</div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center text-zinc-500 p-4">
              <HelpCircle size={32} className="mb-2 text-zinc-600" />
              <p className="text-[11px] font-mono">7-Segment module deactivated.</p>
              <p className="text-[9px] text-zinc-600 font-mono">Active on: Digital Stopwatch lesson.</p>
            </div>
          )}

          <div className="text-[9px] font-mono text-neutral-500 border-t border-neutral-800/80 pt-2 flex justify-between">
            <span>HEX2 _ HEX1 _ HEX0 ACTIVE_LOW</span>
            <span>SIM_TICK: {wavesTick}</span>
          </div>
        </div>
      </div>

      {/* Manual Hardware Controls Section (Sliders and tactile keys) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 mt-2 pt-4 border-t border-neutral-800">
        
        {/* slider switches (DIP switches) */}
        <div className="md:col-span-8 bg-[#181921] p-3 rounded-lg border border-neutral-800/80">
          <span className="text-[9px] font-mono text-neutral-500 block mb-2 tracking-widest">ON-BOARD SLIDER SWITCHES (SW0 - SW7)</span>
          <div className="grid grid-cols-8 gap-1.5">
            {boardInputs.switches.map((val, idx) => {
              const label = swLabels[idx] || "Unused";
              const isUnused = label === "Unused";
              return (
                <div 
                  key={idx} 
                  id={`sw-${idx}`}
                  onClick={() => !isUnused && handleToggleSwitch(idx)}
                  className={`flex flex-col items-center p-2 rounded border transition text-center select-none cursor-pointer ${
                    isUnused ? "opacity-30 border-transparent bg-neutral-950 bg-opacity-20 cursor-not-allowed" : 
                    val ? "bg-green-500/10 border-green-500 text-green-300" : "bg-neutral-900 border-neutral-800 text-neutral-400 hover:border-neutral-700"
                  }`}
                >
                  <span className="text-[9px] font-mono font-bold">SW{idx}</span>
                  <div className="my-1.5 text-neutral-400 transition transform duration-150">
                    {val ? <ToggleRight size={22} className="text-green-500" /> : <ToggleLeft size={22} />}
                  </div>
                  <span className="text-[8px] font-mono truncate max-w-full leading-tight" title={label}>{label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* tactile push keys */}
        <div className="md:col-span-4 bg-[#181921] p-3 rounded-lg border border-neutral-800/80 flex flex-col justify-between">
          <div>
            <span className="text-[9px] font-mono text-neutral-500 block mb-2 tracking-widest">PUSH BUTTON KEYS (KEY0 - KEY3)</span>
            <div className="grid grid-cols-4 gap-2">
              {boardInputs.buttons.map((val, idx) => {
                const label = btnLabels[idx] || "Unused";
                const isUnused = label === "Unused";
                return (
                  <button
                    key={idx}
                    id={`btn-${idx}`}
                    onMouseDown={() => !isUnused && handlePressButton(idx)}
                    disabled={isUnused}
                    className={`flex flex-col items-center justify-center p-2.5 rounded-full border shadow transition duration-75 active:scale-95 ${
                      isUnused ? "opacity-25 border-transparent bg-transparent cursor-not-allowed" :
                      val ? "bg-[#e2b85e] text-black border-yellow-200" : "bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border-neutral-600"
                    }`}
                  >
                    <span className="text-[10px] font-mono font-bold">KEY{idx}</span>
                    <span className="text-[7px] font-mono truncate w-full mt-0.5 text-center px-0.5">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* On-Board Diagnostic Status Bar */}
      <div className="mt-4 pt-3 border-t border-neutral-800/80 flex flex-wrap gap-4 items-center justify-between text-[10px] font-mono text-neutral-400">
        <div className="flex gap-4">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
            <span>SW_VOLTAGE: 3.3V</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
            <span>TEMP: 32.4 °C</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Activity size={12} className="text-zinc-600 animate-pulse" />
          <span className="text-[9px] text-[#e2b85e] font-bold">SYNTHESIS OK &bull; SYSTEM RUNNING</span>
        </div>
      </div>
    </div>
  );
};

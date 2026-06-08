/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Lesson {
  id: string;
  title: string;
  category: "Digital Logic" | "Sequential Design" | "FSM Circuits" | "Hardware Projects";
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  description: string;
  objective: string;
  guideMarkdown: string;
  defaultCode: string;
  expectedOutputs: string;
  simulatorConfig: {
    // Defines what pins are routed to which virtual inputs
    switches: string[]; // names mapped to switch index 0-7
    buttons: string[];  // names mapped to buttons index 0-3
    leds: string[];     // names mapped to led index 0-7
    hasSevenSegment: boolean;
    hasSpecialSimulation: "gates" | "mux" | "traffic" | "stopwatch";
  };
}

export type FPGABoardInputs = {
  switches: boolean[]; // 8 items
  buttons: boolean[];  // 4 items
  clk: boolean;
  rst: boolean;
};

export type FPGABoardOutputs = {
  leds: boolean[];       // 8 items
  rgbLed: string;        // hex/color string (e.g. "red", "green", "off")
  sevenSegmentDigits: string[]; // 4 digits, e.g., ["0", "1", "2", "3"]
  customViewData: any;   // Extra structural values for visual simulation (e.g., Traffic states or Stopwatch cycles)
};

export interface WaveSignal {
  name: string;
  type: "input" | "output" | "internal";
  data: number[]; // binary states (0 or 1) representing value over a sequence of ticks
}

export interface SimulationResult {
  signals: WaveSignal[];
  ticksCount: number;
}

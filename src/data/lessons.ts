import { Lesson } from "../types";

export const lessons: Lesson[] = [
  {
    id: "logic_gates",
    title: "1. Basic Logic Gates & Structural Design",
    category: "Digital Logic",
    difficulty: "Beginner",
    description: "Learn how to use concurrent signal assignments to create logic gates like AND, OR, and XOR on an FPGA.",
    objective: "Map the state of Slider Switches to Output LEDs through basic combinational logic gates.",
    guideMarkdown: `### Introduction to VHDL Logic Gates

In VHDL (VHSIC Hardware Description Language), combinational circuits can be described using **concurrent statements**. Concurrent statements execute in parallel, modeling physical hardware lines continuously connected of copper on an FPGA.

#### Ports & Signals
Every VHDL component starts with an **entity** declaration, which defines the interface pins:
- **Inputs** (\`in std_logic\`): Signals coming from external hardware components like buttons or switches.
- **Outputs** (\`out std_logic\`): Signals driving components like LEDs, active buzzers, or displays.

\`\`\`vhdl
entity logic_gates is
    port (
        sw0  : in  std_logic; -- Slider Switch 0
        sw1  : in  std_logic; -- Slider Switch 1
        led0 : out std_logic; -- AND Gate Output
        led1 : out std_logic; -- OR Gate Output
        led2 : out std_logic  -- XOR Gate Output
    );
end entity;
\`\`\`

#### Design Architecture
The **architecture** describes the internal logic actions. In combinational code, we assign signals directly using the concurrent signal assignment operator (\`<= \`):
- \`and\`: Logic AND (High if BOTH inputs are high)
- \`or\`: Logic OR (High if AT LEAST ONE input is high)
- \`xor\`: Logic XOR (High if ONLY ONE input is high)

\`\`\`vhdl
architecture behavior of logic_gates is
begin
    led0 <= sw0 and sw1; -- AND logic
    led1 <= sw0 or sw1;  -- OR logic
    led2 <= sw0 xor sw1; -- XOR logic
end architecture;
\`\`\`

#### Synthesis Insights
When compiled, structural synthesis tools will map these logical expressions directly to the **Look-Up Tables (LUTs)** located inside the FPGA fabric. A 2-input logical function requires one tiny fraction of an FPGA Logic Element (LE).
`,
    defaultCode: `library ieee;
use ieee.std_logic_1164.all;

entity logic_gates is
    port (
        sw0  : in  std_logic; -- Switch 0 input
        sw1  : in  std_logic; -- Switch 1 input
        led0 : out std_logic; -- AND output (LED 0)
        led1 : out std_logic; -- OR output (LED 1)
        led2 : out std_logic  -- XOR output (LED 2)
    );
end entity logic_gates;

architecture rtl of logic_gates is
begin
    -- TODO: Write the logic gates output assignments
    led0 <= sw0 and sw1;
    led1 <= sw0 or sw1;
    led2 <= sw0 xor sw1;
end architecture rtl;
`,
    expectedOutputs: "led0 <= sw0 AND sw1; led1 <= sw0 OR sw1; led2 <= sw0 XOR sw1;",
    simulatorConfig: {
      switches: ["sw0 (Input A)", "sw1 (Input B)", "Unused", "Unused", "Unused", "Unused", "Unused", "Unused"],
      buttons: ["Unused", "Unused", "Unused", "Unused"],
      leds: ["led0 (A AND B)", "led1 (A OR B)", "led2 (A XOR B)", "Unused", "Unused", "Unused", "Unused", "Unused"],
      hasSevenSegment: false,
      hasSpecialSimulation: "gates"
    }
  },
  {
    id: "multiplexer",
    title: "2. 2-to-1 Multiplexer (Selectable Routing)",
    category: "Digital Logic",
    difficulty: "Beginner",
    description: "Learn how to build routers that pass one of multiple signals through to a single output based on select lines.",
    objective: "Select between sw0 and sw1 using sw2 as the choice control, outputting the result to LED0.",
    guideMarkdown: `### Combinational Routing with Multiplexers

A **Multiplexer (MUX)** is a digital switch that allows multiple inputs to share a single output line. Routing selection is controlled by one or more **select lines**.

On an FPGA, multiplexers are the fundamental building blocks of datapath routing, ALU bus structures, and functional memory trees.

#### Multiplexing with Conditional Assignments
In VHDL, we describe a 2-to-1 multiplexer cleanly using concurrent **conditional signal assignments** (\`when ... else\`):

\`\`\`vhdl
architecture behavior of mux_2to1 is
begin
    -- Assign output 'A' when select is '0', else output 'B'
    y <= input_a when sel = '0' else input_b;
end architecture;
\`\`\`

#### Understanding FPGA Latches
When writing conditional statements or processes, if some paths do not assign a value to an output, the synthesis tool must create **transparent latches** to store the previous output.
- **Latch avoidance**: Always provide an \`else\` clause in conditional assignments to cover all signal states! Unwanted latches degrade timing performance and create glitch vulnerabilities inside FPGAs.

#### Interactive Board Controls
- Pin \`sw0\` maps to \`input_a\`.
- Pin \`sw1\` maps to \`input_b\`.
- Pin \`sw2\` maps to the Selection line \`sel\`.
- Pin \`led0\` shows the single output value routing result.
`,
    defaultCode: `library ieee;
use ieee.std_logic_1164.all;

entity mux_2to1 is
    port (
        input_a  : in  std_logic; -- Select routing A
        input_b  : in  std_logic; -- Select routing B
        sel      : in  std_logic; -- Selection line (Switch 2)
        mux_out  : out std_logic  -- Multiplexed LED output
    );
end entity mux_2to1;

architecture behavior of mux_2to1 is
begin
    -- TODO: Route input_a to mux_out when sel is '0', else route input_b
    mux_out <= input_a when sel = '0' else input_b;
end architecture behavior;
`,
    expectedOutputs: "mux_out <= input_a when sel = '0' else input_b",
    simulatorConfig: {
      switches: ["input_a", "input_b", "sel (Mux Selector)", "Unused", "Unused", "Unused", "Unused", "Unused"],
      buttons: ["Unused", "Unused", "Unused", "Unused"],
      leds: ["mux_out (Routed Output)", "Unused", "Unused", "Unused", "Unused", "Unused", "Unused", "Unused"],
      hasSevenSegment: false,
      hasSpecialSimulation: "mux"
    }
  },
  {
    id: "traffic_light",
    title: "3. Traffic Light Controller (FSM Design)",
    category: "FSM Circuits",
    difficulty: "Intermediate",
    description: "Design a finite state machine (FSM) to regulate safety states at an intersection using clock signals and sequential processes.",
    objective: "Implement a Red-Yellow-Green FSM triggered by clock ticks, with synchronous state advancements.",
    guideMarkdown: `### Finite State Machine (FSM) Design

Sequential systems use memory components (such as Registers or Flip-Flops) to maintain a **current state**. State updates occur synchronously at clock edges.

A **Traffic Light Controller** is a classic state machine consisting of three major states: Red, Green, and Yellow.

#### Structured VHDL State Machines
To implement an FSM in VHDL, designers commonly use a custom **enumerated type** representing the states:

\`\`\`vhdl
type state_type is (state_red, state_green, state_yellow);
signal state_reg, next_state : state_type;
\`\`\`

A standard FSM utilizes the dual-process format:
1. **State Register Process** (Clocked): Registers the current state on a clock transition.
2. **Next State Logic Process** (Combinational): Determines transition behavior based on inputs and state.

#### Flip-Flop Registers via \`rising_edge\`
To build a registered sequential block, we trigger processes exclusively on the clock's transition edge:

\`\`\`vhdl
process(clk, reset)
begin
    if reset = '1' then
        state_reg <= state_red;
    elsif rising_edge(clk) then
        state_reg <= next_state;
    end if;
end process;
\`\`\`

#### Interactive Simulator Mapping
- \`clk\`: Clock signal. Trigger manual clock steps or let the automatic timer drive state registers.
- \`key0\`: System reset (Reset state machine to \`state_red\`).
- Output LEDs \`led0\`, \`led1\`, \`led2\` map to Red, Yellow, and Green lights for Main Road.
- Output LEDs \`led3\`, \`led4\`, \`led5\` map to Red, Yellow, and Green lights for Cross Road.
`,
    defaultCode: `library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity traffic_light is
    port (
        clk        : in  std_logic; -- Master clock
        reset      : in  std_logic; -- Reset (Btn 0)
        main_red   : out std_logic; -- Main road RED
        main_yel   : out std_logic; -- Main road YELLOW
        main_grn   : out std_logic; -- Main road GREEN
        cross_red  : out std_logic; -- Side road RED
        cross_yel  : out std_logic; -- Side road YELLOW
        cross_grn  : out std_logic  -- Side road GREEN
    );
end entity traffic_light;

architecture fsm of traffic_light is
    type state_type is (main_g_cross_r, main_y_cross_r, main_r_cross_g, main_r_cross_y);
    signal current_state, next_state : state_type;
    signal count : unsigned(3 downto 0) := (others => '0');
begin

    -- 1. State Register Process
    process(clk, reset)
    begin
        if reset = '1' then
            current_state <= main_g_cross_r;
            count <= (others => '0');
        elsif rising_edge(clk) then
            if count >= 7 then
                current_state <= next_state;
                count <= (others => '0');
            else
                count <= count + 1;
            end if;
        end if;
    end process;

    -- 2. State Transition Logic
    process(current_state)
    begin
        case current_state is
            when main_g_cross_r =>
                next_state <= main_y_cross_r;
            when main_y_cross_r =>
                next_state <= main_r_cross_g;
            when main_r_cross_g =>
                next_state <= main_r_cross_y;
            when main_r_cross_y =>
                next_state <= main_g_cross_r;
            when others =>
                next_state <= main_g_cross_r;
        end case;
    end process;

    -- 3. Output Assignment Logic
    main_grn  <= '1' when current_state = main_g_cross_r else '0';
    main_yel  <= '1' when current_state = main_y_cross_r else '0';
    main_red  <= '1' when current_state = main_r_cross_g or current_state = main_r_cross_y else '0';
    
    cross_grn <= '1' when current_state = main_r_cross_g else '0';
    cross_yel <= '1' when current_state = main_r_cross_y else '0';
    cross_red <= '1' when current_state = main_g_cross_r or current_state = main_y_cross_r else '0';

end architecture fsm;
`,
    expectedOutputs: "current_state <= next_state;",
    simulatorConfig: {
      switches: ["Unused", "Unused", "Unused", "Unused", "Unused", "Unused", "Unused", "Unused"],
      buttons: ["reset", "Unused", "Unused", "Unused"],
      leds: ["Main Green", "Main Yellow", "Main Red", "Cross Green", "Cross Yellow", "Cross Red", "Unused", "Unused"],
      hasSevenSegment: false,
      hasSpecialSimulation: "traffic"
    }
  },
  {
    id: "stopwatch",
    title: "4. Digital Stopwatch (Cascading Counters & 7-Seg)",
    category: "Hardware Projects",
    difficulty: "Advanced",
    description: "Design a high-precision digital stopwatch with real-time frequency division, clock enable control, and BCD to 7-segment display drivers.",
    objective: "Model binary counter registers tracking fractional seconds and seconds, displaying them on 7-segment panels.",
    guideMarkdown: `### Clock Division and 7-Segment Interfaces

Working with real-world FPGAs introduces two major architecture hurdles:
1. **Clock Frequencies are too high**: Active onboard oscillators run at 50MHz or 100MHz. We must split this high frequency down using counter networks to drive human-readable periods (e.g. 1Hz or 100Hz).
2. **7-Segment Display Drivers**: Individual segment pins (A-G) must be activated based on BCD (Binary Coded Decimal) numbers to represent decimal digits.

#### Clock Frequency Dividers
To down-scale a clock, we accumulate integer ticks up to a division threshold, then trigger a single clock-enable pulse. This maintains synchronous, glitch-free timing:

\`\`\`vhdl
-- 50MHz to 100Hz (Count is 50,000,000 / 100 = 500,000 ticks)
process(clk, reset)
begin
    if reset = '1' then
        divider_count <= 0;
        clk_100hz_en <= '0';
    elsif rising_edge(clk) then
        if divider_count = 499999 then
            divider_count <= 0;
            clk_100hz_en <= '1'; -- Trigger pulse
        else
            divider_count <= divider_count + 1;
            clk_100hz_en <= '0';
        end if;
    end if;
end process;
\`\`\`

#### Stopwatch Cascading States
A running stopwatch accumulates counts step-by-step:
- Fractional seconds roll over at 99 to increment whole Seconds.
- Whole seconds roll over at 59 to increment Minutes.

#### Understanding 7-Segment Displays
An LED segment uses active-low or active-high cathode configurations. An **active-low** 7-segment display shows digital segments when driven to \`'0'\`.
We map a 4-bit binary digit (BCD) into a 7-pin bus (\`a\` to \`g\`) where individual segments represent lines around a box.

#### Sandbox Interactive Details
- \`key0\` - Start / Pause Stopwatch toggle.
- \`key1\` - Reset counter registries.
- Digits are plotted continuously onto the virtual LED panels on the board.
`,
    defaultCode: `library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity digital_stopwatch is
    port (
        clk         : in  std_logic; -- 100Hz master clock in sim
        reset       : in  std_logic; -- Button 1 reset
        start_stop  : in  std_logic; -- Button 0 toggle start/stop
        hex0        : out std_logic_vector(6 downto 0); -- 0.1sec low display
        hex1        : out std_logic_vector(6 downto 0); -- 1.0sec high display
        hex2        : out std_logic_vector(6 downto 0)  -- 10.0sec high display
    );
end entity digital_stopwatch;

architecture rtl of digital_stopwatch is
    signal running     : std_logic := '0';
    signal count_frac  : unsigned(3 downto 0) := (others => '0');
    signal count_sec   : unsigned(3 downto 0) := (others => '0');
    signal count_sec10 : unsigned(3 downto 0) := (others => '0');
    
    -- Helper function to convert binary digit to 7-segment (Active-Low)
    function to_seven_seg(digit : unsigned(3 downto 0)) return std_logic_vector is
    begin
        case to_integer(digit) is
            when 0 => return "1000000"; -- "0"
            when 1 => return "1111001"; -- "1"
            when 2 => return "0100100"; -- "2"
            when 3 => return "0110000"; -- "3"
            when 4 => return "0011001"; -- "4"
            when 5 => return "0010010"; -- "5"
            when 6 => return "0000010"; -- "6"
            when 7 => return "1111000"; -- "7"
            when 8 => return "0000000"; -- "8"
            when 9 => return "0010000"; -- "9"
            when others => return "1111111"; -- Off
        end case;
    end function;
begin

    -- Register running mode on start_stop edge
    process(start_stop, reset)
    begin
        if reset = '1' then
            running <= '0';
        elsif rising_edge(start_stop) then
            running <= not running;
        end if;
    end process;

    -- Counters register
    process(clk, reset)
    begin
        if reset = '1' then
            count_frac <= (others => '0');
            count_sec <= (others => '0');
            count_sec10 <= (others => '0');
        elsif rising_edge(clk) then
            if running = '1' then
                if count_frac = 9 then
                    count_frac <= (others => '0');
                    if count_sec = 9 then
                        count_sec <= (others => '0');
                        if count_sec10 = 5 then
                            count_sec10 <= (others => '0');
                        else
                            count_sec10 <= count_sec10 + 1;
                        end if;
                    else
                        count_sec <= count_sec + 1;
                    end if;
                else
                    count_frac <= count_frac + 1;
                end if;
            end if;
        end if;
    end process;

    -- Drive Active-low displays
    hex0 <= to_seven_seg(count_frac);
    hex1 <= to_seven_seg(count_sec);
    hex2 <= to_seven_seg(count_sec10);

end architecture rtl;
`,
    expectedOutputs: "count_frac <= count_frac + 1;",
    simulatorConfig: {
      switches: ["Unused", "Unused", "Unused", "Unused", "Unused", "Unused", "Unused", "Unused"],
      buttons: ["Start_Stop", "Reset counter", "Unused", "Unused"],
      leds: ["Running status", "Unused", "Unused", "Unused", "Unused", "Unused", "Unused", "Unused"],
      hasSevenSegment: true,
      hasSpecialSimulation: "stopwatch"
    }
  }
];

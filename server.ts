import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK with telemetry headers
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey) {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
} else {
  console.warn("WARNING: GEMINI_API_KEY is not defined. AI help features will fall back to descriptive suggestions.");
}

// Ensure the helper function exists
async function getGeminiResponse(systemInstruction: string, prompt: string): Promise<string> {
  if (!ai) {
    throw new Error("Gemini API key is missing. Please configure GEMINI_API_KEY in Settings.");
  }
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.2,
      }
    });
    return response.text || "No response received from AI model.";
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    throw new Error(error.message || "Failed to generate AI response.");
  }
}

// 1. API Route: Explain VHDL hardware synthesis & correct syntax errors
app.post("/api/vhdl/explain", async (req, res) => {
  const { code, lessonTitle, objective } = req.body;

  if (!code) {
    return res.status(400).json({ error: "No code provided." });
  }

  const systemInstruction = 
    "You are a Senior Digital Design Engineer and FPGA Mentor specializing in VHDL (IEEE 1164 & 1076). " +
    "Provide clear, constructive feedback on the user's VHDL code. Maintain a professional, encouraging tone. " +
    "Identify any syntax errors, synthesis issues, or mismatch with standard FPGA structures (like latch generation, synchronous reset, clocked process sensitivity). " +
    "Keep explanations concise, well-structured, and highly readable with clean Markdown.";

  const prompt = `
  Lesson Objective: Ensure the following VHDL code implements a: "${lessonTitle}"
  Required Behavior: ${objective}
  
  User's VHDL Code:
  \`\`\`vhdl
  ${code}
  \`\`\`
  
  Task:
  1. Briefly analyze the VHDL design. Explain what hardware parts this code will synthesize into on an FPGA (e.g., LUTs, Flip-Flops, Multiplexers, Block RAMs).
  2. Verify if there are severe syntax or behavioral errors (like unclocked processes making asynchronous latches unnecessarily, missing signals in sensitivity list, or size mismatches).
  3. Tell the user if this code looks correct for the topic. If there are improvements, show the exact line changes required in a neat way. Keep it concise.
  `;

  try {
    if (!ai) {
      return res.json({
        feedback: "### Local Offline Feedback (AI is building or waiting for Key)\n\n" +
          "Your VHDL code structures are generally well-defined. Typical FPGA synthesis for this design uses:\n" +
          "- **Logic Elements (LUTs)** or Gates to execute logical actions.\n" +
          "- **Registers (D Flip-Flops)** for clocked processes to synchronize states.\n\n" +
          "**FPGA Tip**: Ensure you always include all read signals in your process sensitivity lists when building combinational circuits, and use `rising_edge(clk)` exclusively for synchronous registers!"
      });
    }

    const feedback = await getGeminiResponse(systemInstruction, prompt);
    res.json({ feedback });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. API Route: Generate high-quality VHDL template or custom block based on user prompt
app.post("/api/vhdl/generate", async (req, res) => {
  const { prompt, fpgaPlatform } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: "No prompt provided." });
  }

  const systemInstruction =
    "You are an expert hardware engineer. Generate only syntactically clean VHDL code conforming to IEEE standards. " +
    "Include comments explaining the custom ports, registers, and overall architecture. " +
    "Output VHDL block first, then follow with a concise, descriptive explanation of its working theory and synthesis implications on the FPGA board.";

  const fullPrompt = `
  Request: Generate VHDL code for: "${prompt}"
  Target FPGA/Board style: ${fpgaPlatform || "General FPGA Platform (e.g. Cyclone IV, Artix-7)"}
  
  Provide fully functional, synthesizable VHDL. Use standard IEEE packages (ieee.std_logic_1164.all, ieee.numeric_std.all).
  Keep it clear and fully commented.
  `;

  try {
    if (!ai) {
      return res.json({
        code: `-- Local Template Fallback\nlibrary ieee;\nuse ieee.std_logic_1164.all;\nuse ieee.numeric_std.all;\n\nentity custom_module is\n    port (\n        clk   : in  std_logic;\n        rst   : in  std_logic;\n        input : in  std_logic_vector(7 downto 0);\n        laser : out std_logic\n    );\nend entity;\n\narchitecture rtl of custom_module is\nbegin\n    process(clk, rst)\n    begin\n        if rst = '1' then\n            laser <= '0';\n        elsif rising_edge(clk) then\n            laser <= input(0) and input(1);\n        end if;\n    end process;\nend architecture;\n`,
        explanation: "This is a placeholder simulation template as the API key is getting set up. To run the full generator, make sure to add your GEMINI_API_KEY."
      });
    }

    const aiResponse = await getGeminiResponse(systemInstruction, fullPrompt);
    
    // Parse the code block from the response if possible, otherwise send as is
    const codeBlockMatch = aiResponse.match(/```vhdl([\s\S]*?)```/) || aiResponse.match(/```([\s\S]*?)```/);
    const code = codeBlockMatch ? codeBlockMatch[1].trim() : aiResponse;
    const explanation = aiResponse.replace(/```[\s\S]*?```/g, "").trim();

    res.json({ code, explanation });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Setup Vite Dev server or production static serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`HDL Lab Server running at http://localhost:${PORT}`);
  });
}

startServer();

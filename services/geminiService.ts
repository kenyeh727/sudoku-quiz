import { GoogleGenAI, Type, Schema } from "@google/genai";
import { TriviaData, WordScrambleData, ChatMessage, BookConfig, PuzzleType, CoverData } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MODEL_NAME = 'gemini-3-flash-preview';

/**
 * Chat with the Editor AI to extract book configuration.
 */
export const chatWithEditor = async (history: ChatMessage[], newMessage: string): Promise<{ reply: string, config?: BookConfig }> => {
  try {
    // Limit history to last 6 messages to prevent context contamination and token overuse
    const recentHistory = history.slice(-6);
    const historyText = recentHistory.map(h => `${h.role}: ${h.text}`).join('\n');
    
    const prompt = `
      Current conversation:
      ${historyText}
      user: ${newMessage}

      You are an expert Puzzle Book Editor AI. Your goal is to help the user create a custom puzzle book.
      
      RULES:
      1.  **Extract Configuration**:
          -   **Topic**: Main theme (e.g. "Cats"). Max 10 words.
          -   **Count**: Number of pages. Default 10. Max 20.
          -   **Types**: MUST be one or more of: ["WORD_SEARCH", "TRIVIA", "WORD_SCRAMBLE", "SUDOKU"]. DO NOT use any other values.
          -   **Difficulty**: "Easy", "Medium", "Hard".

      2.  **Output**:
          -   Return STRICT JSON.
          -   "reply" field: Max 50 words. Be concise and helpful.
          -   "types" array: strictly allowed enums only.
          -   Do NOT include any other fields or verbose text.

      Output JSON Schema:
      {
        "reply": "string",
        "ready": boolean,
        "config": {
           "topic": "string",
           "count": number,
           "types": ["WORD_SEARCH", "TRIVIA", "WORD_SCRAMBLE", "SUDOKU"],
           "difficulty": "Easy" | "Medium" | "Hard"
        }
      }
    `;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        maxOutputTokens: 2048, // Limit tokens to prevent massive hallucinations
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING },
            ready: { type: Type.BOOLEAN },
            config: {
              type: Type.OBJECT,
              properties: {
                topic: { type: Type.STRING },
                count: { type: Type.INTEGER },
                types: { 
                  type: Type.ARRAY, 
                  items: { 
                    type: Type.STRING,
                    enum: ["WORD_SEARCH", "TRIVIA", "WORD_SCRAMBLE", "SUDOKU"]
                  } 
                },
                difficulty: { 
                  type: Type.STRING,
                  enum: ["Easy", "Medium", "Hard"]
                }
              }
            }
          },
          required: ["reply", "ready"]
        }
      }
    });

    let text = response.text;
    if (!text) throw new Error("No response from AI");
    
    // Robust sanitization
    text = text.trim();
    text = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '');
    text = text.replace(/```\s*$/, '');

    let data;
    try {
        data = JSON.parse(text);
    } catch (e) {
        console.error("JSON Parse Error:", e);
        // If parsing fails, return a safe fallback instead of crashing
        return { 
            reply: "I'm having a bit of trouble connecting to the layout engine. Could you please state your book topic and preferences again?", 
            config: undefined 
        };
    }
    
    // Validate and Map Config
    let config: BookConfig | undefined;
    if (data.ready && data.config) {
      // Sanitize types to ensure no invalid enums slipped through
      const validTypes = [PuzzleType.WORD_SEARCH, PuzzleType.TRIVIA, PuzzleType.WORD_SCRAMBLE, PuzzleType.SUDOKU];
      const sanitizedTypes = (data.config.types || [])
        .map((t: string) => {
           const upper = t.toUpperCase();
           if (upper === 'WORD_SEARCH') return PuzzleType.WORD_SEARCH;
           if (upper === 'TRIVIA') return PuzzleType.TRIVIA;
           if (upper === 'WORD_SCRAMBLE') return PuzzleType.WORD_SCRAMBLE;
           if (upper === 'SUDOKU') return PuzzleType.SUDOKU;
           return null;
        })
        .filter((t: any) => t !== null);

      config = {
        topic: data.config.topic || "Puzzle Book",
        count: Math.min(Math.max(data.config.count || 10, 1), 20),
        difficulty: data.config.difficulty || 'Medium',
        types: sanitizedTypes.length > 0 ? sanitizedTypes : [PuzzleType.WORD_SEARCH]
      };
    }

    return { reply: data.reply, config };

  } catch (error) {
    console.error("Chat Error:", error);
    return { reply: "I'm having trouble connecting to the editorial server. Could you repeat that?", config: undefined };
  }
};

/**
 * Generates Title, Subtitle, and Description for the book cover.
 */
export const generateCoverInfo = async (topic: string): Promise<CoverData> => {
  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Generate catchy book cover details for a puzzle book about "${topic}".`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "Main title, short and punchy" },
            subtitle: { type: Type.STRING, description: "Engaging subtitle" },
            author: { type: Type.STRING, description: "A creative pen name relevant to the topic or generic like 'PuzzleForge AI'" },
            description: { type: Type.STRING, description: "Short back-cover style blurb (max 30 words)" }
          }
        }
      }
    });
    
    const text = response.text;
    if (!text) throw new Error("No response");
    const json = JSON.parse(text);
    return {
      ...json,
      theme: topic
    };
  } catch (error) {
    return {
      title: `${topic.toUpperCase()} PUZZLES`,
      subtitle: "The Ultimate Activity Book",
      author: "PuzzleForge",
      description: "Enjoy hours of fun with this custom generated puzzle book.",
      theme: topic
    };
  }
};

/**
 * Generates a list of words for Word Search based on a niche topic.
 */
export const generateWordList = async (topic: string, count: number = 15): Promise<string[]> => {
  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Generate a list of ${count} single words related to the niche topic: "${topic}". 
      Words should be uppercase, between 3 and 12 letters long. No spaces or special characters.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            words: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          }
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from Gemini");
    
    const data = JSON.parse(text);
    return data.words.map((w: string) => w.toUpperCase());
  } catch (error) {
    console.error("Gemini Word List Error:", error);
    return ["ERROR", "RETRY", "LATER"];
  }
};

/**
 * Generates Trivia questions for a niche topic.
 */
export const generateTrivia = async (topic: string, count: number = 5): Promise<TriviaData> => {
  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Generate ${count} multiple choice trivia questions about "${topic}".`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  options: { 
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "Array of 4 possible answers"
                  },
                  correctAnswerIndex: { type: Type.INTEGER, description: "Index (0-3) of the correct answer" }
                },
                required: ["question", "options", "correctAnswerIndex"]
              }
            }
          }
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response");
    const json = JSON.parse(text);

    return {
      theme: topic,
      questions: json.questions
    };

  } catch (error) {
    console.error("Trivia Gen Error:", error);
    return { theme: topic, questions: [] };
  }
};

/**
 * Generates Word Scramble data.
 */
export const generateWordScramble = async (topic: string, count: number = 10): Promise<WordScrambleData> => {
  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Generate ${count} words related to "${topic}". Return the original word and a scrambled version of it.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            pairs: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  original: { type: Type.STRING },
                  scrambled: { type: Type.STRING }
                }
              }
            }
          }
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response");
    const json = JSON.parse(text);

    return {
      theme: topic,
      pairs: json.pairs.map((p: any) => ({
        original: p.original.toUpperCase(),
        scrambled: p.scrambled.toUpperCase()
      }))
    };
  } catch (error) {
    console.error("Scramble Gen Error:", error);
    return { theme: topic, pairs: [] };
  }
};
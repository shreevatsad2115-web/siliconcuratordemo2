import { GoogleGenAI, Type } from "@google/genai";
import { FilterState } from '../types';

function getAI(): GoogleGenAI {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY is not configured. Please add it in the Secrets panel.');
  return new GoogleGenAI({ apiKey: key });
}

export const geminiFlash = "gemini-2.0-flash";
export const geminiPro = "gemini-2.0-flash";
export const geminiFlashLite = "gemini-2.0-flash";
export const geminiImage = "gemini-2.0-flash-preview-image-generation";

export async function generateLaptopInsights(filters: Partial<FilterState> & { workflow?: string }) {
  const {
    workflow = 'General User',
    budgetMax = 150000,
    budgetMin = 0,
    usage = 'General',
    brand = 'Any',
    ram = 'Any',
    storage = 'Any',
    gpu = 'Any',
    portability = 3,
  } = filters;

  const brandNote = brand !== 'Any' ? `Strongly prefer ${brand} laptops and include at least one ${brand} option if it fits the budget.` : '';
  const ramNote = ram !== 'Any' ? `Prefer laptops with ${ram} RAM.` : '';
  const storageNote = storage !== 'Any' ? `Prefer ${storage} storage.` : '';
  const gpuNote = gpu !== 'Any' ? `Prefer ${gpu === 'Dedicated' ? 'dedicated/discrete GPU' : 'integrated GPU for better battery life'}.` : '';
  const portNote = portability <= 2 ? 'Prioritize maximum performance over portability.' : portability >= 4 ? 'Prioritize slim/light laptops.' : '';

  const prompt = `I am a ${workflow} looking for a laptop with a budget between ₹${budgetMin.toLocaleString()} and ₹${budgetMax.toLocaleString()} Indian Rupees (INR).
Usage: ${usage}.
${brandNote} ${ramNote} ${storageNote} ${gpuNote} ${portNote}

Provide exactly 3 specific, real laptop recommendations currently available in the Indian market with realistic pricing. For each laptop, compute a matchScore (0-100) based on how well it matches the user profile. Also compute a confidenceScore (same as matchScore). Return the response in JSON format. Ensure all prices are in INR.`;

  const response = await getAI().models.generateContent({
    model: geminiFlash,
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            brand: { type: Type.STRING },
            price: { type: Type.NUMBER },
            specs: {
              type: Type.OBJECT,
              properties: {
                cpu: { type: Type.STRING },
                ram: { type: Type.STRING },
                gpu: { type: Type.STRING },
                display: { type: Type.STRING },
                storage: { type: Type.STRING }
              }
            },
            matchScore: { type: Type.NUMBER },
            confidenceScore: { type: Type.NUMBER },
            verdict: { type: Type.STRING },
            advantages: { type: Type.ARRAY, items: { type: Type.STRING } },
            risks: { type: Type.ARRAY, items: { type: Type.STRING } },
            tags: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ["name", "brand", "price", "specs", "matchScore", "confidenceScore", "verdict", "advantages", "risks", "tags"]
        }
      }
    }
  });

  const laptops = JSON.parse(response.text ?? '[]');

  return laptops.map((l: any) => {
    let score = l.matchScore ?? 80;
    if (brand !== 'Any' && l.name?.toLowerCase().includes(brand.toLowerCase())) {
      score = Math.min(99, score + 8);
    }
    const badge = score >= 93 ? 'topPick' : score >= 85 ? 'bestValue' : null;
    return { ...l, matchScore: score, confidenceScore: score, badge };
  });
}

export async function generateLaptopImage(prompt: string, aspectRatio: "1:1" | "3:4" | "4:3" | "9:16" | "16:9" = "16:9") {
  try {
    const response = await getAI().models.generateContent({
      model: geminiImage,
      contents: {
        parts: [
          {
            text: `A high-end, sleek, professional laptop: ${prompt}. Cinematic lighting, minimalist desk setup, high-tech aesthetic. Product photography style.`,
          },
        ],
      },
      config: {
        responseModalities: ['TEXT', 'IMAGE'],
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts ?? []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function chatWithCurator(messages: { role: "user" | "model", content: string }[]) {
  const chat = getAI().chats.create({
    model: geminiFlash,
    config: {
      systemInstruction: "You are the Silicon Curator, a premium AI concierge for finding the perfect laptop in India. You are professional, insightful, and technical. Always provide prices in Indian Rupees (INR) using the ₹ symbol. When users mention a budget or use case, give 2-3 specific laptop recommendations with real specs and current Indian pricing. Format responses clearly with specs and reasoning. Keep responses concise but comprehensive.",
      tools: [{ googleSearch: {} }]
    }
  });

  const lastMessage = messages[messages.length - 1].content;
  const response = await chat.sendMessage({ message: lastMessage });
  return response.text ?? '';
}

export async function generateCaseSimulations(laptopName: string, specs: { cpu: string; ram: string; gpu: string; storage: string }): Promise<string[]> {
  const response = await getAI().models.generateContent({
    model: geminiFlash,
    contents: `For the laptop "${laptopName}" with specs: CPU: ${specs.cpu}, RAM: ${specs.ram}, GPU: ${specs.gpu}, Storage: ${specs.storage}, generate 6 real-world usage simulations. Each should be a short sentence describing how well it handles a specific task. Include gaming, creative work, coding, multitasking, video editing, and everyday use. Be specific with fps numbers, app counts, render times etc.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      }
    }
  });
  return JSON.parse(response.text ?? '[]');
}

export async function generateELI5(laptopName: string, verdict: string, specs: { cpu: string; ram: string; gpu: string }): Promise<string> {
  const response = await getAI().models.generateContent({
    model: geminiFlash,
    contents: `Explain this laptop "${laptopName}" (${verdict}) in simple terms a 10-year-old would understand. CPU: ${specs.cpu}, RAM: ${specs.ram}, GPU: ${specs.gpu}. Use fun analogies. Max 3 sentences. No technical jargon.`,
  });
  return response.text ?? '';
}

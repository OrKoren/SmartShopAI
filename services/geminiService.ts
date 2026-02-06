
import { GoogleGenAI, Type } from "@google/genai";
import { ParsedItemsResponse } from "../types";

export const parseGroceryInput = async (input: string): Promise<ParsedItemsResponse> => {
  // Fix: Initialize GoogleGenAI using process.env.API_KEY directly inside the function
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Parse this grocery list input into structured JSON. Input: "${input}"`,
    config: {
      systemInstruction: `You are a grocery assistant. Extract product names, quantities, and general categories from the user input. Output ONLY valid JSON in Hebrew. If no quantity is specified, use "1".`,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                quantity: { type: Type.STRING },
                category: { type: Type.STRING }
              },
              required: ["name", "quantity", "category"]
            }
          }
        },
        required: ["items"]
      }
    }
  });

  // Fix: Access response.text as a property
  return JSON.parse(response.text || '{"items": []}');
};

export const searchItemPrices = async (itemName: string) => {
  // Fix: Initialize GoogleGenAI using process.env.API_KEY directly inside the function
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Find the current price of "${itemName}" in major Israeli supermarkets (Shufersal, Rami Levy, Victory, Yohananof). Return the findings in Hebrew.`,
    config: {
      tools: [{ googleSearch: {} }]
    }
  });

  // Fix: Correctly extract search grounding chunks and website URLs
  const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  return {
    text: response.text,
    sources: groundingChunks.map((chunk: any) => ({
      title: chunk.web?.title || "מקור מידע",
      uri: chunk.web?.uri
    })).filter((s: any) => s.uri)
  };
};

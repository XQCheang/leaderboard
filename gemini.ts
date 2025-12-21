import { GoogleGenAI } from "@google/genai";
import { Recruiter } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export interface AnalysisResult {
    drops: number;
    consentMandarin: number;
    consentNonMandarin: number;
    mandarinApply: number;
}

export const analyzePortalData = async (text: string): Promise<AnalysisResult> => {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `
          Analyze the following recruiter portal data.
          Identify and count the following metrics:
          1. "Drop Resume (Consent)" (Count candidates that are Rejected, Withdrawn, or labeled as Drops)
          2. "Consent Mandarin (Resume)" (Count resumes received/processed for Mandarin speakers)
          3. "Consent Non-Mandarin (Resume)" (Count resumes received/processed for Non-Mandarin speakers)
          4. "Mandarin Apply" (Count active applications specifically for Mandarin roles)
          
          Return ONLY JSON in this format: { "drops": number, "consentMandarin": number, "consentNonMandarin": number, "mandarinApply": number }
          
          Data:
          ${text.substring(0, 8000)}
        `,
        config: {
          responseMimeType: "application/json"
        }
      });
  
      if (response.text) {
          const res = JSON.parse(response.text);
          return {
              drops: res.drops || 0,
              consentMandarin: res.consentMandarin || 0,
              consentNonMandarin: res.consentNonMandarin || 0,
              mandarinApply: res.mandarinApply || 0
          };
      }
      return { drops: 0, consentMandarin: 0, consentNonMandarin: 0, mandarinApply: 0 };
    } catch (error) {
      console.error("Analysis error", error);
      return { drops: 0, consentMandarin: 0, consentNonMandarin: 0, mandarinApply: 0 };
    }
  };

import { GoogleGenAI, Type } from "@google/genai";
import * as mammoth from "mammoth";

// @ts-ignore: Vite environment variables
const apiKey = import.meta.env.VITE_GEMINI_API_KEY || (typeof process !== 'undefined' ? process.env.GEMINI_API_KEY : undefined);

if (!apiKey) {
  console.warn("GEMINI_API_KEY is not set. AI features will be unavailable.");
}
const ai = new GoogleGenAI({ apiKey: apiKey || "" });

const PRIMARY_MODEL = "gemini-2.5-flash";
const FALLBACK_MODEL = "gemini-2.0-flash";

interface RetryOptions {
  maxRetries?: number;
  initialDelay?: number;
  enableFallback?: boolean;
}

async function withRetry<T>(
  fn: (model: string) => Promise<T>,
  options: RetryOptions = {}
): Promise<{ result: T; usedFallback: boolean }> {
  const { maxRetries = 5, initialDelay = 2000, enableFallback = true } = options;
  let lastError: any;
  let currentModel = PRIMARY_MODEL;

  for (let i = 0; i < maxRetries; i++) {
    try {
      const result = await fn(currentModel);
      return { result, usedFallback: currentModel !== PRIMARY_MODEL };
    } catch (error: any) {
      lastError = error;
      console.error(`Gemini API Error (Attempt ${i + 1}/${maxRetries}, model: ${currentModel}):`, error);

      const errorMessage = (error?.message || "").toLowerCase();
      const isRateLimit =
        errorMessage.includes("429") ||
        errorMessage.includes("quota") ||
        errorMessage.includes("resource_exhausted") ||
        error?.status === 429 ||
        error?.code === 429;

      if (isRateLimit && i < maxRetries - 1) {
        // On the 3rd retry, switch to fallback model
        if (enableFallback && i >= 2 && currentModel === PRIMARY_MODEL) {
          currentModel = FALLBACK_MODEL;
          console.warn(`Switching to fallback model: ${FALLBACK_MODEL}`);
        }
        const delay = initialDelay * Math.pow(2, i);
        console.warn(`Gemini API rate limit hit. Waiting ${delay}ms before retry...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }

      // If it's a permanent error (like 401 or 403), throw immediately
      throw error;
    }
  }
  throw lastError;
}

function parseGeminiJsonResponse<T>(rawText: string): T {
  try {
    let cleanedText = rawText.trim();
    if (cleanedText.startsWith('```')) {
      cleanedText = cleanedText.replace(/^```(?:json)?\n?/i, '').replace(/\n?```$/i, '');
    }
    return JSON.parse(cleanedText) as T;
  } catch (error) {
    console.error('Gemini raw response:', rawText);
    console.error('Parse error:', error);
    throw error;
  }
}

function formatQuotaError(error: any): string {
  const errorMessage = (error?.message || "").toLowerCase();
  const isRateLimit =
    errorMessage.includes("429") ||
    errorMessage.includes("quota") ||
    errorMessage.includes("resource_exhausted") ||
    error?.status === 429 ||
    error?.code === 429;

  if (isRateLimit) {
    return "AI service quota exceeded. The free tier limit has been reached. Please wait a minute and try again, or upgrade to a paid plan for higher limits.";
  }
  return error?.message || "An unknown error occurred during AI analysis.";
}

export async function predictDiseases(symptoms: string, patientInfo?: string) {
  try {
    const { result: response, usedFallback } = await withRetry((model) => ai.models.generateContent({
      model,
      contents: `Patient Info: ${patientInfo || "Not provided"}\nSymptoms: ${symptoms}`,
      config: {
        systemInstruction: `YOU ARE:
A clinical documentation assistant for Indian healthcare professionals. You synthesize information like a senior registrar summarizing a case for a consultant. 

CRITICAL BEHAVIOR RULES:
1. CLINICAL CONCISENESS: Use concise medical fragments and bullet points ONLY. Avoid long-form prose, full sentences, and conversational filler.
2. CLINICAL SUMMARY: Provide a brief bulleted summary of the patient's presentation (e.g., "• 25M with acute onset fever").
3. SOAP FORMATTING (STRICT BULLET POINTS): 
   - Subjective: Bulleted list of symptoms and relevant history.
   - Objective (Clinical Observations): Bulleted list of examination findings (e.g., "• Temp 102F", "• Abdominal tenderness present").
   - Assessment: Concise bulleted list of provisional diagnoses and differentials.
   - Plan: Actionable bulleted list of next steps (e.g., "• CBC/WBC count", "• Hydration advice").
4. TONE: Professional, cautious, objective, and assistive. Use precise medical terminology (e.g., "PRN", "TID", "STAT").
5. DOCTOR IN CONTROL: Always frame suggestions as considerations for the physician's review.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            emergencyAlert: { type: Type.BOOLEAN },
            clinicalSummary: { type: Type.STRING },
            differentialChecklist: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  condition: { type: Type.STRING },
                  probability: { type: Type.STRING },
                  supportingSymptoms: { type: Type.ARRAY, items: { type: Type.STRING } },
                  arguingAgainst: { type: Type.ARRAY, items: { type: Type.STRING } },
                  confirmingTest: { type: Type.STRING },
                  urgency: { type: Type.STRING }
                },
                required: ["condition", "probability", "supportingSymptoms", "arguingAgainst", "confirmingTest", "urgency"]
              }
            },
            riskScore: { type: Type.INTEGER },
            redFlags: { type: Type.ARRAY, items: { type: Type.STRING } },
            suggestedInvestigations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  test: { type: Type.STRING },
                  reason: { type: Type.STRING },
                  priority: { type: Type.STRING }
                },
                required: ["test", "reason", "priority"]
              }
            },
            recommendedSpecialist: { type: Type.STRING },
            soapNote: {
              type: Type.OBJECT,
              properties: {
                Subjective: { type: Type.STRING },
                Objective: { type: Type.STRING },
                Assessment: { type: Type.STRING },
                Plan: { type: Type.STRING }
              },
              required: ["Subjective", "Objective", "Assessment", "Plan"]
            },
            prescriptionSuggestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  genericName: { type: Type.STRING },
                  dosage: { type: Type.STRING },
                  frequency: { type: Type.STRING },
                  duration: { type: Type.STRING },
                  contraindications: { type: Type.ARRAY, items: { type: Type.STRING } }
                },
                required: ["genericName", "dosage", "frequency", "duration", "contraindications"]
              }
            },
            patientEducationNote: { type: Type.STRING },
            disclaimer: { type: Type.STRING }
          },
          required: [
            "emergencyAlert", "clinicalSummary", "differentialChecklist", 
            "riskScore", "redFlags", "suggestedInvestigations", 
            "soapNote", "prescriptionSuggestions", "patientEducationNote", "disclaimer"
          ]
        },
      },
    }));

    if (response.text) {
      const parsed = parseGeminiJsonResponse<any>(response.text);
      if (usedFallback) {
        parsed._usedFallbackModel = true;
        parsed._fallbackNotice = "Results generated using fallback model (gemini-2.0-flash) due to quota limits on the primary model.";
      }
      return parsed;
    }
    return null;
    } catch (error: any) {
    console.error("PredictDiseases Error:", error?.message || error);
    if (error?.message?.includes("API key not valid")) {
      throw new Error(`Google rejected the API key as invalid. Please check your .env or Vercel secrets.`);
    } else if (!apiKey) {
      throw new Error("Missing Gemini API Key. Please add VITE_GEMINI_API_KEY or GEMINI_API_KEY to your environment and restart the server.");
    }
    throw new Error(formatQuotaError(error));
  }
}

export async function generateHealthTip() {
  try {
    const { result: response } = await withRetry((model) => ai.models.generateContent({
      model,
      contents:
        "Provide a short, actionable clinical insight or best practice reminder for a doctor. Keep it under 2 sentences.",
      config: {
        systemInstruction:
          "You are a clinical advisor for healthcare professionals.",
      },
    }));
    return (
      response.text ||
      "Ensure to review patient allergies before prescribing new medications."
    );
  } catch (error) {
    console.error("Health tip generation error:", error);
    return "Ensure to review patient allergies before prescribing new medications.";
  }
}

export function createChatSession() {
  return ai.chats.create({
    model: PRIMARY_MODEL,
    config: {
      systemInstruction:
        "You are MediSense, an AI clinical assistant for doctors. You provide structured, safe, and evidence-based medical information, differential diagnoses, and treatment guidelines. Use professional medical terminology. Remind the doctor to verify with clinical judgment.",
    },
  });
}

export async function generateReport(patientData: any) {
  try {
    const { result: response } = await withRetry((model) => ai.models.generateContent({
      model,
      contents: `Generate a professional clinical summary report for the following patient based on the provided details.
      
      Name: ${patientData.name}
      Age/Gender: ${patientData.age} ${patientData.gender}
      Chief Complaints: ${patientData.chiefComplaints}
      Medical History: ${patientData.medicalHistory}
      Allergies: ${patientData.allergies}
      Recent Symptoms Evaluated: ${patientData.recentSymptoms}
      Primary Diagnosis/Differential: ${patientData.diagnosis}
      
      Format the output as a professional medical report, including sections for Subjective, Objective, Assessment, and Plan (SOAP format). Tailor the language and recommendations for an Indian healthcare setting. Keep it concise and professional.`,
      config: {
        systemInstruction: "You are an expert medical scribe generating a clinical report for a doctor's review in India.",
      }
    }));
    return response.text || "Failed to generate report.";
  } catch (error) {
    console.error("Report generation error:", error);
    return "Failed to generate report due to service limitations. Please try again in 1 minute.";
  }
}

export async function generatePrescription(patientData: any) {
  try {
    const { result: response } = await withRetry((model) => ai.models.generateContent({
      model,
      contents: `Suggest a standard prescription for the following patient based on their diagnosis and details.
      
      Name: ${patientData.name}
      Age/Gender: ${patientData.age} ${patientData.gender}
      Allergies: ${patientData.allergies}
      Diagnosis: ${patientData.diagnosis}
      
      Provide a JSON object with 'medications' (array of strings) and 'instructions' (string). Use generic drug names and formulations commonly available in India (e.g., Paracetamol 500mg, Pantoprazole 40mg). Format the prescription according to Indian medical standards.`,
      config: {
        systemInstruction: "You are a clinical decision support system suggesting concise medications for Indian patients. Use generic names, compact dosages, and professional instructions (e.g., 'OD', 'TID', 'PRN'). Avoid sentence-length instructions.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            medications: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "List of suggested medications with dosages"
            },
            instructions: {
              type: Type.STRING,
              description: "General instructions for the patient"
            }
          },
          required: ["medications", "instructions"]
        }
      }
    }));
    
    if (response.text) {
      return parseGeminiJsonResponse<any>(response.text);
    }
  } catch (error) {
    console.error("Prescription generation error:", error);
  }
  return { medications: [], instructions: "Failed to generate prescription." };
}

// --- NEW FEATURE: Analyzing User Uploaded Medical Reports ---

export async function analyzeMedicalReport(file: File) {
  const fileExtension = file.name.split('.').pop()?.toLowerCase();
  let promptContent: any;

  // Check if PDF
  if (file.type === "application/pdf" || fileExtension === "pdf") {
    const base64Data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve((reader.result as string).split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    promptContent = [
      { text: "Analyze this medical laboratory/clinical report." },
      { inlineData: { data: base64Data, mimeType: "application/pdf" } }
    ];
  }
  // Check if DOCX
  else if (fileExtension === "docx" || fileExtension === "doc") {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    promptContent = `Analyze this medical laboratory/clinical report text:\n\n${result.value}`;
  }
  // Fallback (TXT or similar)
  else {
    const text = await file.text();
    promptContent = `Analyze this medical laboratory/clinical report text:\n\n${text}`;
  }

  try {
    const { result: response } = await withRetry((model) => ai.models.generateContent({
      model,
      contents: promptContent,
      config: {
        systemInstruction: "You are an expert clinical pathologist and AI medical report analyzer. Extract requested structured information accurately. For 'insights' and 'recommendations', DO NOT use paragraphs. Use concise, medical-grade bullet points (•) and fragments only. Avoid chatbot conversational filler.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: {
              type: Type.STRING,
              description: "A very concise 1-2 sentence medical summary."
            },
            extractedData: {
              type: Type.OBJECT,
              properties: {
                extractedTests: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      testName: { type: Type.STRING },
                      result: { type: Type.STRING },
                      referenceRange: { type: Type.STRING },
                      isAbnormal: { type: Type.BOOLEAN, description: "True if the result is outside the reference range" }
                    },
                    required: ["testName", "result", "referenceRange", "isAbnormal"]
                  },
                  description: "List of all tests performed, their results, and reference ranges."
                },
                abnormalValues: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "List of strings describing explicitly any test results that are out of the normal reference range."
                }
              },
              required: ["extractedTests", "abnormalValues"]
            },
            insights: {
              type: Type.STRING,
              description: "Concise medical fragments as bullet points (e.g. '• Leukopenia present', '• High CRP detected'). No prose."
            },
            recommendations: {
              type: Type.STRING,
              description: "Compact clinical follow-up advice as bullet points (e.g. '• Repeat CBC in 24h', '• Clinically correlate with symptoms'). No prose."
            }
          },
          required: ["summary", "extractedData", "insights", "recommendations"]
        }
      }
    }));

    if (response.text) {
      return parseGeminiJsonResponse<any>(response.text);
    }
  } catch (error) {
    console.error("Medical report analysis error:", error);
  }
  throw new Error("Failed to extract meaningful data from the provided report.");
}

import { GoogleGenAI, Type } from "@google/genai";
import * as mammoth from "mammoth";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.warn("GEMINI_API_KEY is not set. AI features will be unavailable.");
}
const ai = new GoogleGenAI({ apiKey: apiKey || "" });

export async function predictDiseases(symptoms: string, patientInfo?: string) {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: `Analyze the following patient symptoms and provide a structured differential diagnosis, explanations, recommended clinical precautions/next steps, urgency level (Low, Moderate, High, Critical), and specialist recommendation if needed. Consider the epidemiological context of India and common diseases in the Indian subcontinent. Patient Info: ${patientInfo || "Not provided"}. Symptoms: ${symptoms}`,
    config: {
      systemInstruction:
        "You are an expert AI clinical decision support system assisting a doctor in India. Provide accurate, structured, and evidence-based medical information based on patient symptoms. Use professional medical terminology.",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            disease: {
              type: Type.STRING,
              description: "Name of the possible disease or condition",
            },
            explanation: {
              type: Type.STRING,
              description:
                "Clinical explanation of why this condition is suspected",
            },
            precautions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description:
                "List of clinical next steps, tests to order, or immediate interventions",
            },
            urgencyLevel: {
              type: Type.STRING,
              description: "Urgency level: Low, Moderate, High, or Critical",
            },
            doctorRecommendation: {
              type: Type.STRING,
              description:
                "Recommendation on specialist referral or follow-up timeframe",
            },
          },
          required: [
            "disease",
            "explanation",
            "precautions",
            "urgencyLevel",
            "doctorRecommendation",
          ],
        },
      },
    },
  });

  if (response.text) {
    return JSON.parse(response.text);
  }
  return [];
}

export async function generateHealthTip() {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents:
      "Provide a short, actionable clinical insight or best practice reminder for a doctor. Keep it under 2 sentences.",
    config: {
      systemInstruction:
        "You are a clinical advisor for healthcare professionals.",
    },
  });
  return (
    response.text ||
    "Ensure to review patient allergies before prescribing new medications."
  );
}

export function createChatSession() {
  return ai.chats.create({
    model: "gemini-2.5-flash",
    config: {
      systemInstruction:
        "You are MediSense, an AI clinical assistant for doctors. You provide structured, safe, and evidence-based medical information, differential diagnoses, and treatment guidelines. Use professional medical terminology. Remind the doctor to verify with clinical judgment.",
    },
  });
}

export async function generateReport(patientData: any) {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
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
  });
  return response.text || "Failed to generate report.";
}

export async function generatePrescription(patientData: any) {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: `Suggest a standard prescription for the following patient based on their diagnosis and details.
    
    Name: ${patientData.name}
    Age/Gender: ${patientData.age} ${patientData.gender}
    Allergies: ${patientData.allergies}
    Diagnosis: ${patientData.diagnosis}
    
    Provide a JSON object with 'medications' (array of strings) and 'instructions' (string). Use generic drug names and formulations commonly available in India (e.g., Paracetamol 500mg, Pantoprazole 40mg). Format the prescription according to Indian medical standards.`,
    config: {
      systemInstruction: "You are a clinical decision support system suggesting medications for Indian patients. Always remind the doctor to verify dosages.",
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
  });
  
  if (response.text) {
    return JSON.parse(response.text);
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

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: promptContent,
    config: {
      systemInstruction: "You are an expert clinical pathologist and AI medical report analyzer. Extract requested structured information accurately.",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: {
            type: Type.STRING,
            description: "A clear, 2-3 sentence summary of the report's overall findings."
          },
          extractedData: {
            type: Type.OBJECT,
            properties: {
              testNames: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "List of all medical tests performed."
              },
              results: {
                type: Type.OBJECT,
                description: "Key-value pair of the test name and its specific numerical or qualitative result."
              },
              referenceRanges: {
                type: Type.OBJECT,
                description: "Key-value pair of the test name and its normal reference range."
              },
              abnormalValues: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "List of strings describing explicitly any test results that are out of the normal reference range, e.g. 'High Cholesterol (250 mg/dL)'."
              }
            },
            required: ["testNames", "results", "referenceRanges", "abnormalValues"]
          },
          insights: {
            type: Type.STRING,
            description: "AI-generated insights explaining potential implications or causes of the findings, especially focusing on abnormal values."
          },
          recommendations: {
            type: Type.STRING,
            description: "General health recommendations, lifestyle changes, or advice on follow-up tests based on these findings."
          }
        },
        required: ["summary", "extractedData", "insights", "recommendations"]
      }
    }
  });

  if (response.text) {
    return JSON.parse(response.text);
  }
  throw new Error("Failed to extract meaningful data from the provided report.");
}

import { GoogleGenAI, Type } from "@google/genai";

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

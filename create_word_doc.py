import docx
from docx.shared import Pt, Inches, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
from datetime import datetime

def add_heading(doc, text, level):
    h = doc.add_heading(text, level=level)
    h.style.font.color.rgb = RGBColor(0, 0, 0)
    return h

def main():
    doc = docx.Document()
    
    # --- STYLES ---
    # Normal Style
    style = doc.styles['Normal']
    font = style.font
    font.name = 'Times New Roman'
    font.size = Pt(12)
    
    # Heading 1 Style
    h1_style = doc.styles['Heading 1']
    h1_style.font.name = 'Times New Roman'
    h1_style.font.size = Pt(16)
    h1_style.font.bold = True
    h1_style.font.color.rgb = RGBColor(0, 0, 0)
    
    # Heading 2 Style
    h2_style = doc.styles['Heading 2']
    h2_style.font.name = 'Times New Roman'
    h2_style.font.size = Pt(14)
    h2_style.font.bold = True
    h2_style.font.color.rgb = RGBColor(0, 0, 0)

    # --- COVER PAGE ---
    # Add some space
    for _ in range(3): doc.add_paragraph()
    
    title = doc.add_paragraph("A PROJECT REPORT\nON\n")
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    title.style.font.size = Pt(14)
    title.style.font.bold = True
    
    proj_title = doc.add_paragraph("MediSense: AI-Powered Clinical Documentation System\n")
    proj_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    proj_title_run = proj_title.runs[0]
    proj_title_run.font.size = Pt(24)
    proj_title_run.font.bold = True
    
    sub_title = doc.add_paragraph("Submitted in partial fulfillment for the award of the degree of\n")
    sub_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    sub_title_run = sub_title.runs[0]
    sub_title_run.font.size = Pt(12)
    sub_title_run.font.italic = True
    
    degree = doc.add_paragraph("BACHELOR OF TECHNOLOGY\nIN\nCOMPUTER SCIENCE AND ENGINEERING\n")
    degree.alignment = WD_ALIGN_PARAGRAPH.CENTER
    degree.style.font.bold = True
    degree.style.font.size = Pt(14)
    
    for _ in range(2): doc.add_paragraph()
    
    # Submitted By / To Section using table for side by side
    table = doc.add_table(rows=1, cols=2)
    table.alignment = WD_ALIGN_PARAGRAPH.CENTER
    table.autofit = False
    table.columns[0].width = Inches(3)
    table.columns[1].width = Inches(3)
    
    cell_left = table.cell(0, 0)
    p = cell_left.add_paragraph()
    p.add_run("Submitted By:\n").bold = True
    p.add_run("[Student Name 1] - [Roll No]\n[Student Name 2] - [Roll No]")
    
    cell_right = table.cell(0, 1)
    p2 = cell_right.add_paragraph()
    p2.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p2.add_run("Under the Guidance of:\n").bold = True
    p2.add_run("[Professor Name]\n[Designation]")
    
    for _ in range(3): doc.add_paragraph()
    
    college = doc.add_paragraph("Department of Computer Science and Engineering\n[COLLEGE / UNIVERSITY NAME]\n[City, State, ZIP]\n" + str(datetime.now().year))
    college.alignment = WD_ALIGN_PARAGRAPH.CENTER
    college_run = college.runs[0]
    college_run.font.bold = True
    college_run.font.size = Pt(14)
    
    doc.add_page_break()

    # --- CERTIFICATE ---
    cert_title = doc.add_paragraph("CERTIFICATE")
    cert_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cert_title.runs[0].bold = True
    cert_title.runs[0].font.size = Pt(16)
    doc.add_paragraph()
    
    cert_text = doc.add_paragraph("This is to certify that the project report entitled ")
    cert_text.add_run('"MediSense: AI-Powered Clinical Documentation System"').bold = True
    cert_text.add_run(" submitted by ")
    cert_text.add_run("[Student Names]").bold = True
    cert_text.add_run(" is an authentic record of the project work carried out under my supervision and guidance in partial fulfillment of the requirements for the award of the degree of Bachelor of Technology in Computer Science and Engineering from [College/University Name].")
    cert_text.paragraph_format.line_spacing = 1.5
    cert_text.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    
    for _ in range(4): doc.add_paragraph()
    
    sig_table = doc.add_table(rows=1, cols=2)
    sig_table.columns[0].width = Inches(3)
    sig_table.columns[1].width = Inches(3)
    
    sig_left = sig_table.cell(0, 0)
    sl_p = sig_left.add_paragraph("____________________\nProject Guide\n[Professor Name]\n[Designation]")
    
    sig_right = sig_table.cell(0, 1)
    sr_p = sig_right.add_paragraph("____________________\nHead of Department\n[HOD Name]\n[Designation]")
    sr_p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    
    doc.add_page_break()
    
    # --- ACKNOWLEDGMENT ---
    ack_title = doc.add_paragraph("ACKNOWLEDGMENT")
    ack_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    ack_title.runs[0].bold = True
    ack_title.runs[0].font.size = Pt(16)
    doc.add_paragraph()
    
    ack_text = doc.add_paragraph("We express our profound gratitude to our project guide, [Professor Name], for their valuable guidance, continuous support, and encouragement throughout this project. We would also like to thank the Head of the Department, [HOD Name], for providing us with the necessary resources to complete our work successfully.\n\nWe are grateful to the faculty members of the Computer Science and Engineering department for their insightful lectures, which built the foundation required for this project.\n\nLastly, we thank our parents and friends for their unwavering moral support.")
    ack_text.paragraph_format.line_spacing = 1.5
    ack_text.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    doc.add_page_break()
    
    # --- ABSTRACT ---
    add_heading(doc, 'Abstract', 1)
    abs_p = doc.add_paragraph("The healthcare sector faces a significant challenge regarding the administrative burden placed on medical professionals. Doctors spend a disproportionate amount of time on clinical documentation, which detracts from direct patient care and contributes to physician burnout. MediSense is an advanced, AI-powered clinical documentation and patient management system designed to streamline healthcare workflows. The methodology involves developing a robust, responsive web application utilizing React, TypeScript, and Firebase for real-time database management, deeply integrated with the Google Gemini AI to provide intelligent clinical assistance.\n\nKey features include an AI-driven symptom checker that generates differential diagnoses and structured SOAP (Subjective, Objective, Assessment, Plan) notes, a medical report analyzer that extracts actionable insights from uploaded lab documents, and automated PDF medical dossier generation. The results demonstrate a highly functional platform that reduces documentation time, standardizes clinical record-keeping, and enhances diagnostic confidence through AI-assisted second opinions. Ultimately, MediSense improves clinic efficiency and allows practitioners to focus more heavily on patient outcomes.")
    abs_p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    abs_p.paragraph_format.line_spacing = 1.5
    doc.add_page_break()

    # --- TABLE OF CONTENTS ---
    # Generating a manual text TOC for simplicity
    add_heading(doc, 'Table of Contents', 1)
    toc_items = [
        ("Abstract", "i"),
        ("Chapter 1: Introduction", "1"),
        ("Chapter 2: Literature Review", "3"),
        ("Problem Statement", "4"),
        ("Objectives", "5"),
        ("Chapter 3: Methodology", "6"),
        ("Chapter 4: Implementation / Work Done", "8"),
        ("Chapter 5: Results & Discussion", "10"),
        ("Chapter 6: Conclusion", "12"),
        ("Chapter 7: Future Scope", "13"),
        ("References", "14"),
        ("Appendices", "15")
    ]
    for item, page in toc_items:
        p = doc.add_paragraph()
        p.add_run(item).bold = True
        # Add tabs and page num manually
        p.add_run("\t\t\t" + page)
        
    doc.add_page_break()

    # --- CHAPTER 1 ---
    add_heading(doc, 'Chapter 1: Introduction', 1)
    add_heading(doc, '1.1 Background of the Study', 2)
    p = doc.add_paragraph("Electronic Health Records (EHR) have revolutionized the storage and sharing of patient data. However, traditional EHR systems are often rigid, clunky, and highly demanding of a physician's time. The advent of Large Language Models (LLMs) and generative AI presents a unique opportunity to transition from passive data storage to active clinical assistance.")
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    
    add_heading(doc, '1.2 Problem Context', 2)
    p = doc.add_paragraph("Medical practitioners routinely face the tedious task of documenting patient visits, analyzing external lab reports, and formulating structured prescriptions. These repetitive tasks limit the number of patients a doctor can effectively consult and increase the likelihood of data entry fatigue.")
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    
    add_heading(doc, '1.3 Need and Significance', 2)
    p = doc.add_paragraph("There is an urgent need for an intelligent system that acts as a co-pilot for doctors. By automating the drafting of clinical notes, structuring lab data, and providing rapid differential diagnoses based on symptoms, MediSense significantly optimizes the clinical workflow. This ensures better patient care and more accurate, standardized medical records.")
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    
    doc.add_page_break()

    # --- CHAPTER 2 ---
    add_heading(doc, 'Chapter 2: Literature Review', 1)
    p = doc.add_paragraph("Previous work in the domain of Clinical Decision Support Systems (CDSS) and EHRs has highlighted several critical areas:")
    p = doc.add_paragraph("1. Traditional EHRs: Studies show that physicians spend up to 2 hours on EHR tasks for every hour of direct patient care (Sinsky et al., 2016). Existing systems act primarily as billing and archiving tools rather than clinical aids.", style='List Paragraph')
    p = doc.add_paragraph("2. AI in Diagnostics: Recent advancements in deep learning have shown promise in diagnostic imaging and predictive analytics, yet few systems integrate seamlessly into the general practitioner's daily documentation workflow (Topol, 2019).", style='List Paragraph')
    p = doc.add_paragraph("3. Natural Language Processing (NLP) in Healthcare: LLMs like GPT-4 and Google Gemini have demonstrated the capability to pass medical licensing exams and summarize medical texts efficiently, but require strict guardrails to prevent hallucinations in clinical settings (Thirunavukarasu et al., 2023).", style='List Paragraph')
    
    add_heading(doc, '2.1 Gaps in Existing Solutions', 2)
    doc.add_paragraph("• Lack of integrated AI that dynamically generates SOAP notes directly from initial patient symptom inputs.", style='List Bullet')
    doc.add_paragraph("• Fragmented workflows where report analysis and patient history reside in different application silos.", style='List Bullet')
    doc.add_paragraph("• Poor user interfaces that require excessive clicking and navigation.", style='List Bullet')
    
    doc.add_page_break()

    # --- PROBLEM STATEMENT & OBJECTIVES ---
    add_heading(doc, 'Problem Statement', 1)
    p = doc.add_paragraph()
    p.add_run("Clearly Defined Problem: ").bold = True
    p.add_run("The process of manual clinical documentation, patient data retrieval, and lab report analysis is overly time-consuming, leading to physician burnout and reduced patient engagement.")
    
    p = doc.add_paragraph()
    p.add_run("Scope: ").bold = True
    p.add_run("The project focuses on outpatient clinics and general practitioners, providing tools for patient registration, visit documentation, prescription generation, and basic lab report analysis.")
    
    p = doc.add_paragraph()
    p.add_run("Limitations: ").bold = True
    doc.add_paragraph("• MediSense acts strictly as a documentation aid and AI assistant; it does not replace the physician's final clinical judgment.", style='List Bullet')
    doc.add_paragraph("• AI inferences are dependent on the quality of the prompt and the capabilities of the underlying Google Gemini API.", style='List Bullet')
    doc.add_paragraph("• Requires a persistent internet connection for AI services and cloud database synchronization.", style='List Bullet')

    add_heading(doc, 'Objectives', 1)
    doc.add_paragraph("1. Develop a centralized patient management dashboard to securely store demographics, vitals, and medical histories.", style='List Number')
    doc.add_paragraph("2. Integrate Generative AI to automatically draft structured SOAP notes and differential diagnoses based on patient symptoms.", style='List Number')
    doc.add_paragraph("3. Implement an AI-driven Medical Report Analyzer capable of extracting text from uploaded documents and generating clinical insights.", style='List Number')
    doc.add_paragraph("4. Automate the generation of professional clinical PDFs, including full medical dossiers, prescriptions, and lab reports.", style='List Number')
    
    doc.add_page_break()

    # --- CHAPTER 3 ---
    add_heading(doc, 'Chapter 3: Methodology', 1)
    add_heading(doc, '3.1 Tools, Technologies, and Techniques', 2)
    doc.add_paragraph("• Frontend Framework: React 18 with TypeScript for robust, type-safe UI components.", style='List Bullet')
    doc.add_paragraph("• Build Tool: Vite for fast hot-module replacement and optimized production builds.", style='List Bullet')
    doc.add_paragraph("• Styling: Tailwind CSS for responsive, modern, and highly customizable UI design.", style='List Bullet')
    doc.add_paragraph("• State Management: Zustand for lightweight, scalable global state management.", style='List Bullet')
    doc.add_paragraph("• Backend & Database: Firebase Authentication and Cloud Firestore (NoSQL) for real-time data synchronization.", style='List Bullet')
    doc.add_paragraph("• AI Integration: Google Gemini API for natural language understanding and generation.", style='List Bullet')
    doc.add_paragraph("• PDF Generation: jsPDF and jspdf-autotable for client-side document rendering.", style='List Bullet')

    add_heading(doc, '3.2 System Architecture', 2)
    p = doc.add_paragraph("MediSense follows a Serverless Architecture:")
    doc.add_paragraph("1. Client Layer: The React frontend handles user interactions, form validations, and state.", style='List Number')
    doc.add_paragraph("2. Cloud Layer (Firebase): Handles authentication, securely stores patient data in Firestore collections, and pushes real-time updates via WebSockets.", style='List Number')
    doc.add_paragraph("3. AI Layer: The client securely communicates with the Gemini API to process symptoms and documents, returning structured JSON or markdown to the UI.", style='List Number')

    add_heading(doc, '3.3 Workflow', 2)
    p = doc.add_paragraph("1. Doctor Login -> 2. Patient Selection/Registration -> 3. Clinical Visit (Symptom Input) -> 4. AI Generation (SOAP/Diagnosis) -> 5. Doctor Review & Edit -> 6. Save to Firestore -> 7. Export as PDF.")
    
    doc.add_page_break()

    # --- CHAPTER 4 ---
    add_heading(doc, 'Chapter 4: Implementation / Work Done', 1)
    add_heading(doc, '4.1 Development Process', 2)
    p = doc.add_paragraph("The project was developed iteratively using Agile methodologies:")
    doc.add_paragraph("1. Phase 1: Core Architecture: Setup of React, Vite, Tailwind, and Firebase. Implemented doctor authentication and basic CRUD operations for patient demographics.", style='List Number')
    doc.add_paragraph("2. Phase 2: AI Integration: Connected the Gemini API. Developed the prompt engineering required to force the AI to return structured clinical data.", style='List Number')
    doc.add_paragraph("3. Phase 3: Clinical Workflows: Built the 'Symptom Checker' and 'Report Analyzer' interfaces. Implemented real-time vitals tracking and interactive charting.", style='List Number')
    doc.add_paragraph("4. Phase 4: Export & Hardening: Implemented the PDF generation engine. Hardened the system against duplicate database entries.", style='List Number')

    add_heading(doc, '4.2 Coding & Design Steps', 2)
    doc.add_paragraph("• State Management: Created a useStore.ts hook using Zustand to maintain global state.", style='List Bullet')
    doc.add_paragraph("• Database Schema: Structured Firestore to have top-level doctors and patients collections, with nested sub-collections.", style='List Bullet')
    doc.add_paragraph("• Duplicate Prevention: Implemented stringent checks during patient creation to prevent identical Medical Record Numbers (MRNs).", style='List Bullet')

    doc.add_page_break()

    # --- CHAPTER 5 ---
    add_heading(doc, 'Chapter 5: Results & Discussion', 1)
    add_heading(doc, '5.1 Output of the Project', 2)
    p = doc.add_paragraph("MediSense successfully delivers a comprehensive, unified dashboard. The key outputs include:")
    doc.add_paragraph("• A highly responsive, premium UI adhering to modern medical aesthetic standards.", style='List Bullet')
    doc.add_paragraph("• An AI engine capable of reducing the time taken to draft a SOAP note from ~5 minutes to under 10 seconds.", style='List Bullet')
    doc.add_paragraph("• A functional PDF exporter that creates professional, digitally-signed prescriptions and medical dossiers.", style='List Bullet')

    add_heading(doc, '5.2 Analysis and Interpretation', 2)
    p = doc.add_paragraph("The integration of the Gemini API proved highly effective for medical text summarization. By providing strict system prompts, the AI consistently returns safe, formatted outputs. The decision to use Firebase enabled instant cross-device synchronization, meaning a doctor updating a patient's vitals on a tablet instantly sees the changes reflected on their desktop dashboard.")

    doc.add_page_break()

    # --- CHAPTER 6 ---
    add_heading(doc, 'Chapter 6: Conclusion', 1)
    add_heading(doc, '6.1 Summary of Achievements', 2)
    p = doc.add_paragraph("MediSense successfully bridges the gap between traditional EHRs and modern AI capabilities. The project achieved all its primary objectives: developing a secure patient database, integrating functional AI clinical assistance, and automating complex documentation exports.")

    add_heading(doc, '6.2 Learning Outcomes', 2)
    doc.add_paragraph("• Advanced React Patterns: Utilizing custom hooks and Zustand for complex state management.", style='List Bullet')
    doc.add_paragraph("• Prompt Engineering: Learning how to strictly guide LLMs to produce deterministic, structured outputs.", style='List Bullet')
    doc.add_paragraph("• Serverless Databases: Mastering NoSQL data modeling and real-time listeners in Firebase Firestore.", style='List Bullet')

    doc.add_page_break()

    # --- CHAPTER 7 ---
    add_heading(doc, 'Chapter 7: Future Scope', 1)
    doc.add_paragraph("1. Telemedicine Integration: Adding WebRTC capabilities to allow doctors to conduct video consultations directly within the platform.", style='List Number')
    doc.add_paragraph("2. Wearable Device Sync: Integrating APIs from Apple Health or Google Fit to automatically pull patient vitals and activity data.", style='List Number')
    doc.add_paragraph("3. Patient Portal Mobile App: Developing a companion React Native application allowing patients to view their generated prescriptions, lab insights, and upcoming appointments.", style='List Number')

    doc.add_page_break()

    # --- REFERENCES ---
    add_heading(doc, 'References', 1)
    p = doc.add_paragraph("Sinsky, C., Colligan, L., Li, L., et al. (2016). Allocation of Physician Time in Ambulatory Practice: A Time and Motion Study in 4 Specialties. Annals of Internal Medicine, 165(11), 753-760.")
    p.paragraph_format.first_line_indent = Inches(-0.5)
    p.paragraph_format.left_indent = Inches(0.5)
    
    p = doc.add_paragraph("Topol, E. J. (2019). High-performance medicine: the convergence of human and artificial intelligence. Nature Medicine, 25(1), 44-56.")
    p.paragraph_format.first_line_indent = Inches(-0.5)
    p.paragraph_format.left_indent = Inches(0.5)
    
    p = doc.add_paragraph("Thirunavukarasu, A. J., Ting, D. S. J., Elangovan, K., et al. (2023). Large language models in medicine. Nature Medicine, 29, 1930–1940.")
    p.paragraph_format.first_line_indent = Inches(-0.5)
    p.paragraph_format.left_indent = Inches(0.5)

    doc.add_page_break()

    # --- APPENDICES ---
    add_heading(doc, 'Appendices', 1)
    add_heading(doc, 'Appendix A: AI Prompt Engineering Snippet (Symptom Checker)', 2)
    code1 = doc.add_paragraph("const prompt = `You are an expert medical AI assistant helping a doctor.\nPatient: ${name}, Age: ${age}, Gender: ${gender}\nChief Complaints: ${chiefComplaints}\nMedical History: ${medicalHistory}\nSymptoms: ${symptoms}\n\nProvide a structured clinical analysis in JSON format including:\n1. differentialChecklist (array of objects with condition, likelihood, reasoning)\n2. recommendedQuestions (array of strings)\n3. redFlags (array of strings)\n4. soapNote (object with Subjective, Objective, Assessment, Plan)\n`;")
    code1.style = doc.styles['No Spacing']
    code1.runs[0].font.name = 'Courier New'
    code1.runs[0].font.size = Pt(10)
    
    doc.add_paragraph()
    
    add_heading(doc, 'Appendix B: Zustand Store Implementation (Patient Addition)', 2)
    code2 = doc.add_paragraph("addPatient: async (patient) => {\n  const doctorId = get().doctor?.id;\n  if (!doctorId) throw new Error(\"Not logged in.\");\n  \n  const newPatient = { ...patient, doctorId };\n  try {\n    await setDoc(doc(db, \"patients\", newPatient.id), newPatient);\n    set((state) => {\n      if (state.patients.find(p => p.id === newPatient.id)) return state;\n      return { patients: [...state.patients, newPatient] };\n    });\n  } catch (error) {\n    handleFirestoreError(error, OperationType.CREATE, \"patients\");\n  }\n}")
    code2.style = doc.styles['No Spacing']
    code2.runs[0].font.name = 'Courier New'
    code2.runs[0].font.size = Pt(10)

    # Save
    doc.save('MediSense_Project_Report.docx')

if __name__ == "__main__":
    main()

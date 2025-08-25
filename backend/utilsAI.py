import os
import json
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
from vertexai.generative_models import GenerativeModel
import vertexai
from google.oauth2 import service_account
import google.generativeai as genai
from langdetect import detect

# Load environment variables
load_dotenv()
CLIENT_FILE_ENV = os.getenv("CLIENT_FILE")
GOOGLE_PROJECT_ID = os.getenv("GOOGLE_PROJECT_ID")
client_file_json = json.loads(CLIENT_FILE_ENV)

credentials = service_account.Credentials.from_service_account_info(client_file_json)
genai.configure(credentials=credentials)
vertexai.init(project=GOOGLE_PROJECT_ID, location="europe-west1", credentials=credentials)

global_gemini_model = GenerativeModel("gemini-2.5-flash")

def detect_language(text):
    try:
        return detect(text)
    except:
        return "en"

def _extract_response_text(response):
    try:
        if hasattr(response, "candidates") and response.candidates:
            for candidate in response.candidates:
                if hasattr(candidate, "content") and hasattr(candidate.content, "parts"):
                    for part in candidate.content.parts:
                        if hasattr(part, "text"):
                            return part.text.strip()
        return "Response not available"
    except Exception as e:
        return f"Error during extraction: {str(e)}"

def analyze_conversation_context(conversation_text):
    lang = detect_language(conversation_text)
    prompt = f"""
Tu es une IA experte en analyse de conversations WhatsApp. Analyse la discussion ci-dessous et propose des actions pertinentes selon le contexte.

Langue : {lang.upper()}

## Étapes :
1. Analyse des participants, du thème, des intentions
2. Propose 3 à 5 actions pertinentes (résumé, contrat, tâches, etc.)
3. Si le contexte est flou, pose UNE question de clarification

Réponds en JSON avec :
- "analysis" (type, participants, thème)
- "recommended_actions"
- "clarification_question" ou null

Texte à analyser :
{conversation_text[:4000]}

Réponds en : {lang.upper()}
"""
    try:
        response = global_gemini_model.generate_content(prompt)
        result_text = _extract_response_text(response)
        try:
            return json.loads(result_text)
        except:
            return {
                "analysis": {"detected_type": "unknown", "main_theme": "N/A"},
                "recommended_actions": [{"action": "conversation_summary", "label": "Résumé", "justification": "Toujours utile"}],
                "raw_response": result_text
            }
    except Exception as e:
        return {"error": f"Error during analysis: {str(e)}"}

def generate_summary(conversation_text, summary_type="general"):
    lang = detect_language(conversation_text)
    summary_prompts = {
        "general": {
            "fr": "Fais un résumé structuré en 10 points max de cette conversation WhatsApp.",
            "en": "Summarize this WhatsApp chat in a structured bullet point list (max 10 points)."
        },
        "meeting": {
            "fr": "Fais un compte rendu de réunion : décisions, actions, prochaines étapes.",
            "en": "Meeting summary: decisions, actions, and next steps."
        },
        "commercial": {
            "fr": "Résumé commercial : services, prix, accord.",
            "en": "Commercial summary: services, pricing, agreements."
        },
        "planning": {
            "fr": "Résumé de planification : dates, lieux, responsabilités.",
            "en": "Planning summary: dates, locations, responsibilities."
        }
    }

    prompt = summary_prompts.get(summary_type, summary_prompts["general"]).get(lang, summary_prompts["general"]["en"])

    full_prompt = f"""
{prompt}

Conversation :
{conversation_text[:4000]}

Format : liste de points clairs
Langue de la réponse : {lang.upper()}
"""
    try:
        response = global_gemini_model.generate_content(full_prompt)
        return _extract_response_text(response)
    except Exception as e:
        return f"Error generating summary: {str(e)}"

def generate_contract(conversation_text, contract_type):
    lang = detect_language(conversation_text)
    contract_prompts = {
        "sales": {
            "fr": "Génère un contrat de vente court, clair et structuré en français.",
            "en": "Generate a short, clear sales agreement in English."
        },
        "collaboration": {
            "fr": "Génère un accord de collaboration concis et professionnel.",
            "en": "Generate a collaboration agreement."
        },
        "service": {
            "fr": "Génère un contrat de service basé sur la discussion.",
            "en": "Generate a service agreement based on the chat."
        }
    }

    prompt = contract_prompts.get(contract_type, contract_prompts["sales"]).get(lang, contract_prompts["sales"]["en"])

    full_prompt = f"""
{prompt}

Conversation :
{conversation_text[:4000]}

Instructions :
- Format concis (1 page max)
- Sections claires : parties, objets, conditions
- Réponds en : {lang.upper()}
"""
    try:
        response = global_gemini_model.generate_content(full_prompt)
        return _extract_response_text(response)
    except Exception as e:
        return f"Error generating contract: {str(e)}"

def filter_by_date(conversation_text, date_range):
    lang = detect_language(conversation_text)
    prompt = f"""
Extract and organize messages from this WhatsApp conversation within the specified date range: {date_range}

Conversation:
{conversation_text[:4000]}

Instructions:
- Identify messages within the date range
- Maintain chronological order
- Include sender names and timestamps
- If no messages found in range, clearly state this

Respond in: {lang.upper()}

Response format:
- Date range: [specified range]
- Messages found: [number]
- Extracted messages: [chronological list]
"""
    try:
        response = global_gemini_model.generate_content(prompt)
        return _extract_response_text(response)
    except Exception as e:
        return f"Error filtering by date: {str(e)}"

def answer_question(conversation_text, question, context_history=None):
    lang = detect_language(conversation_text)
    context = ""
    if context_history:
        context = f"Previous message context:\n{context_history}\n\n"

    prompt = f"""
You are an AI assistant analyzing WhatsApp conversations.

{context}

WhatsApp conversation to analyze:
{conversation_text[:4000]}

User question: {question}

Instructions:
- Answer precisely based on conversation content
- If information is not in the conversation, state clearly
- Quote relevant excerpts if necessary
- Stay factual and objective

Respond in: {lang.upper()}

Answer:
"""
    try:
        response = global_gemini_model.generate_content(prompt)
        return _extract_response_text(response)
    except Exception as e:
        return f"Error generating answer: {str(e)}"

def generate_task_list(conversation_text):
    lang = detect_language(conversation_text)
    prompt = f"""
Extract all tasks, action items, and to-do items mentioned in this WhatsApp conversation.

Conversation:
{conversation_text[:4000]}

Instructions:
- Identify explicit and implicit tasks
- Assign tasks to specific people when mentioned
- Include deadlines if specified
- Organize by priority if evident
- Format as a clear task list

Respond in: {lang.upper()}

Task List Format:
- Task: [description]
- Assigned to: [person/role]
- Deadline: [if mentioned]
- Priority: [if evident]
"""
    try:
        response = global_gemini_model.generate_content(prompt)
        return _extract_response_text(response)
    except Exception as e:
        return f"Error generating task list: {str(e)}"

def analyze_sentiment(conversation_text):
    lang = detect_language(conversation_text)
    prompt = f"""
Analyze the sentiment and emotional tone of this WhatsApp conversation.

Conversation:
{conversation_text[:4000]}

Provide analysis including:
- Overall sentiment (positive/negative/neutral)
- Emotional progression throughout conversation
- Key emotional moments or turning points
- Relationship dynamics between participants
- Potential areas of concern or tension

Respond in: {lang.upper()}

Sentiment Analysis:
"""
    try:
        response = global_gemini_model.generate_content(prompt)
        return _extract_response_text(response)
    except Exception as e:
        return f"Error analyzing sentiment: {str(e)}"

def generate_expense_report(conversation_text):
    lang = detect_language(conversation_text)
    prompt = f"""
Extract all financial information, expenses, and monetary transactions mentioned in this WhatsApp conversation.

Conversation:
{conversation_text[:4000]}

Create an expense report including:
- All amounts mentioned with currency
- Purpose/description of each expense
- Who paid or is responsible
- Dates if mentioned
- Total amounts if calculable

Respond in: {lang.upper()}

Expense Report:
"""
    try:
        response = global_gemini_model.generate_content(prompt)
        return _extract_response_text(response)
    except Exception as e:
        return f"Error generating expense report: {str(e)}"

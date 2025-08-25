from flask import Blueprint, request, jsonify
from time import sleep
import urllib.parse
import os

from utilsAI import (
    analyze_conversation_context,
    generate_summary,
    filter_by_date,
    answer_question,
    generate_contract,
    generate_task_list,
    analyze_sentiment,
    generate_expense_report,
)

# Variables d'environnement
GOOGLE_CLIENT_ID = "1057981729709-o3u1o8jpfl8nplph7oll2q6grki2a0ig.apps.googleusercontent.com"
REDIRECT_URI = "http://localhost:3000/"

def service_blueprint(mongo_client=None):  # mongo_client kept for future use
    blueprint = Blueprint("gcp", __name__)

    # === ANALYSE FICHIER WHATSAPP ===
    @blueprint.route("/analyze-whatsapp", methods=["POST"])
    def analyze_whatsapp_file_upload():
        if "file" not in request.files:
            return jsonify({"error": "No file provided"}), 400

        file = request.files["file"]
        try:
            file_content = file.read().decode("utf-8")
            analysis_result = analyze_conversation_context(file_content)
            return jsonify(analysis_result)
        except Exception as e:
            return jsonify({"error": f"Error processing WhatsApp file: {str(e)}"}), 500

    # === ANALYSE DIRECTE TEXTE CONVERSATION ===
    @blueprint.route("/analyze-conversation-context", methods=["POST"])
    def analyze_conversation_context_route():
        data = request.get_json()
        conversation_text = data.get("conversation_text")

        if not conversation_text:
            return jsonify({"error": "No conversation text provided"}), 400

        try:
            analysis_result = analyze_conversation_context(conversation_text)
            return jsonify(analysis_result)
        except Exception as e:
            return jsonify({"error": f"Analysis error: {str(e)}"}), 500

    # === TRAITEMENT ACTION ===
    @blueprint.route("/process-action", methods=["POST"])
    def process_action_route():
        data = request.get_json()
        conversation_text = data.get("conversation_text")
        action = data.get("action")
        parameters = data.get("parameters", {})

        if not conversation_text or not action:
            return jsonify({"error": "Conversation text and action are required"}), 400

        try:
            result = None

            if action == "conversation_summary":
                summary_type = parameters.get("type", "general")
                result = generate_summary(conversation_text, summary_type)

            elif action == "date_filter":
                date_range = parameters.get("date_range")
                if not date_range:
                    return jsonify({"error": "Date range required for filtering"}), 400
                result = filter_by_date(conversation_text, date_range)

            elif action == "ask_question":
                question = parameters.get("question")
                context_history = parameters.get("context_history")
                if not question:
                    return jsonify({"error": "Question required"}), 400
                result = answer_question(conversation_text, question, context_history)

            elif action == "sales_contract":
                result = generate_contract(conversation_text, "sales")

            elif action == "collaboration_agreement":
                result = generate_contract(conversation_text, "collaboration")

            elif action == "service_agreement":
                result = generate_contract(conversation_text, "service")

            elif action == "task_list":
                result = generate_task_list(conversation_text)

            elif action == "sentiment_analysis":
                result = analyze_sentiment(conversation_text)

            elif action == "expense_report":
                result = generate_expense_report(conversation_text)

            elif action == "meeting_summary":
                result = generate_summary(conversation_text, "meeting")

            else:
                return jsonify({"error": f"Unknown action: {action}"}), 400

            return jsonify({
                "action": action,
                "result": result,
                "parameters": parameters
            })

        except Exception as e:
            return jsonify({"error": f"Error processing action {action}: {str(e)}"}), 500

    # === CLARIFY CONTEXT ===
    @blueprint.route("/clarify-context", methods=["POST"])
    def clarify_context_route():
        data = request.get_json()
        conversation_text = data.get("conversation_text")
        clarification_answer = data.get("clarification_answer")
        original_analysis = data.get("original_analysis", {})

        if not conversation_text or not clarification_answer:
            return jsonify({"error": "Conversation text and clarification answer are required"}), 400

        try:
            enhanced_prompt = f"""
            Sur la base de cette clarification : \"{clarification_answer}\"

            Réanalyse cette conversation WhatsApp avec ce contexte ajouté et propose des actions mises à jour.

            Confiance initiale : {original_analysis.get('analysis', {}).get('confidence_level', 'inconnue')}
            """

            analysis_result = analyze_conversation_context(f"{enhanced_prompt}\n\nConversation:\n{conversation_text}")
            return jsonify(analysis_result)

        except Exception as e:
            return jsonify({"error": f"Error processing clarification: {str(e)}"}), 500

    # === GOOGLE DRIVE MOCK AUTH URL ===
    @blueprint.route("/google-drive/auth-url", methods=["GET"])
    def get_auth_url():
        try:
            scope = "https://www.googleapis.com/auth/drive.file"
            params = {
                "client_id": GOOGLE_CLIENT_ID,
                "redirect_uri": REDIRECT_URI,
                "scope": scope,
                "response_type": "code",
                "access_type": "offline",
                "prompt": "consent"
            }  
            auth_url = f"https://accounts.google.com/o/oauth2/v2/auth?{urllib.parse.urlencode(params)}"
            return jsonify({"authUrl": auth_url})
        except Exception as e:
            print("Error generating auth URL:", e)
            return jsonify({"error": "Error generating authentication URL"}), 500

    @blueprint.route("/google-drive/auth-status", methods=["GET"])
    def check_auth():
        try:
        # Authentification simulée — à remplacer par la vérification OAuth réelle
            authenticated = False  # Mettre ici la logique réelle (ex: vérification de token)

            return jsonify({
                "authenticated": authenticated
            }), 200

        except Exception as e:
            print("Error checking auth status:", e)
            return jsonify({"error": "Error checking authentication status"}), 500
        
    # === GOOGLE DRIVE MOCK DISCONNECT ===
    @blueprint.route("/google-drive/disconnect", methods=["POST"])
    def disconnect_google_drive():
        try:
            return jsonify({
                "success": True,
                "message": "Successfully disconnected from Google Drive"
            })
        except Exception as e:
            print("Error disconnecting:", e)
            return jsonify({"error": "Error disconnecting from Google Drive"}), 500

    # === GOOGLE DRIVE MOCK LIST FOLDERS ===
    @blueprint.route("/google-drive/folders", methods=["GET"])
    def list_google_drive_folders():
        try:
            # Simule quelques dossiers
            mock_folders = [
                {"id": "root", "name": "Mon Drive"},
                {"id": "folder_123", "name": "Analyses WhatsApp"},
                {"id": "folder_456", "name": "Documents IA"},
            ]
            return jsonify(mock_folders)
        except Exception as e:
            print("Error listing folders:", e)
            return jsonify({"error": "Erreur lors de la récupération des dossiers"}), 500


    # === GOOGLE DRIVE MOCK SAVE FILE ===
    @blueprint.route("/google-drive/save", methods=["POST"])
    def save_to_google_drive():
        try:
            data = request.get_json()
            file_name = data.get("fileName")
            content = data.get("content")
            folder_id = data.get("folderId")

            if not file_name or not content:
                return jsonify({"error": "File name and content are required"}), 400

            sleep(2)
            mock_file_id = f"mock_file_id_{int(__import__('time').time())}"
            web_view_link = f"https://drive.google.com/file/d/{mock_file_id}/view"

            return jsonify({
                "success": True,
                "fileId": mock_file_id,
                "fileName": file_name,
                "webViewLink": web_view_link
            })
        except Exception as e:
            print("Error saving to Google Drive:", e)
            return jsonify({"error": "Error saving file to Google Drive"}), 500

    return blueprint

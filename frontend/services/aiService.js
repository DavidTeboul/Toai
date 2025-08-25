import axios from 'axios';

//const endpointStart = "http://127.0.0.1:5000/";
//const endpointStart = "https://backendv2-1057981729709.us-central1.run.app"
//const endpointStart = "https://backendv3-1057981729709.europe-west1.run.app"
const endpointStart = "https://whatsappai-1057981729709.europe-west1.run.app"
const instance = axios.create({
  baseURL: endpointStart,
  headers: {
    "Content-Type": "application/json",
  },
});


class AIServiceV2 {
  async analyzewhatsapp(txtFilve) {
    const formData = new FormData();
    formData.append("file", txtFile);
    const response = await instance.post("/analyze-whatsapp", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  }

  // Google Drive - obtenir URL d'authentification OAuth
  async getGoogleDriveAuthUrl() {
    const response = await instance.get("/google-drive/auth-url")
    return response.data
  }
  
  
  async getDriveFolders() {
  const response = await instance.get("/google-drive/folders")
  return response.data
}


  // Google Drive - déconnexion (mock)
  async disconnectGoogleDrive() {
    const response = await instance.post("/google-drive/disconnect");
    return response.data;
  }

  // Google Drive - sauvegarder un fichier (mock)
  async saveFileToGoogleDrive({ fileName, content, folderId = null }) {
    const response = await instance.post("/google-drive/save", {
      fileName,
      content,
      folderId,
    });
    return response.data;
    }

  async getGoogleDriveAuthStatus() {
    const response = await instance.get("/google-drive/auth-status")
    return response.data
  }
  
  // New method for contextual analysis with action recommendations
  async analyzeConversationContext(conversationText) {
    const response = await instance.post("/analyze-conversation-context", {
      conversation_text: conversationText,
    });
    return response.data;
  }

  // Unified method to process different actions
  async processAction(conversationText, action, parameters = {}) {
    
    const response = await instance.post("/process-action", {
      conversation_text: conversationText,
      action: action,
      parameters: parameters,
    });
    return response.data;
  }

  // Specific action methods for better UX
  async generateSummary(conversationText, type = "general") {
    return this.processAction(conversationText, "conversation_summary", { type });
  }

  async filterByDate(conversationText, dateRange) {
    return this.processAction(conversationText, "date_filter", { date_range: dateRange });
  }

  async askQuestion(conversationText, question, contextHistory = null) {
    return this.processAction(conversationText, "ask_question", { 
      question, 
      context_history: contextHistory 
    });
  }

  async generateContract(conversationText, contractType = "sales") {
    const actionMap = {
      "sales": "sales_contract",
      "collaboration": "collaboration_agreement", 
      "service": "service_agreement"
    };
    
    const action = actionMap[contractType] || "sales_contract";
    return this.processAction(conversationText, action);
  }

  async generateTaskList(conversationText) {
    return this.processAction(conversationText, "task_list");
  }

  async analyzeSentiment(conversationText) {
    return this.processAction(conversationText, "sentiment_analysis");
  }

  async generateExpenseReport(conversationText) {
    return this.processAction(conversationText, "expense_report");
  }

  async generateMeetingSummary(conversationText) {
    return this.processAction(conversationText, "meeting_summary");
  }

  // Handle clarification questions
  async clarifyContext(conversationText, clarificationAnswer, originalAnalysis = {}) {
    const response = await instance.post("/clarify-context", {
      conversation_text: conversationText,
      clarification_answer: clarificationAnswer,
      original_analysis: originalAnalysis,
    });
    return response.data;
  }

  // Legacy methods for backward compatibility
  async analyzeConversationInitial(conversationText) {
    const response = await instance.post("/analyze-conversation-initial", {
      conversation_text: conversationText,
    });
    return response.data;
  }

  async answerQuestion(conversationText, question, contextHistory = null) {
    const response = await instance.post("/answer-question", {
      conversation_text: conversationText,
      question: question,
      context_history: contextHistory,
    });
    return response.data;
  }

  // Helper method to get user-friendly action labels
  getActionLabel(actionKey) {
    const actionLabels = {
      "conversation_summary": "📝 Generate Summary",
      "date_filter": "📅 Filter by Date", 
      "ask_question": "❓ Ask Question",
      "sales_contract": "📄 Generate Sales Contract",
      "collaboration_agreement": "🤝 Create Collaboration Agreement",
      "service_agreement": "⚙️ Create Service Agreement", 
      "task_list": "✅ Extract Tasks",
      "sentiment_analysis": "😊 Analyze Sentiment",
      "expense_report": "💰 Generate Expense Report",
      "meeting_summary": "📋 Meeting Summary",
      "event_planning": "🎉 Event Planning Summary"
    };
    
    return actionLabels[actionKey] || actionKey;
  }

  // Helper method to get action descriptions
  getActionDescription(actionKey) {
    const descriptions = {
      "conversation_summary": "Get a comprehensive summary of the conversation",
      "date_filter": "Filter messages by specific date range",
      "ask_question": "Ask specific questions about the conversation",
      "sales_contract": "Generate a sales contract based on the negotiation",
      "collaboration_agreement": "Create a professional collaboration agreement",
      "service_agreement": "Generate a service agreement document",
      "task_list": "Extract all action items and tasks mentioned",
      "sentiment_analysis": "Analyze emotional tone and relationship dynamics",
      "expense_report": "Extract and organize financial information",
      "meeting_summary": "Create a structured meeting summary with action items",
      "event_planning": "Organize event planning details and responsibilities"
    };
    
    return descriptions[actionKey] || "Process this action on the conversation";
  }
}

export default new AIServiceV2();
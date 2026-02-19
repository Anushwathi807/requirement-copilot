from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware 
from pydantic import BaseModel
from dotenv import load_dotenv
import os
import json
import re  
import firebase_admin
from firebase_admin import credentials, firestore
from langchain_huggingface import HuggingFaceEndpoint, ChatHuggingFace
from langchain_core.prompts import ChatPromptTemplate 

# Load secrets
load_dotenv()

# --- FIREBASE SETUP ---
try:
    cred = credentials.Certificate("firebase_credentials.json")
    if not firebase_admin._apps:
        firebase_admin.initialize_app(cred)
    db = firestore.client()
    print("Firebase initialized successfully.")
except Exception as e:
    print(f"Error initializing Firebase: {e}")

# --- AI BRAIN SETUP ---
hf_token = os.getenv("HUGGINGFACEHUB_API_TOKEN")
try:
    llm = HuggingFaceEndpoint(
        repo_id="HuggingFaceH4/zephyr-7b-beta",
        huggingfacehub_api_token=hf_token,
        max_new_tokens=1024,
        temperature=0.1,
        timeout=120  
    )
    chat_model = ChatHuggingFace(llm=llm)
    print("AI Chat Model connected successfully.")
except Exception as e:
    print(f"Error connecting to AI: {e}")

# Initialize the FastAPI app
app = FastAPI(title="Requirements Copilot API")

# --- CORS SETUP (The Bridge) ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- NEW: Tell FastAPI to expect the Firebase UID! ---
class RequirementInput(BaseModel):
    text: str
    user_id: str 

@app.get("/")
def read_root():
    return {"message": "Hello ANU, your FastAPI Backend is running!"}

@app.post("/generate")
def generate_specs(req_input: RequirementInput):
    """Takes messy notes and returns structured developer specs."""
    
    prompt = ChatPromptTemplate.from_messages([
        ("system", """You are a highly rigid software architecture bot. 
        You ONLY communicate in perfectly valid JSON. Do not write conversational text.
        Do not write markdown lists.
        
        You must extract requirements into this EXACT JSON structure using simple strings in arrays:
        {{
            "user_stories": ["story 1", "story 2"],
            "api_specs": ["POST /path (Req: data | Res: data)"],
            "db_schema": ["Table Name: col1, col2"],
            "edge_cases": ["edge case 1"]
        }}"""),
        ("human", "Analyze these requirements and give me the JSON: {requirements}")
    ])
    
    pipeline = prompt | chat_model
    
    try:
        raw_response = pipeline.invoke({"requirements": req_input.text})
        raw_text = raw_response.content
        
        match = re.search(r'\{.*\}', raw_text, re.DOTALL)
        
        if not match:
            return {"error": "AI did not return any JSON.", "raw_output": raw_text}
            
        clean_json_string = match.group(0)
        
        try:
            parsed_json = json.loads(clean_json_string)
        except json.JSONDecodeError as json_err:
            return {"error": f"JSON Parsing failed: {str(json_err)}", "raw_output": clean_json_string}
        
        # --- NEW: Save the specific user's ID and a timestamp! ---
        db.collection("generated_specs").add({
            "user_id": req_input.user_id,
            "original_notes": req_input.text,
            "structured_specs": parsed_json,
            "timestamp": firestore.SERVER_TIMESTAMP 
        })
        
        return parsed_json
        
    except Exception as e:
        return {"error": f"AI Processing failed: {str(e)}"}
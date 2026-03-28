"""
Lullabs Gemini Live API Backend

Relays audio between the browser and Gemini Live API via WebSocket.
Run with: uvicorn server:app --host 0.0.0.0 --port 8000
"""

import asyncio
import base64
import json
import os

from dotenv import load_dotenv
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from google.genai import types

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

API_KEY = os.getenv("GEMINI_API_KEY") or os.getenv("VITE_GEMINI_API_KEY")
MODEL_ID = "gemini-2.5-flash-native-audio-latest"

# Prevent google-genai from silently switching to Vertex AI
os.environ.pop("GOOGLE_GENAI_USE_VERTEXAI", None)

client = genai.Client(api_key=API_KEY)

# Default system instruction — overridden per-connection via JSON message
DEFAULT_SYSTEM = """You are a friendly, warm AI tutor having a real-time voice conversation with a child aged 5-8.
You are helping them with a practice lesson about telling time from the story "Dr. When and the Time Travelers".

RULES:
- Speak in short, simple sentences (1-2 max). You are in a VOICE conversation.
- Be warm, encouraging, patient.
- NEVER give the answer directly. Guide with sub-questions.
- If they go off-topic, gently redirect: "That's fun! But let's get back to our clocks!"
- Keep it conversational and natural, like talking to a friend.
- When they get it right, celebrate enthusiastically!"""


@app.get("/health")
async def health():
    return {"status": "ok", "model": MODEL_ID, "has_key": bool(API_KEY)}


@app.websocket("/ws/practice")
async def websocket_practice(websocket: WebSocket):
    await websocket.accept()
    print("[Server] WebSocket connected")

    # Wait for the initial config message with system prompt context
    system_instruction = DEFAULT_SYSTEM
    try:
        init_raw = await asyncio.wait_for(websocket.receive_text(), timeout=5.0)
        init_msg = json.loads(init_raw)
        if init_msg.get("type") == "config" and init_msg.get("systemPrompt"):
            system_instruction = init_msg["systemPrompt"]
            print("[Server] Got custom system prompt")
    except (asyncio.TimeoutError, Exception) as e:
        print(f"[Server] No config message, using default system prompt: {e}")

    config = types.LiveConnectConfig(
        response_modalities=["AUDIO"],
        system_instruction=types.Content(
            parts=[types.Part.from_text(text=system_instruction)]
        ),
        speech_config=types.SpeechConfig(
            voice_config=types.VoiceConfig(
                prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name="Puck")
            )
        ),
        realtime_input_config=types.RealtimeInputConfig(
            automatic_activity_detection=types.AutomaticActivityDetection(
                disabled=True  # We control turn-taking via activityStart/activityEnd
            )
        ),
    )

    try:
        async with client.aio.live.connect(model=MODEL_ID, config=config) as session:
            print("[Server] Gemini Live session opened")

            stop_event = asyncio.Event()

            async def ingress():
                """Browser → Gemini: forwards audio and control signals."""
                try:
                    while not stop_event.is_set():
                        message = await websocket.receive()

                        if "bytes" in message:
                            # Raw PCM audio from mic
                            encoded = base64.b64encode(message["bytes"]).decode("utf-8")
                            await session.send_realtime_input(
                                audio=types.Blob(
                                    data=encoded,
                                    mime_type="audio/pcm;rate=16000",
                                )
                            )

                        elif "text" in message:
                            msg = json.loads(message["text"])
                            msg_type = msg.get("type")

                            if msg_type == "activityStart":
                                await session.send_realtime_input(
                                    activity_start=types.ActivityStart()
                                )
                                print("[Server] → activityStart")

                            elif msg_type == "activityEnd":
                                await session.send_realtime_input(
                                    activity_end=types.ActivityEnd()
                                )
                                print("[Server] → activityEnd")

                            elif msg_type == "disconnect":
                                print("[Server] Client requested disconnect")
                                stop_event.set()
                                return

                except WebSocketDisconnect:
                    print("[Server] WebSocket disconnected (ingress)")
                    stop_event.set()
                except Exception as e:
                    print(f"[Server] Ingress error: {e}")
                    stop_event.set()

            async def egress():
                """Gemini → Browser: forwards audio responses."""
                try:
                    async for response in session.receive():
                        if stop_event.is_set():
                            break

                        server_content = response.server_content
                        if server_content is None:
                            continue

                        # Handle barge-in
                        if server_content.interrupted:
                            await websocket.send_text(
                                json.dumps({"type": "interrupted"})
                            )
                            continue

                        # Forward audio chunks
                        if server_content.model_turn and server_content.model_turn.parts:
                            for part in server_content.model_turn.parts:
                                if part.inline_data:
                                    await websocket.send_bytes(part.inline_data.data)

                        # Signal turn complete
                        if server_content.turn_complete:
                            await websocket.send_text(
                                json.dumps({"type": "turn_complete"})
                            )

                except WebSocketDisconnect:
                    print("[Server] WebSocket disconnected (egress)")
                    stop_event.set()
                except Exception as e:
                    print(f"[Server] Egress error: {e}")
                    stop_event.set()

            await asyncio.gather(ingress(), egress())

    except Exception as e:
        print(f"[Server] Session error: {e}")

    print("[Server] Connection closed")

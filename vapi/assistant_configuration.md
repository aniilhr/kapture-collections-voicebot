# Vapi Assistant Configuration Guide: Kapture Collections Voicebot ("Maya")

This document provides step-by-step instructions and technical recommendations for configuring the **Maya** Assistant within the [Vapi.ai](https://vapi.ai) dashboard.

---

## 1. Provider & Model Configuration

| Parameter | Recommended Setting | Rationale |
| :--- | :--- | :--- |
| **Model Provider** | OpenAI | High tool-calling accuracy, fast time-to-first-token (TTFT). |
| **Model Name** | `gpt-4o-mini` | Optimal balance of speed (~400ms TTFT), low cost, and strong instruction-following. |
| **Temperature** | `0.1` | Low temperature ensures strict compliance with state guardrails and zero hallucinated account details. |
| **Max Tokens** | `250` | Short token limit enforces concise, conversational speech snippets for telephony. |

---

## 2. Speech-to-Text (STT) Settings

| Parameter | Recommended Setting | Rationale |
| :--- | :--- | :--- |
| **STT Provider** | Deepgram | Fastest streaming WebSocket STT available. |
| **Model** | `nova-2` | Specialized for multilingual Indian English accents and noisy telephone lines. |
| **Language** | `en-IN` or `hi` (Multilingual) | Enables natural switching between English and Hindi/Hinglish. |
| **Endpointing / Silence** | `250 ms` | Quick response triggering without cutting off customer mid-sentence. |
| **Smart Format** | `True` | Converts spoken numbers ("twelve thirty four") into digits ("1234") automatically. |

---

## 3. Text-to-Speech (TTS) Settings

| Parameter | Recommended Setting | Rationale |
| :--- | :--- | :--- |
| **TTS Provider** | ElevenLabs (or Cartesia) | Human-like inflection, low-latency streaming TTS. |
| **Voice ID** | `21m00Tcm4TlvDq8ikWAM` (Rachel/Maya - Indian English tone) | Polite, warm, professional female voice suited for financial services. |
| **Stability / Clarity** | Stability: `0.5`, Similarity: `0.75` | Ensures steady, empathetic tone without robotic artifacts. |
| **Audio Format** | `pcm_24000` or `mulaw_8000` | Native telephony audio codec for crisp sound quality. |

---

## 4. Assistant General Settings

- **First Message:**
  `"Hello, this is Maya calling from Kapture Finance. Am I speaking with Rahul Sharma?"`
- **End Call Message:**
  `"Thank you for your time. Have a good day."`
- **Dial Keypad (DTMF):** Enabled.

---

## 5. Webhook Server Configuration

In your Vapi Assistant settings, under **Server URL / Webhooks**:

- **Server URL:** `YOUR_WEBHOOK_URL/webhook` (e.g., `https://xxxx.ngrok-free.app/webhook`)
- **Server Secret:** `mock_secret_token_12345` (matches `VAPI_SECRET_TOKEN` in backend `.env`)

---

## 6. Tool Registration

Register all 5 functions from `vapi/tool_definitions.json` under the Assistant's **Tools** tab:

1. `verify_customer`
2. `log_promise_to_pay`
3. `send_payment_link`
4. `escalate_to_agent`
5. `mark_disposition`

*Note: Ensure "Server URL" is enabled for each registered function call so Vapi dispatches HTTP requests to your Express backend.*

---

## 7. Latency Optimization Checklist

1. Use streaming responses on both LLM and TTS.
2. Maintain local webhook server regions close to Vapi edge servers.
3. Keep tool definitions clean with strict JSON types to avoid re-parsing latency.

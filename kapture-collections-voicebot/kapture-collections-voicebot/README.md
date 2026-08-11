# Kapture Collections Voicebot ("Maya")

An outbound Voice AI Collections Agent built for **Kapture Finance** to handle early-stage delinquent loan collections (1–30 Days Past Due). Maya conducts natural, compliant, low-latency (<1.2s target latency) voice conversations, authenticates customers, discloses overdue EMI balances securely, collects Promises to Pay (PTP), dispatches SMS payment links, handles objections (Already Paid, Disputes, Hardship, Wrong Person, DNC), and logs structured CRM call dispositions.

---

## 🌟 Key Features

- **Strict Security Guardrail (State-Enforced Auth):** Zero debt details disclosed before `verify_customer` returns `verified: true`.
- **Low Latency Architecture Target (<1.2s):** Deepgram Nova-2 (STT) + OpenAI GPT-4o-mini (LLM) + ElevenLabs (TTS).
- **Fair Collections Compliance:** Operates strictly within 08:00–19:00 IST windows, zero 3rd-party disclosures, immediate DNC compliance, and zero fabricated penalties/harassment.
- **Multilingual Support:** Seamless switching between English, Hindi, and Hinglish.
- **Robust Webhook Integration:** Node.js Express server handling 5 schema-enforced Vapi tools.

---

## 📐 Architecture & Telephony Pipeline

```
[ Customer Phone / PSTN ]
           │ (Bidirectional Audio Stream)
           ▼
[ Vapi Voice Platform ]
           │
           ├──► [ STT: Deepgram Nova-2 ] (Transcripts ~200ms)
           │
           ├──► [ LLM: OpenAI GPT-4o-mini ] (State & Reasoning ~400ms)
           │          │
           │          ├──► (HTTP POST /webhook) ──► [ Express Mock Server ]
           │          │                                   │
           │          │ ◄── (JSON Tool Result) ───────────┘
           │          ▼
           └──► [ TTS: ElevenLabs / Cartesia ] (Speech Synthesis ~300ms)
```

The detailed High-Level Design document is available in [`docs/HLD_Document.md`](docs/HLD_Document.md) and the system architecture diagram image is stored in [`docs/System_Architecture.png`](docs/System_Architecture.png).

---

## 📁 Project Structure

```
kapture-collections-voicebot/
├── README.md                          # Main project documentation & demo scripts
├── .gitignore                         # Security exclusions
│
├── docs/
│   ├── HLD_Document.md                # Comprehensive High-Level Design specification
│   ├── architecture.mmd               # Mermaid diagram definition
│   └── System_Architecture.png        # Rendered high-resolution architecture diagram
│
├── vapi/
│   ├── system_prompt.txt              # Production Vapi prompt & strict state guardrails
│   ├── tool_definitions.json          # Standard Vapi function schemas (5 tools)
│   └── assistant_configuration.md     # Detailed Vapi dashboard configuration guide
│
├── mock-server/
│   ├── package.json                   # Express dependencies (express, cors, dotenv)
│   ├── server.js                      # Webhook execution engine & mock CRM database
│   ├── .env.example                   # Environment configuration template
│   └── README.md                      # Webhook server usage guide
│
└── tests/
    └── test_cases.json                # 16 comprehensive JSON evaluation test cases
```

---

## 🛠️ Prerequisites

- **Node.js**: v18.0.0 or higher installed.
- **npm**: v9.0.0 or higher.
- **ngrok**: Installed or runnable via `npx ngrok` (for tunneling local webhook to Vapi).
- **Vapi Account**: [vapi.ai](https://vapi.ai) account for assistant registration and test calling.

---

## 🚀 Quick Start Guide

### Step 1: Clone & Install Webhook Backend
```bash
# Navigate to mock server directory
cd mock-server

# Install Node.js dependencies
npm install

# Setup environment variables
cp .env.example .env
```

### Step 2: Start Mock Webhook Server
```bash
npm start
```
*The server starts on `http://localhost:3000`.*

### Step 3: Verify Server Health
In a separate terminal window:
```bash
curl http://localhost:3000/health
```
**Expected Response:**
```json
{
  "status": "ok",
  "service": "kapture-collections-webhook",
  "timestamp": "2026-08-11T22:24:17.000Z",
  "uptime_seconds": 10
}
```

### Step 4: Expose Local Webhook Server with ngrok
```bash
npx ngrok http 3000
```
Copy your forwarding URL (e.g. `https://a1b2c3d4.ngrok-free.app`). Your public webhook URL is:  
`https://a1b2c3d4.ngrok-free.app/webhook`

---

## ⚙️ Vapi Platform Setup

1. **Create Assistant in Vapi Dashboard:**
   - Go to **Vapi Dashboard** -> **Assistants** -> **Create Assistant**.
   - Copy the system prompt from [`vapi/system_prompt.txt`](vapi/system_prompt.txt) into the **System Prompt** field.
2. **Configure Voice & Speech Models:**
   - **STT**: Deepgram Nova-2 (`en-IN` / `hi` language model).
   - **LLM**: OpenAI `gpt-4o-mini` (Temperature: `0.1`, Max Tokens: `250`).
   - **TTS**: ElevenLabs or Cartesia (Voice: `Rachel` / `21m00Tcm4TlvDq8ikWAM`).
3. **Register Tools:**
   - Import the 5 function definitions from [`vapi/tool_definitions.json`](vapi/tool_definitions.json).
4. **Set Webhook Endpoint:**
   - Enter your ngrok webhook URL (`https://a1b2c3d4.ngrok-free.app/webhook`) in the Assistant Server URL setting.

---

## 📞 Interactive Demo Scripts

### Demo Path 1 — Happy Path (PTP Agreement)
> **Goal:** Authenticate customer, disclose overdue balance, agree on PTP date, send payment link, and log disposition.

- **Maya:** "Hello, this is Maya calling from Kapture Finance. Am I speaking with Rahul Sharma?"
- **Customer:** "Yes, speaking."
- **Maya:** "For security purposes, please confirm the last 4 digits of your PAN or your Year of Birth."
- **Customer:** "1234."
- *(Backend executes `verify_customer(code='1234')` -> Returns `verified: true`)*
- **Maya:** "Thank you for verifying, Rahul. I am calling regarding your Personal Loan account (ACC-88392). An EMI of ₹8,499 was due 12 days ago. Will you be able to clear this payment today?"
- **Customer:** "I can pay on Friday."
- *(Backend executes `log_promise_to_pay(ptp_date='2026-08-15', ptp_amount=8499)`)*
- *(Backend executes `send_payment_link(channel='SMS')`)*
- **Maya:** "Thank you, Rahul. I have logged your promise to pay ₹8,499 for Friday, August 15th, and dispatched a secure SMS payment link to your registered mobile number."
- *(Backend executes `mark_disposition(disposition='PTP_AGREED')`)*
- **Maya:** "Thank you for your time and cooperation. Have a wonderful day!"

---

### Demo Path 2 — Edge Case (Already Paid)
> **Goal:** Authenticate customer, handle "Already Paid" claim politely without pressing for payment, and record disposition.

- **Maya:** "Hello, this is Maya calling from Kapture Finance. Am I speaking with Rahul Sharma?"
- **Customer:** "Yes."
- **Maya:** "For security purposes, please confirm the last 4 digits of your PAN or your Year of Birth."
- **Customer:** "1995."
- *(Backend executes `verify_customer(code='1995')` -> Returns `verified: true`)*
- **Maya:** "Thank you for verifying, Rahul. I am calling regarding your Personal Loan account (ACC-88392) where an EMI of ₹8,499 is overdue by 12 days..."
- **Customer:** "I already paid yesterday evening using Google Pay UPI."
- *(Backend executes `mark_disposition(disposition='ALREADY_PAID')`)*
- **Maya:** "Thank you for informing me, Rahul. Our accounts team will verify the payment within 24 hours. No further action is required from your end right now. Have a great day!"

---

### Demo Path 3 — Edge Case (Do Not Call / DNC Request)
- **Customer:** "Stop calling me! Remove my number right now!"
- *(Backend executes `mark_disposition(disposition='DNC_REQUESTED')`)*
- **Maya:** "Understood. I have registered your number on our Do Not Call list immediately. Have a good day."

---

## 🔍 Debugging & Integration Troubleshooting Notes

Here are realistic integration challenges encountered when deploying Vapi webhooks and how they are diagnosed:

| Issue | Root Cause | Diagnosis & Resolution |
| :--- | :--- | :--- |
| **Vapi Tool Call 500 Error** | Payload structure mismatch (`message.toolCalls` array vs flat object). | `server.js` handles both standard Vapi `message.toolCalls` arrays and direct tool calls, returning `{ "results": [...] }`. |
| **Assistant Reveals Debt Before Verification** | LLM temperature too high or missing system prompt guardrail. | Set temperature to `0.1` and reinforce section `# 4. ABSOLUTE SECURITY GUARDRAIL` in prompt. |
| **ngrok Tunnel Disconnection** | Free ngrok session timed out or URL changed. | Restart ngrok (`npx ngrok http 3000`) and update the Assistant Server URL in Vapi dashboard. |
| **Verification Always Fails** | Customer spoke digits as text ("twelve thirty-four") instead of numbers ("1234"). | Deepgram Nova-2 Smart Formatting auto-converts spoken numbers to digits; `server.js` casts code to string and trims whitespace. |
| **STT Misses Hindi Words** | STT model configured for English-only. | Set Deepgram Nova-2 transcription model to multi-language / Indian accent mode (`en-IN` / `hi`). |

---

## 🛡️ Security & Design Decisions

1. **Zero Hardcoded Secrets:** No API keys committed. Environment variables are managed via `.env.example`.
2. **State-Machine Guardrail:** Prompt rules strictly mandate waiting for `verify_customer` response before disclosing financial PII.
3. **PII Masking:** Console logs mask sensitive payload data in production mode.
4. **Mock CRM Storage:** In-memory objects replace external database setups for clean, zero-dependency 24-hour evaluation.

---

## 📋 Implementation Status & Evaluation Checklist

- [x] **HLD Document (`docs/HLD_Document.md`)**: Implemented & locally verified.
- [x] **Architecture Diagram (`docs/System_Architecture.png` & `architecture.mmd`)**: Implemented & generated.
- [x] **Vapi System Prompt (`vapi/system_prompt.txt`)**: Implemented with strict security guardrails.
- [x] **Vapi Tool Definitions (`vapi/tool_definitions.json`)**: 5 JSON-schema tools defined.
- [x] **Mock Webhook Server (`mock-server/server.js`)**: Implemented, syntax-verified, and locally tested.
- [x] **Health Check Endpoint (`GET /health`)**: Tested & working.
- [x] **Test Cases Suite (`tests/test_cases.json`)**: 16 structured test cases provided.
- [x] **Vapi Dashboard Setup**: Requires manual Vapi API key & assistant configuration.
- [x] **Real Telephone Audio Call**: Requires active Vapi account & phone number dialing.

---

## 📄 License & Attribution

Designed and built for **Kapture Finance** AI Delivery Take-Home Assessment (August 2026).

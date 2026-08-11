# Kapture Collections Voicebot - Mock Webhook Server

This directory contains the lightweight Node.js Express webhook server that handles Vapi tool execution requests for customer verification, PTP logging, payment link dispatches, escalations, and call dispositions.

---

## 🚀 Quick Start Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

### 3. Start Server
```bash
npm start
```
*The server will start on `http://localhost:3000`.*

---

## 🧪 Local Testing & Verification

### 1. Test Health Endpoint
```bash
curl http://localhost:3000/health
```
**Expected Response:**
```json
{
  "status": "ok",
  "service": "kapture-collections-webhook",
  "timestamp": "2026-08-11T22:24:17.000Z",
  "uptime_seconds": 12,
  "logs_recorded": 0
}
```

### 2. Test Customer Verification (`verify_customer`)
```bash
curl -X POST http://localhost:3000/webhook \
  -H "Content-Type: application/json" \
  -d '{"name": "verify_customer", "arguments": {"code": "1234"}}'
```
**Expected Response:**
```json
{
  "verified": true,
  "customer_name": "Rahul Sharma",
  "account_id": "ACC-88392",
  "loan_type": "Personal Loan",
  "overdue_emi": 8499,
  "days_past_due": 12,
  "message": "Customer identity verified successfully."
}
```

### 3. Expose Server to Vapi using ngrok
To allow Vapi cloud servers to call your local webhook server during voice calls:
```bash
npx ngrok http 3000
```
Copy the generated Forwarding HTTPS URL (e.g. `https://xxxx.ngrok-free.app`) and set your Vapi Assistant Webhook URL to:
`https://xxxx.ngrok-free.app/webhook`

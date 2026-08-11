/**
 * Kapture Collections Voicebot - Mock Express Webhook Server
 * 
 * Handles Vapi Voice AI tool call executions for customer authentication,
 * promise to pay logging, payment link dispatch, escalation, and CRM call dispositions.
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Mock CRM Customer Record
const MOCK_CUSTOMER = {
  account_id: 'ACC-88392',
  customer_name: 'Rahul Sharma',
  loan_type: 'Personal Loan',
  overdue_emi: 8499,
  days_past_due: 12,
  valid_codes: [
    process.env.MOCK_CUSTOMER_PIN || '1234',
    process.env.MOCK_CUSTOMER_YOB || '1995'
  ]
};

// In-Memory Call Log Audit Database
const callAuditLogs = [];

// Logger Helper with Timestamp and PII Safety
function logEvent(level, message, data = {}) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] [${level.toUpperCase()}] ${message}`, Object.keys(data).length ? JSON.stringify(data) : '');
}

/**
 * Core Tool Execution Handler
 */
function executeTool(name, args) {
  logEvent('info', `Executing Tool: ${name}`, args);

  switch (name) {
    case 'verify_customer': {
      const code = String(
        args.code || 
        args.verification_code || 
        args.pin || 
        args.yob || 
        args.verificationCode || 
        ''
      ).trim();

      const isVerified = MOCK_CUSTOMER.valid_codes.includes(code);

      if (isVerified) {
        logEvent('info', `[AUTH SUCCESS] Verification passed for code: ${code}`);
        return {
          verified: true,
          customer_name: MOCK_CUSTOMER.customer_name,
          account_id: MOCK_CUSTOMER.account_id,
          loan_type: MOCK_CUSTOMER.loan_type,
          overdue_emi: MOCK_CUSTOMER.overdue_emi,
          days_past_due: MOCK_CUSTOMER.days_past_due,
          message: "Customer identity verified successfully."
        };
      } else {
        logEvent('warn', `[AUTH FAILED] Invalid verification attempt with code: ${code}`);
        return {
          verified: false,
          message: "Verification failed. Provided code does not match records."
        };
      }
    }

    case 'log_promise_to_pay': {
      const ptpDate = args.ptp_date || args.date || 'Today';
      const ptpAmount = Number(args.ptp_amount || args.amount) || MOCK_CUSTOMER.overdue_emi;
      const confirmationId = `PTP-${Math.floor(100000 + Math.random() * 900000)}`;

      logEvent('info', `[PTP LOGGED] ${MOCK_CUSTOMER.customer_name} promised ₹${ptpAmount} on ${ptpDate}`);
      return {
        success: true,
        confirmation_id: confirmationId,
        ptp_date: ptpDate,
        ptp_amount: ptpAmount,
        payment_channel: args.payment_channel || 'SMS_LINK',
        message: "Promise to pay recorded successfully in CRM."
      };
    }

    case 'send_payment_link': {
      const channel = (args.channel || 'SMS').toUpperCase();
      const link = `https://pay.kapturefinance.com/pay/${MOCK_CUSTOMER.account_id}`;

      logEvent('info', `[PAYMENT LINK SENT] Channel: ${channel}, Link: ${link}`);
      return {
        status: 'SENT',
        link: link,
        channel: channel,
        message: `Payment link dispatched via ${channel} to registered mobile number.`
      };
    }

    case 'escalate_to_agent': {
      const reason = args.reason || 'HUMAN_REQUEST';
      const priority = (args.priority || 'HIGH').toUpperCase();

      logEvent('info', `[CALL ESCALATED] Reason: ${reason}, Priority: ${priority}`);
      return {
        status: 'ESCALATED',
        queue: 'HUMAN_COLLECTIONS_DESK',
        priority: priority,
        reason: reason,
        transferred: true,
        message: "Call queued for immediate human specialist intervention."
      };
    }

    case 'mark_disposition': {
      const disposition = (args.disposition || 'CALL_COMPLETED').toUpperCase();
      const notes = args.notes || 'No detailed notes provided';
      const auditEntry = {
        account_id: MOCK_CUSTOMER.account_id,
        disposition,
        notes,
        timestamp: new Date().toISOString()
      };

      callAuditLogs.push(auditEntry);
      logEvent('info', `[DISPOSITION LOGGED] Disposition: ${disposition}`, auditEntry);

      return {
        status: 'LOGGED',
        disposition: disposition,
        notes: notes,
        account_id: MOCK_CUSTOMER.account_id,
        timestamp: auditEntry.timestamp,
        message: "Final call disposition recorded in CRM."
      };
    }

    default:
      logEvent('error', `[UNKNOWN TOOL] Received unhandled tool name: ${name}`);
      return {
        error: true,
        message: `Unknown tool name: ${name}`
      };
  }
}

/**
 * GET /health
 * Health check & diagnostic endpoint
 */
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'kapture-collections-webhook',
    timestamp: new Date().toISOString(),
    uptime_seconds: Math.floor(process.uptime()),
    logs_recorded: callAuditLogs.length
  });
});

/**
 * POST /api/reset-demo
 * Reset in-memory audit logs and demo state
 */
app.post('/api/reset-demo', (req, res) => {
  callAuditLogs.length = 0;
  logEvent('info', 'Demo state reset via dashboard request');
  res.json({ success: true, message: 'Demo state reset successfully' });
});

/**
 * GET /api/doc/:type
 * Serve markdown documentation files to dashboard viewer modal
 */
app.get('/api/doc/:type', (req, res) => {
  const docType = req.params.type;
  let filePath = '';
  if (docType === 'hld') {
    filePath = path.join(__dirname, '..', 'docs', 'HLD_Document.md');
  } else if (docType === 'prompt') {
    filePath = path.join(__dirname, '..', 'vapi', 'system_prompt.txt');
  }

  if (filePath && fs.existsSync(filePath)) {
    const content = fs.readFileSync(filePath, 'utf8');
    res.json({ success: true, docType, content });
  } else {
    res.status(404).json({ success: false, message: `Document type '${docType}' not found.` });
  }
});

/**
 * POST /webhook
 * Standard Vapi Webhook Tool Integration Endpoint
 */
app.post('/webhook', (req, res) => {
  try {
    const payload = req.body || {};
    logEvent('info', 'Incoming Webhook Payload Received', { type: payload.message?.type || 'direct_call' });

    // 1. Handle Vapi Standard Tool Calls Format (message.type === 'tool-calls')
    if (payload.message && payload.message.type === 'tool-calls' && Array.isArray(payload.message.toolCalls)) {
      const toolCalls = payload.message.toolCalls;
      let primaryResult = null;

      const results = toolCalls.map((call, index) => {
        const name = call.function?.name;
        let args = call.function?.arguments || {};
        if (typeof args === 'string') {
          try { args = JSON.parse(args); } catch (e) { args = {}; }
        }

        const toolResult = executeTool(name, args);
        if (index === 0) primaryResult = toolResult;

        return {
          toolCallId: call.id,
          result: toolResult // Object format required by Vapi to prevent double-escaping
        };
      });

      // Dual-compatibility format: Combine top-level properties with results array cleanly
      const responsePayload = (primaryResult && typeof primaryResult === 'object')
        ? { ...primaryResult, results }
        : { results };

      logEvent('info', 'Sending Tool Call Webhook Response', { toolCallId: results[0]?.toolCallId });
      return res.status(200).json(responsePayload);
    }

    // 2. Handle Direct Tool Call Format (For local curl / Postman manual testing)
    const functionName = payload.name || payload.function?.name || payload.functionCall?.name;
    let functionArgs = payload.arguments || payload.function?.arguments || payload.functionCall?.arguments || {};

    if (functionName) {
      if (typeof functionArgs === 'string') {
        try { functionArgs = JSON.parse(functionArgs); } catch (e) { functionArgs = {}; }
      }
      const toolResult = executeTool(functionName, functionArgs);
      return res.status(200).json(toolResult);
    }

    // 3. Fallback / Status Ping Response
    logEvent('info', 'Generic message notification received from Vapi');
    return res.status(200).json({
      status: 'received',
      message: 'Vapi event acknowledged.'
    });

  } catch (error) {
    logEvent('error', 'Unhandled error in webhook processing', { error: error.message, stack: error.stack });
    return res.status(500).json({
      error: true,
      message: 'Internal server error processing webhook payload.'
    });
  }
});

// Start Express Listener conditionally
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(` Kapture Collections Webhook Server Running`);
    console.log(` Port: ${PORT}`);
    console.log(` Health Check: http://localhost:${PORT}/health`);
    console.log(` Webhook Endpoint: http://localhost:${PORT}/webhook`);
    console.log(`=======================================================`);
  });
}

module.exports = app;

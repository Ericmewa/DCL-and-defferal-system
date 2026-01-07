import dotenv from "dotenv";
import http from 'http';

dotenv.config();

const PORT = process.env.EMAIL_SERVER_PORT || 4001;
const SENDGRID_KEY = process.env.SENDGRID_API_KEY;

const sendEmailViaSendGrid = async (from, to, subject, textBody, htmlBody) => {
  if (!SENDGRID_KEY) {
    throw new Error('SENDGRID_API_KEY not set on server. Set SENDGRID_API_KEY in environment.');
  }

  const payload = {
    personalizations: [{ to: [{ email: to }] }],
    from: { email: from },
    subject,
    content: [
      { type: 'text/plain', value: textBody },
      { type: 'text/html', value: htmlBody }
    ],
    // Disable click tracking so links are not rewritten via SendGrid tracking redirects
    tracking_settings: {
      click_tracking: { enable: false, enable_text: false }
    }
  };

  const resp = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${SENDGRID_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`SendGrid error ${resp.status}: ${text}`);
  }

  return { success: true };
};

const server = http.createServer(async (req, res) => {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    });
    res.end();
    return;
  }

  if (req.url === '/api/send-deferral' && req.method === 'POST') {
    let bodyText = '';
    req.on('data', (chunk) => { bodyText += chunk; });
    req.on('end', async () => {
      try {
        const deferralData = JSON.parse(bodyText || '{}');

        console.log('[/api/send-deferral] Received payload:', JSON.stringify(deferralData));

        const from = process.env.EMAIL_FROM || 'ericmewa5@gmail.com';
        const to = (deferralData.currentApprover && deferralData.currentApprover.email) || 'ericouma4188@gmail.com';
        const deferralNumber = deferralData.deferralNumber || 'DEF-UNKNOWN';
        const customerName = deferralData.customerName || deferralData.createdBy || 'Customer';
        const documentRequested = (deferralData.documents && deferralData.documents[0] && (deferralData.documents[0].name || deferralData.documents[0])) || deferralData.documentName || deferralData.deferralTitle || 'Document';

        const subject = `DEFERRAL REQUEST (${deferralNumber})`;
        const appUrl = process.env.APP_URL || 'http://localhost:5173';
        // Email approval link template - can be set via EMAIL_APPROVAL_LINK in .env
        // Use {deferralNumber} as a placeholder that will be replaced with the real deferral number
        // Prefer REDIRECT base if provided (ensures clicks land on our helper and then forward to the public page)
        // Fallback to a literal EMAIL_APPROVAL_LINK if provided, or the default helper redirect
        const approvalLinkTemplate = process.env.EMAIL_APPROVAL_REDIRECT_BASE
          ? `${process.env.EMAIL_APPROVAL_REDIRECT_BASE.replace(/\/$/, '')}/r/{deferralNumber}`
          : (process.env.EMAIL_APPROVAL_LINK || `${process.env.EMAIL_APPROVAL_REDIRECT_BASE || `http://localhost:${PORT}`}/r/{deferralNumber}`);
        const approvalLink = approvalLinkTemplate.includes('{deferralNumber}')
          ? approvalLinkTemplate.replace('{deferralNumber}', encodeURIComponent(deferralNumber))
          : approvalLinkTemplate;
        const body = `I hope this email finds you well, a deferral has been requested for ${customerName}.\n\nDeferral Number: ${deferralNumber}\nDocument requested: ${documentRequested}\n\nKindly action on it as soon as possible.\n\nTo access the approval page, kindly click on the link below;\n\n${approvalLink}`;

        // Try real send when possible; otherwise gracefully fall back to a local mock send
        let messageId;
        let sentVia = 'sendgrid';
        try {
          const htmlBody = `<p>I hope this email finds you well, a deferral has been requested for <strong>${customerName}</strong>.</p>
            <p><strong>Deferral Number:</strong> ${deferralNumber}<br/>
            <strong>Document requested:</strong> ${documentRequested}</p>
            <p>Kindly action on it as soon as possible.</p>
            <p>To access the approval page, click the link below:</p>
            <p><a href="${approvalLink}" target="_blank" rel="noopener noreferrer">${approvalLink}</a></p>`;

          if (SENDGRID_KEY) {
            await sendEmailViaSendGrid(from, to, subject, body, htmlBody);
            messageId = `sendgrid-${Date.now()}`;
            sentVia = 'sendgrid';
          } else {
            // graceful fallback for local dev: simulate a send and return success
            console.warn('[email-server] SENDGRID_API_KEY not set — performing mock send');
            await new Promise((r) => setTimeout(r, 250));
            messageId = `mock-${Date.now()}`;
            sentVia = 'mock-local';
            console.info('[email-server] Mock send simulated', { from, to, approvalLink, messageId, htmlBody });
          }

          res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
          res.end(JSON.stringify({ success: true, to, subject, approvalLink, messageId, sentVia }));
        } catch (err) {
          console.error('Error sending email:', err);
          res.writeHead(500, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
          res.end(JSON.stringify({ success: false, error: 'Failed to send email' }));
        }
      } catch (err) {
        console.error('Error in /api/send-deferral:', err);
        res.writeHead(500, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // Health endpoint for diagnostics
  if (req.url === '/health' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ success: true, status: 'ok' }));
    return;
  }

  // Redirect helper for email links: /r/:deferralId -> redirects (302) to the public app route
  // This ensures email clicks land at the public approver page even if the email provider rewrites links
  if (req.url && req.method === 'GET' && req.url.startsWith('/r/')) {
    try {
      const parts = req.url.split('/');
      const deferralId = decodeURIComponent(parts[2] || '');
      const appUrl = process.env.APP_URL || 'http://localhost:5173';
      const target = `${appUrl}/public/approver/review/${encodeURIComponent(deferralId)}`;
      res.writeHead(302, { Location: target });
      res.end();
      console.info(`[email-server] Redirect /r/${deferralId} -> ${target}`);
      return;
    } catch (err) {
      console.error('Error handling redirect /r route:', err);
      res.writeHead(500, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ success: false, error: 'Redirect handler error' }));
      return;
    }
  }

  // Not found
  res.writeHead(404, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify({ success: false, error: 'Not found' }));
});

server.listen(PORT, '0.0.0.0', () => {
  const hasKey = !!SENDGRID_KEY;
  const masked = hasKey ? `****${String(SENDGRID_KEY).slice(-4)}` : 'not-set';
  console.log(`Email server listening on port ${PORT} (bound to 0.0.0.0). SENDGRID_API_KEY set: ${hasKey}`);
  console.log(`SENDGRID key (masked): ${masked}`);
  console.log(`EMAIL_FROM: ${process.env.EMAIL_FROM || 'not-set'}`);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught exception in email server:', err);
});
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection in email server:', reason);
});

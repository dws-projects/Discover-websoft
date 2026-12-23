const { Resend } = require("resend");
const nodemailer = require("nodemailer");

let resendClient;
let smtpTransporter;

function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return null;
  }

  if (!resendClient) {
    resendClient = new Resend(apiKey);
  }

  return resendClient;
}

function getSmtpTransporter() {
  const host = process.env.EMAIL_HOST;
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASSWORD;

  if (!host || !user || !pass) {
    return null;
  }

  if (!smtpTransporter) {
    const port = Number(process.env.EMAIL_PORT || 587);
    const secure =
      String(process.env.EMAIL_SECURE || "").toLowerCase() === "true" ||
      port === 465;

    smtpTransporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });
  }

  return smtpTransporter;
}

async function sendViaResend({ to, subject, html, attachments }) {
  const resend = getResendClient();
  if (!resend) return false;

  try {
    const email = {
      from: process.env.EMAIL_FROM || "onboarding@resend.dev",
      to,
      subject,
      html,
    };

    if (attachments?.length) {
      email.attachments = attachments.map((attachment) => ({
        filename: attachment.filename,
        content: attachment.content,
      }));
    }

    const { data, error } = await resend.emails.send(email);
    if (error) {
      console.error("Resend email error:", error);
      return false;
    }

    console.log(`Email sent via Resend to ${to} (messageId: ${data?.id || "unknown"})`);
    return true;
  } catch (err) {
    console.error(`Resend failed for ${to}:`, err.message);
    return false;
  }
}

async function sendViaSmtp({ to, subject, html, attachments }) {
  const transporter = getSmtpTransporter();
  if (!transporter) return false;

  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to,
      subject,
      html,
      attachments: attachments?.length
        ? attachments.map((attachment) => ({
            filename: attachment.filename,
            content: attachment.content,
          }))
        : undefined,
    });

    console.log(`Email sent via SMTP to ${to} (messageId: ${info?.messageId || "unknown"})`);
    return true;
  } catch (err) {
    console.error(`SMTP failed for ${to}:`, err.message);
    return false;
  }
}

async function sendEmail(payload) {
  if (await sendViaResend(payload)) {
    return true;
  }

  if (await sendViaSmtp(payload)) {
    return true;
  }

  console.warn(`Email not sent to ${payload.to} -- neither Resend nor SMTP succeeded`);
  return false;
}

module.exports = { sendEmail };

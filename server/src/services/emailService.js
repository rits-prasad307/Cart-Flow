import nodemailer from 'nodemailer';
import { env, isEmailConfigured } from '../config/env.js';
import { logger } from '../utils/logger.js';

let transporter = null;

function getTransporter() {
  if (!isEmailConfigured()) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.emailHost,
      port: env.emailPort,
      secure: env.emailSecure,
      auth: {
        user: env.emailUser,
        pass: env.emailPassword,
      },
    });
  }
  return transporter;
}

export async function sendMail({ to, subject, text, html }) {
  const client = getTransporter();
  if (!client) {
    logger.warn(`[EMAIL NOT CONFIGURED] Would have sent "${subject}" to ${to}`);
    return { delivered: false, reason: 'SMTP_NOT_CONFIGURED' };
  }

  try {
    const info = await client.sendMail({
      from: env.emailFrom,
      to,
      subject,
      text,
      html,
    });
    return { delivered: true, messageId: info.messageId };
  } catch (err) {
    logger.error(`Failed to send email to ${to}: ${err.message}`);
    return { delivered: false, reason: err.message };
  }
}

export async function sendPasswordResetEmail({ email, name, resetUrl }) {
  const subject = 'Reset your Cart Flow password';
  const text = `Hello ${name},\n\nWe received a request to reset your Cart Flow password.\nReset it here (expires in 30 minutes):\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`;
  const html = `
    <div style="font-family: Georgia, serif; color: #1A1715; background: #FAF7F2; padding: 32px;">
      <h2 style="margin: 0 0 16px;">Cart Flow</h2>
      <p style="font-family: sans-serif; font-size: 14px;">Hello ${name},</p>
      <p style="font-family: sans-serif; font-size: 14px;">We received a request to reset your password. This link expires in 30 minutes and can only be used once.</p>
      <p style="margin: 24px 0;"><a href="${resetUrl}" style="background: #5C1D24; color: #FAF7F2; padding: 12px 24px; text-decoration: none; font-family: sans-serif; font-size: 13px; letter-spacing: 0.08em; text-transform: uppercase;">Reset Password</a></p>
      <p style="font-family: sans-serif; font-size: 12px; color: #6B625A;">If you did not request this, you can safely ignore this email.</p>
    </div>
  `;
  return sendMail({ to: email, subject, text, html });
}

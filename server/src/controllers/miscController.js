import { Newsletter } from '../models/Newsletter.js';
import { ContactMessage } from '../models/ContactMessage.js';
import { getStoreSettings } from '../services/pricingService.js';
import { sendMail } from '../services/emailService.js';
import { env, isEmailConfigured } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getPublicSettings = asyncHandler(async (_req, res) => {
  const settings = await getStoreSettings();
  res.json({
    success: true,
    data: { settings },
  });
});

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const { email, source } = req.body;
  const existing = await Newsletter.findOne({ email });

  if (existing) {
    if (!existing.isActive) {
      existing.isActive = true;
      await existing.save();
    }
    return res.json({
      success: true,
      message: 'You are already subscribed to Cart Flow dispatches.',
    });
  }

  await Newsletter.create({ email, source: source || 'homepage' });

  res.status(201).json({
    success: true,
    message: 'Thank you for subscribing. Enjoy 10% off your first order with code WELCOME10.',
  });
});

export const submitContact = asyncHandler(async (req, res) => {
  const { name, email, subject, message } = req.body;

  let deliveryStatus = 'stored_only';
  let mailNotice = null;

  if (isEmailConfigured()) {
    const result = await sendMail({
      to: env.emailUser,
      subject: `[Cart Flow Contact] ${subject}`,
      text: `From: ${name} <${email}>\n\n${message}`,
    });
    deliveryStatus = result.delivered ? 'emailed' : 'email_failed';
  } else {
    mailNotice =
      'Your inquiry has been saved securely in our database. Email forwarding is not configured in this local environment.';
  }

  const record = await ContactMessage.create({
    name,
    email,
    subject,
    message,
    deliveryStatus,
  });

  res.status(201).json({
    success: true,
    message:
      deliveryStatus === 'emailed'
        ? 'Your message has been sent to our concierge team. We respond within 24 hours.'
        : 'Your inquiry has been recorded in our concierge inbox.',
    data: {
      id: record._id,
      deliveryStatus,
      ...(mailNotice ? { notice: mailNotice } : {}),
    },
  });
});

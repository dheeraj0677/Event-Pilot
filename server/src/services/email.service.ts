import nodemailer from 'nodemailer';
import { env } from '../config/env';
import { logger } from '../config/logger';

let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter | null {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
    return null;
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }
  return transporter;
}

export async function sendOptionalEmail(to: string, subject: string, text: string): Promise<'skipped' | 'sent' | 'failed'> {
  const tx = getTransporter();
  if (!tx) return 'skipped';
  try {
    await tx.sendMail({
      from: env.SMTP_FROM,
      to,
      subject,
      text,
    });
    return 'sent';
  } catch (err) {
    logger.warn({ err: (err as Error).message }, 'Optional email dispatch failed');
    return 'failed';
  }
}

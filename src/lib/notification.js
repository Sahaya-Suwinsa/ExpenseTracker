import fs from 'fs';
import path from 'path';
import { db } from './db';

const EMAIL_LOGS_FILE = path.join(process.cwd(), 'data', 'simulated_emails.log');

export async function sendNotificationAndEmail({ userId, subject, message }) {
  // 1. Create In-App Notification
  await db.createNotification(userId, message);

  // 2. Resolve User details
  const user = await db.getUserById(userId);
  const emailTo = user ? user.email : 'unknown@company.com';
  const nameTo = user ? user.name : 'Employee';

  // 3. Simulate Email Output to a log file
  const emailLogEntry = `
========================================
TIMESTAMP: ${new Date().toISOString()}
TO: ${nameTo} <${emailTo}>
SUBJECT: ${subject}
BODY:
Hi ${nameTo},

${message}

Best regards,
Employee Expense Tracker System
========================================
\n`;

  try {
    fs.appendFileSync(EMAIL_LOGS_FILE, emailLogEntry, 'utf-8');
  } catch (err) {
    console.error('Failed to log simulated email', err);
  }
}

const nodemailer = require('nodemailer');

let transporter = null;

const isSmtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

if (isSmtpConfigured) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

/**
 * Sends an email if SMTP is configured; otherwise logs it to the console so
 * local development (register/login/reset-password flows) isn't blocked on
 * having a real mail provider.
 */
const sendEmail = async ({ to, subject, html, text }) => {
  if (!isSmtpConfigured) {
    console.log('--------------------------------------------------');
    console.log('[email:dev-mode] SMTP not configured — logging email instead of sending.');
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(text || html);
    console.log('--------------------------------------------------');
    return { simulated: true };
  }

  const info = await transporter.sendMail({
    from: process.env.SMTP_FROM || '"CricHeroes Clone" <no-reply@cricheroesclone.com>',
    to,
    subject,
    html,
    text,
  });

  return info;
};

module.exports = sendEmail;

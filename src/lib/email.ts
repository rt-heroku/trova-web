import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

const FROM_EMAIL = "Trova <noreply@trova.app>";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

// ---------------------------------------------------------------------------
// Send email helper
// ---------------------------------------------------------------------------

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
}

async function sendEmail({ to, subject, html }: SendEmailOptions) {
  if (!process.env.RESEND_API_KEY) {
    console.warn("[email] RESEND_API_KEY not set — skipping email to", to);
    return null;
  }

  const { data, error } = await resend.emails.send({
    from: FROM_EMAIL,
    to,
    subject,
    html,
  });

  if (error) {
    console.error("[email] Failed to send:", error);
    throw new Error(`Failed to send email: ${error.message}`);
  }

  return data;
}

// ---------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------

function baseTemplate(content: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:0;background-color:#FAF8F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:560px;margin:0 auto;padding:40px 20px;">
    <div style="text-align:center;margin-bottom:32px;">
      <h1 style="font-family:Georgia,serif;font-size:28px;color:#2C2C2C;margin:0;">Trova</h1>
      <p style="font-size:12px;color:#8C8C8C;margin:4px 0 0;">Where Trust Meets Luxury</p>
    </div>
    <div style="background:#FFFFFF;border-radius:16px;padding:32px;border:1px solid #E8E0D8;">
      ${content}
    </div>
    <p style="text-align:center;font-size:11px;color:#8C8C8C;margin-top:24px;">
      &copy; ${new Date().getFullYear()} Trova. Invitation only.
    </p>
  </div>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// Invite Email
// ---------------------------------------------------------------------------

export async function sendInviteEmail(to: string, inviteCode: string, inviterName?: string) {
  const registerUrl = `${APP_URL}/register?code=${inviteCode}`;
  const inviterLine = inviterName
    ? `<p style="font-size:15px;color:#2C2C2C;">You've been invited by <strong>${inviterName}</strong> to join Trova — an exclusive marketplace for luxury goods.</p>`
    : `<p style="font-size:15px;color:#2C2C2C;">You've been invited to join Trova — an exclusive marketplace for luxury goods.</p>`;

  return sendEmail({
    to,
    subject: "You're invited to Trova",
    html: baseTemplate(`
      <h2 style="font-size:20px;color:#2C2C2C;margin:0 0 16px;">You're In</h2>
      ${inviterLine}
      <p style="font-size:15px;color:#2C2C2C;">Your invite code:</p>
      <div style="text-align:center;margin:20px 0;">
        <span style="display:inline-block;font-family:monospace;font-size:24px;font-weight:bold;letter-spacing:4px;padding:12px 24px;background:#FAF8F5;border-radius:12px;color:#B8860B;">${inviteCode}</span>
      </div>
      <div style="text-align:center;margin:24px 0;">
        <a href="${registerUrl}" style="display:inline-block;padding:12px 32px;background:#B8860B;color:#FFFFFF;text-decoration:none;border-radius:12px;font-weight:600;font-size:15px;">Create Your Account</a>
      </div>
    `),
  });
}

// ---------------------------------------------------------------------------
// Password Reset Email
// ---------------------------------------------------------------------------

export async function sendPasswordResetEmail(to: string, resetToken: string) {
  const resetUrl = `${APP_URL}/reset-password?token=${resetToken}`;

  return sendEmail({
    to,
    subject: "Reset your Trova password",
    html: baseTemplate(`
      <h2 style="font-size:20px;color:#2C2C2C;margin:0 0 16px;">Password Reset</h2>
      <p style="font-size:15px;color:#2C2C2C;">We received a request to reset your password. Click the button below to choose a new one.</p>
      <div style="text-align:center;margin:24px 0;">
        <a href="${resetUrl}" style="display:inline-block;padding:12px 32px;background:#B8860B;color:#FFFFFF;text-decoration:none;border-radius:12px;font-weight:600;font-size:15px;">Reset Password</a>
      </div>
      <p style="font-size:13px;color:#8C8C8C;">This link expires in 1 hour. If you didn't request this, you can ignore this email.</p>
    `),
  });
}

// ---------------------------------------------------------------------------
// Welcome Email
// ---------------------------------------------------------------------------

export async function sendWelcomeEmail(to: string, username: string) {
  return sendEmail({
    to,
    subject: "Welcome to Trova",
    html: baseTemplate(`
      <h2 style="font-size:20px;color:#2C2C2C;margin:0 0 16px;">Welcome, @${username}</h2>
      <p style="font-size:15px;color:#2C2C2C;">Your account is ready. Start exploring the marketplace, connect with trusted members, and find something extraordinary.</p>
      <div style="text-align:center;margin:24px 0;">
        <a href="${APP_URL}" style="display:inline-block;padding:12px 32px;background:#B8860B;color:#FFFFFF;text-decoration:none;border-radius:12px;font-weight:600;font-size:15px;">Enter Trova</a>
      </div>
    `),
  });
}

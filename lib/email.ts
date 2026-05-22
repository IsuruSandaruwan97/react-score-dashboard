import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT ?? '587'),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
})

export async function sendInviteEmail({
  to,
  fullName,
  invitedByName,
  siteName,
  joinUrl,
}: {
  to: string
  fullName: string
  invitedByName: string
  siteName: string
  joinUrl: string
}) {
  const from = process.env.SMTP_FROM ?? `${siteName} <noreply@example.com>`
  await transporter.sendMail({
    from,
    to,
    subject: `You've been invited to ${siteName}`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px 24px;background:#1a0a0a;color:#fff;border-radius:16px">
        <div style="font-size:22px;font-weight:800;letter-spacing:0.06em;color:#ec5751;margin-bottom:24px">${siteName}</div>
        <h2 style="margin:0 0 12px;font-size:20px;font-weight:700">You're invited!</h2>
        <p style="margin:0 0 24px;font-size:14px;color:rgba(255,255,255,0.7);line-height:1.6">
          Hi ${fullName},<br><br>
          <strong>${invitedByName}</strong> has invited you to join <strong>${siteName}</strong> as an admin.<br>
          Click the button below to set your password and get access to your account.<br>
          This invitation link expires in <strong>24 hours</strong>.
        </p>
        <a href="${joinUrl}" style="display:inline-block;padding:13px 28px;background:#ec5751;color:#fff;border-radius:10px;font-weight:700;font-size:14px;text-decoration:none">
          Accept Invitation
        </a>
        <p style="margin:24px 0 0;font-size:12px;color:rgba(255,255,255,0.4)">
          If you weren't expecting this invitation, you can safely ignore this email.
        </p>
      </div>
    `,
  })
}

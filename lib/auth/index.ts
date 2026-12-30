import { betterAuth } from 'better-auth'
import nodemailer from 'nodemailer'
import { pool } from '@/lib/db/pool'

/** Public URL of the app. Read at runtime, so the Docker image is not tied to a domain. */
export const APP_URL = process.env.BETTER_AUTH_URL ?? 'http://localhost:3000'

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT ?? '587'),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
})

export const auth = betterAuth({
  database: pool,
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: APP_URL,
  basePath: '/api/auth',
  emailAndPassword: {
    enabled: true,
    // Accounts are only created by accepting an invite (app/api/invites/accept).
    disableSignUp: true,
    autoSignIn: true,
    sendResetPassword: async ({ user, url }) => {
      let siteName = 'BLOCKBOARD'
      try {
        const result = await pool.query('SELECT site_title FROM site_config LIMIT 1')
        siteName = result.rows[0]?.site_title ?? 'BLOCKBOARD'
      } catch { /* use default */ }

      const from = process.env.SMTP_FROM || `${siteName} <noreply@example.com>`
      await transporter.sendMail({
        from,
        to: user.email,
        subject: `Reset your ${siteName} password`,
        html: `
          <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px 24px;background:#1a0a0a;color:#fff;border-radius:16px">
            <div style="font-size:22px;font-weight:800;letter-spacing:0.06em;color:#ec5751;margin-bottom:24px">${siteName}</div>
            <h2 style="margin:0 0 12px;font-size:20px;font-weight:700">Reset your password</h2>
            <p style="margin:0 0 24px;font-size:14px;color:rgba(255,255,255,0.7);line-height:1.6">
              Someone requested a password reset for your ${siteName} account (<b>${user.email}</b>).<br>
              Click the button below to choose a new password. This link expires in 1 hour.
            </p>
            <a href="${url}" style="display:inline-block;padding:13px 28px;background:#ec5751;color:#fff;border-radius:10px;font-weight:700;font-size:14px;text-decoration:none">
              Reset Password
            </a>
            <p style="margin:24px 0 0;font-size:12px;color:rgba(255,255,255,0.4)">
              If you didn't request this, you can safely ignore this email.
            </p>
          </div>
        `,
      })
    },
  },
  user: {
    additionalFields: {
      role: {
        type: 'string',
        required: true,
        defaultValue: 'admin',
        input: false,
      },
      is_active: {
        type: 'boolean',
        required: true,
        defaultValue: true,
        input: false,
      },
      last_active_at: {
        type: 'date',
        required: false,
        input: false,
      },
      avatar_url: {
        type: 'string',
        required: false,
        input: false,
      },
      background_color: {
        type: 'string',
        required: false,
        input: false,
      },
    },
  },
  advanced: {
    generateId: () => crypto.randomUUID(),
    defaultCookieAttributes: {
      secure: APP_URL.startsWith('https://'),
      sameSite: 'lax',
    },
  },
  socialProviders: {
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET ? {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        disableSignUp: true,
      },
    } : {}),
  },
})

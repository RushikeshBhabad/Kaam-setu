import nodemailer from 'nodemailer';
import config from '../config';

// Create transporter
const transporter = nodemailer.createTransport({
  host: config.email.host,
  port: config.email.port,
  secure: config.email.port === 465, // true for 465, false for other ports
  auth: {
    user: config.email.user,
    pass: config.email.pass,
  },
});

// Verify transporter connection
export const verifyEmailConnection = async (): Promise<boolean> => {
  try {
    if (!config.email.user || !config.email.pass) {
      console.log('📧 Email not configured - OTP will be logged to console');
      return false;
    }
    await transporter.verify();
    console.log('✅ Email service connected');
    return true;
  } catch (error) {
    console.log('⚠️ Email service not available - OTP will be logged to console');
    return false;
  }
};

// Email templates
const getOTPEmailTemplate = (otp: string, purpose: string) => {
  const purposeText = purpose === 'register' 
    ? 'verify your email address' 
    : purpose === 'login'
    ? 'login to your account'
    : 'reset your password';

  return {
    subject: `Your KaamSetu Verification Code: ${otp}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Email Verification</title>
      </head>
      <body style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f4f5; margin: 0; padding: 20px;">
        <div style="max-width: 600px; margin: 0 auto; background-color: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); padding: 30px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 28px;">🛠️ KaamSetu</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 14px;">Urban Skilled Workers Platform</p>
          </div>
          
          <!-- Content -->
          <div style="padding: 40px 30px;">
            <h2 style="color: #1f2937; margin: 0 0 20px 0; font-size: 22px;">Verify Your Email</h2>
            <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin: 0 0 30px 0;">
              Use the following verification code to ${purposeText}. This code will expire in ${config.otp.expiryMinutes} minutes.
            </p>
            
            <!-- OTP Box -->
            <div style="background-color: #f8fafc; border: 2px dashed #e2e8f0; border-radius: 12px; padding: 30px; text-align: center; margin: 0 0 30px 0;">
              <p style="color: #64748b; font-size: 14px; margin: 0 0 10px 0; text-transform: uppercase; letter-spacing: 1px;">Your Verification Code</p>
              <div style="font-size: 36px; font-weight: bold; color: #2563eb; letter-spacing: 8px; font-family: 'Courier New', monospace;">
                ${otp}
              </div>
            </div>
            
            <p style="color: #6b7280; font-size: 14px; line-height: 1.6; margin: 0;">
              If you didn't request this code, you can safely ignore this email. Someone might have entered your email address by mistake.
            </p>
          </div>
          
          <!-- Footer -->
          <div style="background-color: #f8fafc; padding: 20px 30px; text-align: center; border-top: 1px solid #e5e7eb;">
            <p style="color: #9ca3af; font-size: 12px; margin: 0;">
              © ${new Date().getFullYear()} KaamSetu. All rights reserved.
            </p>
            <p style="color: #9ca3af; font-size: 12px; margin: 10px 0 0 0;">
              This is an automated email. Please do not reply.
            </p>
          </div>
        </div>
      </body>
      </html>
    `,
    text: `
KaamSetu - Email Verification

Your verification code is: ${otp}

Use this code to ${purposeText}. This code will expire in ${config.otp.expiryMinutes} minutes.

If you didn't request this code, you can safely ignore this email.

© ${new Date().getFullYear()} KaamSetu. All rights reserved.
    `,
  };
};

const getBookingConfirmationTemplate = (booking: any) => {
  return {
    subject: `Booking Confirmed - ${booking.bookingNumber}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Booking Confirmation</title>
      </head>
      <body style="font-family: 'Segoe UI', sans-serif; background-color: #f4f4f5; padding: 20px;">
        <div style="max-width: 600px; margin: 0 auto; background-color: white; border-radius: 12px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); padding: 30px; text-align: center;">
            <h1 style="color: white; margin: 0;">🛠️ KaamSetu</h1>
          </div>
          <div style="padding: 30px;">
            <h2 style="color: #22c55e; margin: 0 0 20px 0;">✅ Booking Confirmed!</h2>
            <p style="color: #4b5563;">Your booking has been confirmed. Here are the details:</p>
            
            <div style="background-color: #f8fafc; border-radius: 8px; padding: 20px; margin: 20px 0;">
              <p><strong>Booking ID:</strong> ${booking.bookingNumber}</p>
              <p><strong>Service:</strong> ${booking.serviceType?.name || 'Service'}</p>
              <p><strong>Provider:</strong> ${booking.provider?.businessName || 'Provider'}</p>
              <p><strong>Date:</strong> ${new Date(booking.scheduledDate).toLocaleDateString()}</p>
              <p><strong>Time Slot:</strong> ${booking.timeSlot}</p>
              <p><strong>Address:</strong> ${booking.serviceAddress}, ${booking.serviceCity}</p>
            </div>
            
            <p style="color: #6b7280;">The provider will contact you shortly. You can track your booking in the app.</p>
          </div>
        </div>
      </body>
      </html>
    `,
    text: `Booking Confirmed - ${booking.bookingNumber}`,
  };
};

// Send email functions
export const sendOTPEmail = async (email: string, otp: string, purpose: string): Promise<boolean> => {
  try {
    // If email is not configured, log to console
    if (!config.email.user || !config.email.pass) {
      console.log('\n' + '='.repeat(50));
      console.log(`📧 EMAIL VERIFICATION OTP`);
      console.log(`📬 To: ${email}`);
      console.log(`🔐 OTP: ${otp}`);
      console.log(`📝 Purpose: ${purpose}`);
      console.log(`⏰ Expires in: ${config.otp.expiryMinutes} minutes`);
      console.log('='.repeat(50) + '\n');
      return true;
    }

    const template = getOTPEmailTemplate(otp, purpose);
    
    await transporter.sendMail({
      from: config.email.from,
      to: email,
      subject: template.subject,
      html: template.html,
      text: template.text,
    });

    console.log(`📧 OTP email sent to ${email}`);
    return true;
  } catch (error) {
    console.error('Failed to send OTP email:', error);
    // Fallback to console
    console.log('\n' + '='.repeat(50));
    console.log(`📧 EMAIL VERIFICATION OTP (Fallback)`);
    console.log(`📬 To: ${email}`);
    console.log(`🔐 OTP: ${otp}`);
    console.log(`📝 Purpose: ${purpose}`);
    console.log('='.repeat(50) + '\n');
    return true;
  }
};

export const sendBookingConfirmation = async (email: string, booking: any): Promise<boolean> => {
  try {
    if (!config.email.user || !config.email.pass) {
      console.log(`📧 Booking confirmation would be sent to ${email}`);
      return true;
    }

    const template = getBookingConfirmationTemplate(booking);
    
    await transporter.sendMail({
      from: config.email.from,
      to: email,
      subject: template.subject,
      html: template.html,
      text: template.text,
    });

    console.log(`📧 Booking confirmation sent to ${email}`);
    return true;
  } catch (error) {
    console.error('Failed to send booking confirmation:', error);
    return false;
  }
};

export default {
  verifyEmailConnection,
  sendOTPEmail,
  sendBookingConfirmation,
};

const functions = require("firebase-functions/v1");
const admin = require("firebase-admin");
const nodemailer = require("nodemailer");

admin.initializeApp();
const db = admin.firestore();

// ── Nodemailer transporter ────────────────────────────────
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "chso.obi.swu@phinmaed.com",
    pass: "gizz wish mrmt grrz",
  },
});

// ── Send OTP ──────────────────────────────────────────────
exports.sendOTP = functions
  .region("asia-southeast1")
  .https.onCall(async (data, context) => {
    const email = data.email;
    if (!email)
      throw new functions.https.HttpsError("invalid-argument", "Email is required.");

    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    const expiresAt = Date.now() + 10 * 60 * 1000;

    await db.collection("otps").doc(email).set({ otp, expiresAt });

    await transporter.sendMail({
      from: `"JeepLink" <chso.obi.swu@phinmaed.com>`,
      to: email,
      subject: "Your JeepLink Verification Code",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
          <h2 style="color: #003196;">JeepLink Verification</h2>
          <p>Use the code below to reset your password. It expires in <strong>10 minutes</strong>.</p>
          <div style="font-size: 2.5rem; font-weight: bold; letter-spacing: 12px;
                      color: #003196; text-align: center; padding: 24px 0;">
            ${otp}
          </div>
          <p style="color: #888; font-size: 0.85rem;">
            If you didn't request this, you can safely ignore this email.
          </p>
        </div>
      `,
    });

    return { success: true };
  });

// ── Verify OTP ────────────────────────────────────────────
exports.verifyOTP = functions
  .region("asia-southeast1")
  .https.onCall(async (data, context) => {
    const { email, otp } = data;
    if (!email || !otp)
      throw new functions.https.HttpsError("invalid-argument", "Email and OTP are required.");

    const doc = await db.collection("otps").doc(email).get();
    if (!doc.exists)
      throw new functions.https.HttpsError("not-found", "No OTP found for this email.");

    const { otp: storedOtp, expiresAt } = doc.data();

    if (Date.now() > expiresAt)
      throw new functions.https.HttpsError("deadline-exceeded", "OTP has expired.");

    if (otp !== storedOtp)
      throw new functions.https.HttpsError("unauthenticated", "Incorrect OTP.");

    await db.collection("otps").doc(email).delete();

    const user = await admin.auth().getUserByEmail(email);
    const customToken = await admin.auth().createCustomToken(user.uid);

    return { success: true, customToken };
  });
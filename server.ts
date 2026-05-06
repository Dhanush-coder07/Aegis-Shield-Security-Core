import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route for sending OTP
  app.post("/api/send-otp", async (req, res) => {
    const { email, code } = req.body;

    if (!email || !code) {
      return res.status(400).json({ error: "Email and code are required" });
    }

    // Configure transporter
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: parseInt(process.env.SMTP_PORT || "587"),
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    try {
      if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
        console.log("-----------------------------------------");
        console.log(`[SIMULATED EMAIL] To: ${email}`);
        console.log(`[CODE]: ${code}`);
        console.log("Set SMTP_USER and SMTP_PASS in secrets for real delivery.");
        console.log("-----------------------------------------");
        return res.json({ 
          success: true, 
          message: "OTP sent via simulated channel (check server logs).",
          simulated: true 
        });
      }

      await transporter.sendMail({
        from: process.env.SMTP_FROM || '"Aegis Security" <noreply@aegis.shield>',
        to: email,
        subject: "Your Aegis Access Key",
        text: `Your Aegis access key is: ${code}. It will expire in 10 minutes.`,
        html: `
          <div style="font-family: sans-serif; padding: 20px; background: #020617; color: #f8fafc; border-radius: 10px;">
            <h1 style="color: #3b82f6; text-transform: uppercase; letter-spacing: 2px;">Identity Clearance</h1>
            <p style="font-size: 14px; color: #94a3b8;">A secure access request was initiated for your identity mesh.</p>
            <div style="background: #0f172a; padding: 30px; border-radius: 8px; text-align: center; border: 1px solid #1e293b; margin: 20px 0;">
              <span style="font-family: monospace; font-size: 32px; font-bold: 900; letter-spacing: 5px; color: #ffffff;">${code}</span>
            </div>
            <p style="font-size: 11px; color: #475569; text-transform: uppercase;">This code expires in 10 minutes. If you did not request this, please activate lockdown immediately.</p>
          </div>
        `,
      });

      res.json({ success: true, message: "OTP sent successfully to " + email });
    } catch (error) {
      console.error("Mailing Error:", error);
      res.status(500).json({ error: "Failed to transmit OTP. Please check SMTP configuration." });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

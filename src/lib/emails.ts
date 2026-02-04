import nodemailer from "nodemailer";

export const sendEmail = async (to: string, subject: string, html: string) => {
  const host = "smtp.gmail.com";
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;
  const port = Number(process.env.SMTP_PORT || 587);
  const from = process.env.EMAIL_FROM;

  if (!host || !user || !pass) {
    console.log("Credentials not get");
    return;
  }

  const transporter = nodemailer.createTransport({
    host,
    port: 587,
    secure: false,
    auth: {
      user,
      pass,
    },
  });

  await transporter.sendMail({
    from,
    to,
    subject,
    html,
  });
};

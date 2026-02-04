import QRCode from "qrcode";

const otpAuthUrl = process.argv[2];

if (!otpAuthUrl) {
  throw new Error("Pass otpAuthurl as argument");
}

async function main() {
  await QRCode.toFile("optQR.png", otpAuthUrl);
  console.log("QR code generated");
}

main().catch((err) => {
  console.error("error", err);
  process.exit(1);
});

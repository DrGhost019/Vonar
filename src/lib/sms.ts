export interface SmsResult {
  sent: boolean;
  provider: string;
  devCode?: string;
}

export async function sendOtpSms(phone: string, code: string): Promise<SmsResult> {
  const provider = (process.env.SMS_PROVIDER || "console").toLowerCase();

  if (provider === "kavenegar" && process.env.KAVENEGAR_API_KEY) {
    const template = process.env.KAVENEGAR_TEMPLATE || "vonar-otp";
    const url = `https://api.kavenegar.com/v1/${process.env.KAVENEGAR_API_KEY}/verify/lookup.json?receptor=${encodeURIComponent(
      phone
    )}&token=${encodeURIComponent(code)}&template=${encodeURIComponent(template)}`;
    const res = await fetch(url);
    return { sent: res.ok, provider: "kavenegar" };
  }

  if (provider === "smsir" && process.env.SMSIR_API_KEY && process.env.SMSIR_TEMPLATE_ID) {
    const res = await fetch("https://api.sms.ir/v1/send/verify", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.SMSIR_API_KEY,
      },
      body: JSON.stringify({
        mobile: phone,
        templateId: Number(process.env.SMSIR_TEMPLATE_ID),
        parameters: [{ name: "CODE", value: code }],
      }),
    });
    return { sent: res.ok, provider: "smsir" };
  }

  // Console/Dev fallback
  console.log(`\n[VONAR OTP] Phone: ${phone} | Code: ${code}\n`);
  return {
    sent: true,
    provider: "console",
    devCode: process.env.NODE_ENV !== "production" ? code : undefined,
  };
}

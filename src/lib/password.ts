const WEAK_PASSWORDS = new Set([
  "12345678",
  "123456789",
  "1234567890",
  "password",
  "password123",
  "qwerty123",
  "11111111",
  "00000000",
  "vonar123",
  "yalda1405",
]);

export function validatePasswordStrength(password: string): string | null {
  if (!password || password.length < 8) {
    return "رمز عبور باید حداقل ۸ کاراکتر باشد.";
  }
  if (password.length > 72) {
    return "رمز عبور نمی‌تواند بیشتر از ۷۲ کاراکتر باشد.";
  }
  if (WEAK_PASSWORDS.has(password.toLowerCase())) {
    return "این رمز عبور بیش از حد ساده و رایج است؛ لطفاً رمز قوی‌تری انتخاب کنید.";
  }
  if (/^(.)\1+$/.test(password)) {
    return "رمز عبور نباید از یک کاراکتر تکراری تشکیل شده باشد.";
  }
  return null;
}

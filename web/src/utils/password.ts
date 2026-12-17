// Validasi password sesuai F-08 f dan TC-AUT-04

export const PASSWORD_RULE_MESSAGE = 'Password minimal 8 karakter dan harus memuat huruf dan angka';

/** Memeriksa apakah password minimal 8 karakter serta memuat huruf dan angka */
export function isValidPassword(password: string): boolean {
  return password.length >= 8 && /[A-Za-z]/.test(password) && /\d/.test(password);
}

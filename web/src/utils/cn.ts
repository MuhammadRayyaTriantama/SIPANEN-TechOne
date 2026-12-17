import { clsx, type ClassValue } from 'clsx';

/** Menggabungkan kelas CSS secara kondisional */
export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}

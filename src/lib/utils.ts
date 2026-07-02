import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** Merge Tailwind classes safely */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Sleep helper */
export const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

/** Deep clone */
export const deepClone = <T>(obj: T): T => JSON.parse(JSON.stringify(obj))

/** Truncate string */
export const truncate = (str: string, n: number) =>
  str.length > n ? `${str.slice(0, n - 1)}…` : str

/** Generate unique ID */
export const uid = () => crypto.randomUUID()

/** Clamp number */
export const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max)

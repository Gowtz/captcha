import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date))
}

export function formatScore(score: number) {
  return `${Math.round(score * 100)}%`
}

export function getRiskLevel(score: number): 'LOW' | 'MEDIUM' | 'HIGH' {
  if (score >= 0.7) return 'LOW'
  if (score >= 0.3) return 'MEDIUM'
  return 'HIGH'
}

export function getRiskColor(risk: string) {
  switch (risk) {
    case 'LOW':
      return 'text-green-600 bg-green-50'
    case 'MEDIUM':
      return 'text-yellow-600 bg-yellow-50'
    case 'HIGH':
      return 'text-red-600 bg-red-50'
    default:
      return 'text-gray-600 bg-gray-50'
  }
}

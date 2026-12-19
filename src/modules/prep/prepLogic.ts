import {
  minutesToTime24,
  nextOccurrenceOfTime24,
  time24ToMinutes,
} from '../../core/formatters';
import type { PrepData } from '../../core/storage/types';

export interface ComputedPrepSchedule {
  departureTime24: string;
  departureDate: Date;
  bedtime75Time24: string;
  bedtime90Time24: string;
  recommendedBedtime24: string;
  recommendedBedtimeDate: Date;
  sleepAdequacy: {
    hoursAvailable: number;
    status: 'optimal' | 'borderline' | 'insufficient';
    label: string;
  };
}

export function computePrepSchedule(prep: PrepData, now = new Date()): ComputedPrepSchedule {
  const targetMin = time24ToMinutes(prep.targetTime24);
  const departureMin = targetMin - prep.commuteMinutes - prep.safetyBufferMinutes;
  const departureTime24 = minutesToTime24(departureMin);
  const departureDate = nextOccurrenceOfTime24(departureTime24, now);

  // Sleep cycles based on customWakeTime24 (+15 min sleep onset)
  const wakeMin = time24ToMinutes(prep.customWakeTime24);
  const bedtime75Time24 = minutesToTime24(wakeMin - (7.5 * 60 + 15));
  const bedtime90Time24 = minutesToTime24(wakeMin - (9 * 60 + 15));

  const recommendedBedtime24 =
    prep.preferredSleepHours === 9 ? bedtime90Time24 : bedtime75Time24;
  const recommendedBedtimeDate = nextOccurrenceOfTime24(recommendedBedtime24, now);

  // Check adequacy if user goes to sleep right now until next customWakeTime24
  const nextWake = nextOccurrenceOfTime24(prep.customWakeTime24, now);
  const availableMin = Math.max(0, (nextWake.getTime() - now.getTime()) / 60000 - 15);
  const hoursAvailable = Math.round((availableMin / 60) * 10) / 10;

  let status: 'optimal' | 'borderline' | 'insufficient' = 'optimal';
  let label = 'كافي لدورات نوم كاملة';
  if (hoursAvailable < 6) {
    status = 'insufficient';
    label = 'أقل من الحد الموصى به';
  } else if (hoursAvailable < 7.2) {
    status = 'borderline';
    label = 'نوم متوسط (4 دورات تقريباً)';
  }

  return {
    departureTime24,
    departureDate,
    bedtime75Time24,
    bedtime90Time24,
    recommendedBedtime24,
    recommendedBedtimeDate,
    sleepAdequacy: {
      hoursAvailable,
      status,
      label,
    },
  };
}

export interface ParsedPrepMessage {
  extractedTime24: string | null;
  tasks: string[];
}

export function parsePrepMessage(raw: string): ParsedPrepMessage {
  const text = raw.trim();
  if (!text) return { extractedTime24: null, tasks: [] };

  let extractedTime24: string | null = null;

  // Match HH:MM with optional Arabic/English AM/PM (ص/م/AM/PM)
  const colonMatch = text.match(/\b(\d{1,2}):(\d{2})\s*(ص|م|صباحا|صباحاً|مساء|مساءً|am|pm)?/i);
  if (colonMatch) {
    let h = Number(colonMatch[1]);
    const m = Number(colonMatch[2]);
    const mer = (colonMatch[3] || '').toLowerCase();
    if (m >= 0 && m < 60 && h >= 0 && h <= 23) {
      if ((mer.startsWith('م') || mer === 'pm') && h < 12) h += 12;
      if ((mer.startsWith('ص') || mer === 'am') && h === 12) h = 0;
      extractedTime24 = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }
  } else {
    // Match "الساعة 7" or "الساعه 8 صباحا"
    const arHourMatch = text.match(/الساع[ةه]\s*(\d{1,2})\s*(ص|م|صباحا|صباحاً|مساء|مساءً)?/);
    if (arHourMatch) {
      let h = Number(arHourMatch[1]);
      const mer = arHourMatch[2] || '';
      if (mer.startsWith('م') && h < 12) h += 12;
      if (mer.startsWith('ص') && h === 12) h = 0;
      if (h >= 0 && h <= 23) {
        extractedTime24 = `${String(h).padStart(2, '0')}:00`;
      }
    }
  }

  // Extract bullet / numbered / short actionable lines
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/^[-*•\d.)\s]+/, '').trim())
    .filter((l) => l.length >= 3 && l.length <= 90);

  const uniqueTasks = Array.from(new Set(lines)).slice(0, 12);

  return {
    extractedTime24,
    tasks: uniqueTasks,
  };
}

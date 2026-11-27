export interface ValidationResult<T> {
  valid: boolean;
  data?: T;
  error?: string;
}

export function validateCoordinates(latRaw: unknown, lngRaw: unknown): ValidationResult<{ lat: number; lng: number }> {
  const lat = Number(latRaw);
  const lng = Number(lngRaw);

  if (latRaw === undefined || lngRaw === undefined || latRaw === '' || lngRaw === '') {
    return { valid: false, error: 'Latitude and longitude are required.' };
  }

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return { valid: false, error: 'Latitude and longitude must be valid finite numbers.' };
  }

  if (lat < -90 || lat > 90) {
    return { valid: false, error: 'Latitude must be between -90 and 90 degrees.' };
  }

  if (lng < -180 || lng > 180) {
    return { valid: false, error: 'Longitude must be between -180 and 180 degrees.' };
  }

  return { valid: true, data: { lat, lng } };
}

export function validateHours(hoursRaw: unknown, defaultHours: number, maxHours: number): ValidationResult<number> {
  if (hoursRaw === undefined || hoursRaw === '') {
    return { valid: true, data: defaultHours };
  }

  const hours = Number(hoursRaw);
  if (!Number.isInteger(hours) || hours < 1 || hours > maxHours) {
    return {
      valid: false,
      error: `Hours must be an integer between 1 and ${maxHours}.`,
    };
  }

  return { valid: true, data: hours };
}

export function validateDateRange(
  startRaw: unknown,
  endRaw: unknown
): ValidationResult<{ startTime?: string; endTime?: string }> {
  if (!startRaw && !endRaw) {
    return { valid: true, data: {} };
  }

  if ((startRaw && !endRaw) || (!startRaw && endRaw)) {
    return { valid: false, error: 'Both startTime and endTime must be provided together.' };
  }

  const start = new Date(String(startRaw));
  const end = new Date(String(endRaw));

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return { valid: false, error: 'startTime and endTime must be valid ISO-8601 date strings.' };
  }

  if (start >= end) {
    return { valid: false, error: 'startTime must be earlier than endTime.' };
  }

  const diffDays = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);
  if (diffDays > 30) {
    return { valid: false, error: 'Historical date range cannot exceed 30 days.' };
  }

  return {
    valid: true,
    data: {
      startTime: start.toISOString(),
      endTime: end.toISOString(),
    },
  };
}

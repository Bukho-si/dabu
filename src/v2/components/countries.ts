// Presentation defaults only; the database validates every value.
export const COUNTRIES = [
  { code: 'ZA', name: 'South Africa', currency: 'ZAR', timezone: 'Africa/Johannesburg' },
  { code: 'ZW', name: 'Zimbabwe', currency: 'USD', timezone: 'Africa/Harare' },
  { code: 'BW', name: 'Botswana', currency: 'BWP', timezone: 'Africa/Gaborone' },
  { code: 'NA', name: 'Namibia', currency: 'NAD', timezone: 'Africa/Windhoek' },
  { code: 'LS', name: 'Lesotho', currency: 'LSL', timezone: 'Africa/Maseru' },
  { code: 'SZ', name: 'Eswatini', currency: 'SZL', timezone: 'Africa/Mbabane' },
  { code: 'MZ', name: 'Mozambique', currency: 'MZN', timezone: 'Africa/Maputo' },
  { code: 'ZM', name: 'Zambia', currency: 'ZMW', timezone: 'Africa/Lusaka' },
  { code: 'MW', name: 'Malawi', currency: 'MWK', timezone: 'Africa/Blantyre' },
] as const;

export function friendlyError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('not found')) return 'We could not find that code. Check it and try again.';
  if (m.includes('expired')) return 'This code has expired. Ask your treasurer for a new one.';
  if (m.includes('been used')) return 'This code has already been used. Ask your treasurer for a new one.';
  if (m.includes('not valid')) return 'This code is no longer valid. Ask your treasurer for a new one.';
  if (m.includes('not authenticated')) return 'Your session ended. Please sign in again.';
  if (m.includes('not allowed')) return 'You do not have permission to do that in this group.';
  if (m.includes('name must be')) return 'Group name must be 2 to 80 characters.';
  return message;
}

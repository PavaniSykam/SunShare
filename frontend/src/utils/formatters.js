export const INSTALLATION_TYPES = [
  { value: 'ROOFTOP_SOLAR', label: 'Rooftop Solar' },
  { value: 'COMMUNITY_SOLAR', label: 'Community Solar' },
  { value: 'SMALL_WIND', label: 'Small Wind' },
  { value: 'BIOGAS', label: 'Biogas' },
  { value: 'OTHER', label: 'Other' }
];

export const POST_CATEGORIES = [
  { value: 'GROUP_PURCHASING', label: 'Group Purchasing' },
  { value: 'ENERGY_SAVING', label: 'Energy Saving' },
  { value: 'COMMUNITY_UPDATE', label: 'Community Update' }
];

export function formatEnumLabel(value) {
  if (!value) return '-';
  return String(value)
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function formatNumber(value, decimals = 2) {
  if (value === null || value === undefined || value === '') return '0.00';
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  return num.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

export function formatPeriod(year, month) {
  if (!year || !month) return '-';
  return `${year}-${String(month).padStart(2, '0')}`;
}

export function formatDateTime(isoString) {
  if (!isoString) return '-';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString();
}

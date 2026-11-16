export const DOCUMENT_PREFIX = "Document — ";
export const DOCUMENT_CATEGORIES = ["Plans & drawings", "Receipts", "Warranties", "Manuals", "Insurance", "Contracts & providers", "Other"] as const;
export const PROVIDER_SERVICES = ["Pest control", "Alarm & security", "HVAC", "Lawn & landscaping", "Pool & spa", "Plumbing", "Electrical", "Cleaning", "Other"] as const;
export function isProviderRecord(title: string) { return title.startsWith(`${DOCUMENT_PREFIX}Contracts & providers: `); }
export const DOCUMENT_ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,.heic,.doc,.docx,.xls,.xlsx,.csv,.txt,.odt,.ods,.zip";
export function isCabinetRecord(title: string) { return title.startsWith(DOCUMENT_PREFIX); }
export function isCabinetFile(name: string) {
  return /\.(pdf|jpe?g|png|webp|heic|docx?|xlsx?|csv|txt|odt|ods|zip)$/i.test(name);
}
export function isWarrantyRecord(title: string) { return title.startsWith(`${DOCUMENT_PREFIX}Warranties: `); }

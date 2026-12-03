import { cctsConfig } from "../data/plants";

const STORAGE_KEY = "nimbus.settings.v1";

export const defaultSettings = { ...cctsConfig, updatedAt: null };

export function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...defaultSettings, ...JSON.parse(raw) } : defaultSettings;
  } catch {
    return defaultSettings;
  }
}

export function saveSettings(settings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export function clearSettings() {
  localStorage.removeItem(STORAGE_KEY);
}

export function getHeadline(compliance, settings) {
  return compliance.find((c) => c.year === settings.headlineYear) ?? compliance[compliance.length - 1];
}

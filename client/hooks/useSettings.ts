import { useState, useEffect, useCallback } from "react";
import { Settings } from "@/types";
import { getSettings, saveSettings } from "@/lib/storage";

const DEFAULT_SETTINGS: Settings = {
  displayName: "User",
  defaultSignature: false,
  scheduledNotifications: true,
};

export function useSettings() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  const loadSettings = useCallback(async () => {
    const data = await getSettings();
    setSettings(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const updateSettings = useCallback(
    async (updates: Partial<Settings>) => {
      const updated = { ...settings, ...updates };
      setSettings(updated);
      await saveSettings(updated);
    },
    [settings]
  );

  return {
    settings,
    loading,
    updateSettings,
  };
}

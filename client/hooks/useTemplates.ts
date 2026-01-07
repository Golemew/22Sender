import { useState, useEffect, useCallback } from "react";
import { Template } from "@/types";
import { getTemplates, saveTemplates, generateId } from "@/lib/storage";

export function useTemplates() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadTemplates = useCallback(async () => {
    const data = await getTemplates();
    setTemplates(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await loadTemplates();
    setRefreshing(false);
  }, [loadTemplates]);

  const addTemplate = useCallback(
    async (template: Omit<Template, "id" | "createdAt" | "updatedAt">) => {
      const now = new Date().toISOString();
      const newTemplate: Template = {
        ...template,
        id: generateId(),
        createdAt: now,
        updatedAt: now,
      };
      const updated = [...templates, newTemplate];
      setTemplates(updated);
      await saveTemplates(updated);
      return newTemplate;
    },
    [templates]
  );

  const updateTemplate = useCallback(
    async (id: string, updates: Partial<Template>) => {
      const updated = templates.map((t) =>
        t.id === id
          ? { ...t, ...updates, updatedAt: new Date().toISOString() }
          : t
      );
      setTemplates(updated);
      await saveTemplates(updated);
    },
    [templates]
  );

  const deleteTemplate = useCallback(
    async (id: string) => {
      const updated = templates.filter((t) => t.id !== id);
      setTemplates(updated);
      await saveTemplates(updated);
    },
    [templates]
  );

  const duplicateTemplate = useCallback(
    async (id: string) => {
      const original = templates.find((t) => t.id === id);
      if (original) {
        const now = new Date().toISOString();
        const duplicate: Template = {
          ...original,
          id: generateId(),
          name: `${original.name} (Copy)`,
          createdAt: now,
          updatedAt: now,
        };
        const updated = [...templates, duplicate];
        setTemplates(updated);
        await saveTemplates(updated);
        return duplicate;
      }
    },
    [templates]
  );

  return {
    templates,
    loading,
    refreshing,
    refresh,
    addTemplate,
    updateTemplate,
    deleteTemplate,
    duplicateTemplate,
  };
}

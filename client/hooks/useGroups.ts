import { useState, useEffect, useCallback } from "react";
import { Group } from "@/types";
import { getGroups, saveGroups, generateId } from "@/lib/storage";

export function useGroups() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadGroups = useCallback(async () => {
    const data = await getGroups();
    setGroups(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await loadGroups();
    setRefreshing(false);
  }, [loadGroups]);

  const addGroup = useCallback(
    async (group: Omit<Group, "id" | "createdAt">) => {
      const newGroup: Group = {
        ...group,
        id: generateId(),
        createdAt: new Date().toISOString(),
      };
      const updated = [...groups, newGroup];
      setGroups(updated);
      await saveGroups(updated);
      return newGroup;
    },
    [groups]
  );

  const addMembersToGroup = useCallback(
    async (groupId: string, newContactIds: string[]) => {
      let updatedGroups: Group[] = [];
      setGroups((prev) => {
        updatedGroups = prev.map((g) => {
          if (g.id === groupId) {
            const combinedMemberIds = Array.from(new Set([...g.memberIds, ...newContactIds]));
            return { ...g, memberIds: combinedMemberIds };
          }
          return g;
        });
        return updatedGroups;
      });
      if (updatedGroups.length > 0) {
        await saveGroups(updatedGroups);
      }
    },
    []
  );

  const updateGroup = useCallback(
    async (id: string, updates: Partial<Group>) => {
      let updatedGroups: Group[] = [];
      setGroups((prev) => {
        updatedGroups = prev.map((g) =>
          g.id === id ? { ...g, ...updates } : g
        );
        return updatedGroups;
      });
      if (updatedGroups.length > 0) {
        await saveGroups(updatedGroups);
      }
    },
    []
  );

  const deleteGroup = useCallback(
    async (id: string) => {
      const updated = groups.filter((g) => g.id !== id);
      setGroups(updated);
      await saveGroups(updated);
    },
    [groups]
  );

  return {
    groups,
    loading,
    refreshing,
    refresh,
    addGroup,
    updateGroup,
    deleteGroup,
    addMembersToGroup,
  };
}

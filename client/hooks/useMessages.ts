import { useState, useEffect, useCallback } from "react";
import { Message } from "@/types";
import { getMessages, saveMessages, generateId } from "@/lib/storage";

export function useMessages() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadMessages = useCallback(async () => {
    const data = await getMessages();
    const sorted = data.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    setMessages(sorted);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await loadMessages();
    setRefreshing(false);
  }, [loadMessages]);

  const sendMessage = useCallback(
    async (message: Omit<Message, "id" | "createdAt">) => {
      const newMessage: Message = {
        ...message,
        id: generateId(),
        createdAt: new Date().toISOString(),
      };
      const updated = [newMessage, ...messages];
      setMessages(updated);
      await saveMessages(updated);
      return newMessage;
    },
    [messages]
  );

  const updateMessage = useCallback(
    async (id: string, updates: Partial<Message>) => {
      const updated = messages.map((m) =>
        m.id === id ? { ...m, ...updates } : m
      );
      setMessages(updated);
      await saveMessages(updated);
    },
    [messages]
  );

  const deleteMessage = useCallback(
    async (id: string) => {
      const updated = messages.filter((m) => m.id !== id);
      setMessages(updated);
      await saveMessages(updated);
    },
    [messages]
  );

  const retryMessage = useCallback(
    async (id: string) => {
      const updated = messages.map((m) =>
        m.id === id
          ? { ...m, status: "sent" as const, sentAt: new Date().toISOString() }
          : m
      );
      setMessages(updated);
      await saveMessages(updated);
    },
    [messages]
  );

  return {
    messages,
    loading,
    refreshing,
    refresh,
    sendMessage,
    updateMessage,
    deleteMessage,
    retryMessage,
  };
}

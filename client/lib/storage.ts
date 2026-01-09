import AsyncStorage from "@react-native-async-storage/async-storage";
import { Contact, Group, Template, Message, Settings } from "@/types";

const STORAGE_KEYS = {
  CONTACTS: "@mysender/contacts",
  GROUPS: "@mysender/groups",
  TEMPLATES: "@mysender/templates",
  MESSAGES: "@mysender/messages",
  SETTINGS: "@mysender/settings",
};

const DEFAULT_SETTINGS: Settings = {
  displayName: "User",
  defaultSignature: false,
  scheduledNotifications: true,
};

export async function getContacts(): Promise<Contact[]> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.CONTACTS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error("Error loading contacts:", error);
    return [];
  }
}

export async function saveContacts(contacts: Contact[]): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.CONTACTS, JSON.stringify(contacts));
  } catch (error) {
    console.error("Error saving contacts:", error);
  }
}

export async function getGroups(): Promise<Group[]> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.GROUPS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error("Error loading groups:", error);
    return [];
  }
}

export async function saveGroups(groups: Group[]): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(groups));
  } catch (error) {
    console.error("Error saving groups:", error);
  }
}

export async function getTemplates(): Promise<Template[]> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.TEMPLATES);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error("Error loading templates:", error);
    return [];
  }
}

export async function saveTemplates(templates: Template[]): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.TEMPLATES, JSON.stringify(templates));
  } catch (error) {
    console.error("Error saving templates:", error);
  }
}

export async function getMessages(): Promise<Message[]> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.MESSAGES);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error("Error loading messages:", error);
    return [];
  }
}

export async function saveMessages(messages: Message[]): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(messages));
  } catch (error) {
    console.error("Error saving messages:", error);
  }
}

export async function getSettings(): Promise<Settings> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.SETTINGS);
    return data ? { ...DEFAULT_SETTINGS, ...JSON.parse(data) } : DEFAULT_SETTINGS;
  } catch (error) {
    console.error("Error loading settings:", error);
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: Settings): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch (error) {
    console.error("Error saving settings:", error);
  }
}

export async function clearAllData(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([
      STORAGE_KEYS.CONTACTS,
      STORAGE_KEYS.GROUPS,
      STORAGE_KEYS.TEMPLATES,
      STORAGE_KEYS.MESSAGES,
    ]);
  } catch (error) {
    console.error("Error clearing data:", error);
  }
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

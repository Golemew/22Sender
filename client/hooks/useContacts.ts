import { useState, useEffect, useCallback } from "react";
import * as Contacts from "expo-contacts";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import { Platform, Alert, Linking } from "react-native";
import { Contact } from "@/types";
import { getContacts, saveContacts, generateId } from "@/lib/storage";

function normalizePhone(phone: string): string {
  return phone.replace(/[^\d+]/g, "");
}

function parsePhoneNumbers(text: string): string[] {
  const lines = text.split(/[\n,;]+/).map((line) => line.trim()).filter(Boolean);
  return lines.map(normalizePhone).filter((p) => p.length >= 7);
}

function parseCSV(content: string): { firstName: string; lastName: string; phone: string; email?: string }[] {
  const lines = content.split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) return [];
  
  const headerLine = lines[0].toLowerCase();
  const headers = headerLine.split(",").map((h) => h.trim());
  
  const firstNameIndex = headers.findIndex((h) => h.includes("first"));
  const lastNameIndex = headers.findIndex((h) => h.includes("last"));
  const phoneIndex = headers.findIndex((h) => h.includes("phone") || h.includes("mobile") || h.includes("tel"));
  const emailIndex = headers.findIndex((h) => h.includes("email") || h.includes("mail"));
  
  if (phoneIndex === -1) return [];
  
  const results: { firstName: string; lastName: string; phone: string; email?: string }[] = [];
  
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(",").map((v) => v.trim().replace(/^["']|["']$/g, ""));
    const phone = normalizePhone(values[phoneIndex] || "");
    if (phone.length >= 7) {
      results.push({
        firstName: values[firstNameIndex] || "Contact",
        lastName: values[lastNameIndex] || "",
        phone,
        email: values[emailIndex] || undefined,
      });
    }
  }
  
  return results;
}

export function useContacts() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadContacts = useCallback(async () => {
    const data = await getContacts();
    setContacts(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadContacts();
  }, [loadContacts]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await loadContacts();
    setRefreshing(false);
  }, [loadContacts]);

  const importContacts = useCallback(async () => {
    if (Platform.OS === "web") {
      Alert.alert(
        "Not Available",
        "Contact import is only available in Expo Go on your mobile device."
      );
      return [];
    }

    try {
      const { status, canAskAgain } = await Contacts.requestPermissionsAsync();

      if (status !== "granted") {
        if (!canAskAgain) {
          Alert.alert(
            "Permission Required",
            "Please enable contacts permission in Settings to import contacts.",
            [
              { text: "Cancel", style: "cancel" },
              {
                text: "Open Settings",
                onPress: async () => {
                  try {
                    await Linking.openSettings();
                  } catch {}
                },
              },
            ]
          );
        } else {
          Alert.alert(
            "Permission Denied",
            "Contacts permission is required to import your contacts."
          );
        }
        return [];
      }

      const { data } = await Contacts.getContactsAsync({
        fields: [
          Contacts.Fields.FirstName,
          Contacts.Fields.LastName,
          Contacts.Fields.PhoneNumbers,
          Contacts.Fields.Emails,
        ],
      });

      if (data.length > 0) {
        const newContacts: Contact[] = data
          .filter((c) => c.phoneNumbers && c.phoneNumbers.length > 0)
          .map((c) => ({
            id: generateId(),
            firstName: c.firstName || "Unknown",
            lastName: c.lastName || "",
            phone: c.phoneNumbers?.[0]?.number || "",
            email: c.emails?.[0]?.email,
            createdAt: new Date().toISOString(),
          }));

        const existingPhones = new Set(contacts.map((c) => c.phone));
        const uniqueNewContacts = newContacts.filter(
          (c) => !existingPhones.has(c.phone)
        );

        if (uniqueNewContacts.length > 0) {
          const updated = [...contacts, ...uniqueNewContacts];
          setContacts(updated);
          await saveContacts(updated);
          Alert.alert(
            "Contacts Imported",
            `Successfully imported ${uniqueNewContacts.length} new contact(s).`
          );
          return uniqueNewContacts;
        } else {
          Alert.alert(
            "No New Contacts",
            "All contacts have already been imported."
          );
          return [];
        }
      } else {
        Alert.alert("No Contacts", "No contacts found on your device.");
        return [];
      }
    } catch (error) {
      console.error("Error importing contacts:", error);
      Alert.alert("Error", "Failed to import contacts. Please try again.");
      return [];
    }
  }, [contacts]);

  const addContact = useCallback(
    async (contact: Omit<Contact, "id" | "createdAt">) => {
      const newContact: Contact = {
        ...contact,
        id: generateId(),
        createdAt: new Date().toISOString(),
      };
      const updated = [...contacts, newContact];
      setContacts(updated);
      await saveContacts(updated);
      return newContact;
    },
    [contacts]
  );

  const updateContact = useCallback(
    async (id: string, updates: Partial<Contact>) => {
      const updated = contacts.map((c) =>
        c.id === id ? { ...c, ...updates } : c
      );
      setContacts(updated);
      await saveContacts(updated);
    },
    [contacts]
  );

  const deleteContact = useCallback(
    async (id: string) => {
      const updated = contacts.filter((c) => c.id !== id);
      setContacts(updated);
      await saveContacts(updated);
    },
    [contacts]
  );

  const bulkAddFromText = useCallback(
    async (text: string) => {
      const lines = text.split(/[\n,;]+/).map((line) => line.trim()).filter(Boolean);
      if (lines.length === 0) {
        Alert.alert("No Valid Input", "Please paste some contact data.");
        return [];
      }

      const newContacts: Contact[] = [];
      const existingPhones = new Set(contacts.map((c) => normalizePhone(c.phone)));

      for (const line of lines) {
        // Improved phone number extraction: find any sequence of 7+ digits that might have formatting
        // We look for the longest sequence that looks like a phone number
        const phoneMatch = line.match(/(\+?\(?\d[\d\s\-\(\)]{5,}\d)/);
        if (phoneMatch) {
          const rawPhone = phoneMatch[0];
          const phone = normalizePhone(rawPhone);
          
          // Only proceed if it's a reasonably long phone number
          if (phone.length >= 7 && !existingPhones.has(phone)) {
            let remainingText = line.replace(rawPhone, "").trim();
            
            // Extract variables (Key:Value)
            const variables: Record<string, string> = {};
            const varMatches = remainingText.matchAll(/(\w+):([^:\s]+)/g);
            for (const match of varMatches) {
              variables[match[1].toLowerCase()] = match[2];
              remainingText = remainingText.replace(match[0], "").trim();
            }

            const names = remainingText.split(/\s+/).filter(n => n.length > 0);
            const firstName = names[0] || "Contact";
            const lastName = names.slice(1).join(" ") || "";

            newContacts.push({
              id: generateId(),
              firstName,
              lastName,
              phone,
              variables,
              createdAt: new Date().toISOString(),
            });
            existingPhones.add(phone);
          }
        }
      }

      if (newContacts.length === 0) {
        Alert.alert("No New Contacts", "All phone numbers already exist in your contacts.");
        return [];
      }

      const updated = [...contacts, ...newContacts];
      setContacts(updated);
      await saveContacts(updated);
      Alert.alert("Contacts Added", `Successfully added ${newContacts.length} new contact(s).`);
      return newContacts;
    },
    [contacts]
  );

  const importFromCSV = useCallback(async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["text/csv", "text/comma-separated-values", "application/vnd.ms-excel", "*/*"],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets?.[0]) {
        return [];
      }

      const file = result.assets[0];
      const content = await FileSystem.readAsStringAsync(file.uri);
      const parsed = parseCSV(content);

      if (parsed.length === 0) {
        Alert.alert(
          "Invalid Format",
          "Could not parse contacts from the file. Please ensure your CSV has headers including 'phone' (or 'mobile' or 'tel') column."
        );
        return [];
      }

      const existingPhones = new Set(contacts.map((c) => normalizePhone(c.phone)));
      const newContacts: Contact[] = parsed
        .filter((p) => !existingPhones.has(p.phone))
        .map((p) => ({
          id: generateId(),
          firstName: p.firstName,
          lastName: p.lastName,
          phone: p.phone,
          email: p.email,
          createdAt: new Date().toISOString(),
        }));

      if (newContacts.length === 0) {
        Alert.alert("No New Contacts", "All contacts from the file already exist.");
        return [];
      }

      const updated = [...contacts, ...newContacts];
      setContacts(updated);
      await saveContacts(updated);
      Alert.alert("Import Complete", `Successfully imported ${newContacts.length} new contact(s) from ${parsed.length} total.`);
      return newContacts;
    } catch (error) {
      console.error("Error importing CSV:", error);
      Alert.alert("Import Failed", "Failed to import contacts from file. Please try again.");
      return [];
    }
  }, [contacts]);

  return {
    contacts,
    loading,
    refreshing,
    refresh,
    importContacts,
    addContact,
    updateContact,
    deleteContact,
    bulkAddFromText,
    importFromCSV,
  };
}

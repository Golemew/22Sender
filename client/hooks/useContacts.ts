import { useState, useEffect, useCallback } from "react";
import * as Contacts from "expo-contacts";
import { Platform, Alert, Linking } from "react-native";
import { Contact } from "@/types";
import { getContacts, saveContacts, generateId } from "@/lib/storage";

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
      return;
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
        return;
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
        } else {
          Alert.alert(
            "No New Contacts",
            "All contacts have already been imported."
          );
        }
      } else {
        Alert.alert("No Contacts", "No contacts found on your device.");
      }
    } catch (error) {
      console.error("Error importing contacts:", error);
      Alert.alert("Error", "Failed to import contacts. Please try again.");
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

  return {
    contacts,
    loading,
    refreshing,
    refresh,
    importContacts,
    addContact,
    updateContact,
    deleteContact,
  };
}

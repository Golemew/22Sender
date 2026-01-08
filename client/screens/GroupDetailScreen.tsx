import React, { useState, useMemo } from "react";
import { View, ScrollView, StyleSheet, Pressable, TextInput, Alert, Modal } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { ContactRow } from "@/components/ContactRow";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { useGroups } from "@/hooks/useGroups";
import { useContacts } from "@/hooks/useContacts";
import { generateId, saveContacts } from "@/lib/storage";

type RouteProps = RouteProp<RootStackParamList, "GroupDetail">;

export default function GroupDetailScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const navigation = useNavigation();
  const route = useRoute<RouteProps>();
  const { groups, updateGroup, deleteGroup, addMembersToGroup } = useGroups();
  const { contacts, refresh } = useContacts();

  const group = useMemo(() => {
    return groups.find((g) => g.id === route.params.groupId);
  }, [groups, route.params.groupId]);

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(group?.name || "");
  const [showMemberPicker, setShowMemberPicker] = useState(false);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pasteText, setPasteText] = useState("");

  const members = useMemo(() => {
    if (!group) return [];
    return contacts.filter((c) => group.memberIds.includes(c.id));
  }, [group, contacts]);

  const handleSaveName = () => {
    if (group && editName.trim()) {
      updateGroup(group.id, { name: editName.trim() });
    }
    setIsEditing(false);
  };

  const handleToggleMember = (contactId: string) => {
    if (!group) return;
    const newMemberIds = group.memberIds.includes(contactId)
      ? group.memberIds.filter((id) => id !== contactId)
      : [...group.memberIds, contactId];
    updateGroup(group.id, { memberIds: newMemberIds });
  };

  const handlePasteSubmit = async () => {
    if (!group || !pasteText.trim()) return;

    // Split by newlines, commas, or semicolons
    const lines = pasteText.split(/[\n,;]+/).map(n => n.trim()).filter(n => n.length > 0);
    
    if (lines.length === 0) {
      Alert.alert("Invalid Input", "Please enter valid contact data.");
      return;
    }

    const normalizePhone = (phone: string) => phone.replace(/[^\d+]/g, "");
    
    const newContactsToCreate = [];
    const contactIdsToGroup = [];

    for (const line of lines) {
      // Basic parsing: Name + Phone or just Phone
      // Matches typical patterns like "John Doe 1234567890" or "1234567890"
      const phoneMatch = line.match(/(\+?\d[\d\s-]{5,}\d)/);
      if (phoneMatch) {
        const phone = normalizePhone(phoneMatch[0]);
        const namePart = line.replace(phoneMatch[0], "").trim();
        
        const existingContact = contacts.find(c => normalizePhone(c.phone) === phone);
        if (existingContact) {
          contactIdsToGroup.push(existingContact.id);
        } else {
          const names = namePart.split(/\s+/);
          const firstName = names[0] || "Contact";
          const lastName = names.slice(1).join(" ") || phone.slice(-4);
          
          const newContact = {
            id: generateId(),
            firstName,
            lastName,
            phone,
            createdAt: new Date().toISOString(),
          };
          newContactsToCreate.push(newContact);
          contactIdsToGroup.push(newContact.id);
        }
      }
    }

    if (contactIdsToGroup.length === 0) {
      Alert.alert("No valid contacts", "Could not find valid phone numbers in the text.");
      return;
    }

    let allContacts = [...contacts];
    if (newContactsToCreate.length > 0) {
      allContacts = [...allContacts, ...newContactsToCreate];
      await saveContacts(allContacts);
      await refresh();
    }

    // 3. Update group
    await addMembersToGroup(group.id, contactIdsToGroup);
    
    setPasteText("");
    setShowPasteModal(false);
    Alert.alert("Success", `Processed ${contactIdsToGroup.length} contacts.`);
  };

  const handleDelete = () => {
    Alert.alert(
      "Delete Group",
      `Are you sure you want to delete "${group?.name}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await deleteGroup(route.params.groupId);
            navigation.goBack();
          },
        },
      ]
    );
  };

  if (!group) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.emptyState}>
          <ThemedText>Group not found</ThemedText>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + Spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerSection}>
          <View style={[styles.groupIcon, { backgroundColor: theme.secondary }]}>
            <Feather name="folder" size={32} color="#FFFFFF" />
          </View>
          {isEditing ? (
            <View style={styles.editNameContainer}>
              <TextInput
                style={[styles.nameInput, { backgroundColor: theme.backgroundDefault, color: theme.text }]}
                value={editName}
                onChangeText={setEditName}
                autoFocus
                onBlur={handleSaveName}
                onSubmitEditing={handleSaveName}
              />
            </View>
          ) : (
            <Pressable onPress={() => { setEditName(group.name); setIsEditing(true); }}>
              <ThemedText type="h3">{group.name}</ThemedText>
            </Pressable>
          )}
          <ThemedText type="body" style={{ color: theme.textSecondary }}>
            {members.length} member{members.length !== 1 ? "s" : ""}
          </ThemedText>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>
              MEMBERS
            </ThemedText>
            <View style={styles.headerActions}>
              <Pressable
                onPress={() => setShowPasteModal(true)}
                style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1, marginRight: Spacing.md })}
              >
                <ThemedText style={{ color: theme.primary }}>
                  Paste
                </ThemedText>
              </Pressable>
              <Pressable
                onPress={() => setShowMemberPicker(!showMemberPicker)}
                style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
              >
                <ThemedText style={{ color: theme.primary }}>
                  {showMemberPicker ? "Done" : "Edit"}
                </ThemedText>
              </Pressable>
            </View>
          </View>

          {showMemberPicker ? (
            <View style={[styles.memberPicker, { backgroundColor: theme.backgroundDefault }]}>
              {contacts.map((contact) => {
                const isMember = group.memberIds.includes(contact.id);
                return (
                  <Pressable
                    key={contact.id}
                    onPress={() => handleToggleMember(contact.id)}
                    style={({ pressed }) => [
                      styles.memberPickerRow,
                      { opacity: pressed ? 0.7 : 1 },
                    ]}
                  >
                    <View style={styles.memberPickerContent}>
                      <View style={[styles.memberAvatar, { backgroundColor: theme.primary }]}>
                        <ThemedText style={{ color: "#FFFFFF", fontSize: 12 }}>
                          {contact.firstName.charAt(0)}
                        </ThemedText>
                      </View>
                      <ThemedText>{contact.firstName} {contact.lastName}</ThemedText>
                    </View>
                    <Feather
                      name={isMember ? "check-circle" : "circle"}
                      size={22}
                      color={isMember ? theme.primary : theme.textSecondary}
                    />
                  </Pressable>
                );
              })}
              {contacts.length === 0 ? (
                <View style={styles.emptyPicker}>
                  <ThemedText style={{ color: theme.textSecondary }}>
                    Import contacts to add members
                  </ThemedText>
                </View>
              ) : null}
            </View>
          ) : (
            <View style={[styles.memberList, { backgroundColor: theme.backgroundDefault }]}>
              {members.length > 0 ? (
                members.map((member) => (
                  <ContactRow key={member.id} contact={member} compact />
                ))
              ) : (
                <View style={styles.emptyMembers}>
                  <ThemedText style={{ color: theme.textSecondary }}>
                    No members in this group
                  </ThemedText>
                  <Pressable onPress={() => setShowMemberPicker(true)}>
                    <ThemedText style={{ color: theme.primary }}>Add members</ThemedText>
                  </Pressable>
                </View>
              )}
            </View>
          )}
        </View>

        <Pressable
          onPress={handleDelete}
          style={({ pressed }) => [
            styles.deleteButton,
            { opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Feather name="trash-2" size={18} color={theme.error} />
          <ThemedText style={{ color: theme.error }}>Delete Group</ThemedText>
        </Pressable>
      </ScrollView>

      <Modal
        visible={showPasteModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowPasteModal(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: theme.backgroundRoot }]}>
          <View style={styles.modalHeader}>
            <Pressable onPress={() => setShowPasteModal(false)}>
              <ThemedText style={{ color: theme.primary }}>Cancel</ThemedText>
            </Pressable>
            <ThemedText type="h4">Paste Group Members</ThemedText>
            <Pressable onPress={handlePasteSubmit}>
              <ThemedText style={{ color: theme.primary, fontWeight: "600" }}>Add</ThemedText>
            </Pressable>
          </View>
          <View style={styles.modalContent}>
            <ThemedText type="small" style={[styles.instructions, { color: theme.textSecondary }]}>
              Paste contact info (e.g., "John Doe 1234567890" or just numbers). Each line should have a phone number. We'll automatically create contacts and add them to this group.
            </ThemedText>
            <TextInput
              style={[styles.pasteInput, { 
                backgroundColor: theme.backgroundDefault, 
                color: theme.text,
                borderColor: theme.separator,
              }]}
              placeholder="e.g., +1555123456, +1555789012"
              placeholderTextColor={theme.textSecondary}
              value={pasteText}
              onChangeText={setPasteText}
              multiline
              numberOfLines={10}
              textAlignVertical="top"
            />
          </View>
        </View>
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
    gap: Spacing.xl,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  headerSection: {
    alignItems: "center",
    gap: Spacing.md,
  },
  groupIcon: {
    width: 80,
    height: 80,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  editNameContainer: {
    width: "100%",
  },
  nameInput: {
    fontSize: 24,
    fontWeight: "600",
    textAlign: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  section: {
    gap: Spacing.sm,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
  },
  sectionLabel: {
    fontWeight: "500",
    letterSpacing: 0.5,
  },
  memberPicker: {
    borderRadius: BorderRadius.sm,
    padding: Spacing.sm,
  },
  memberPickerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
  },
  memberPickerContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  memberAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyPicker: {
    padding: Spacing.xl,
    alignItems: "center",
  },
  memberList: {
    borderRadius: BorderRadius.sm,
    padding: Spacing.sm,
  },
  emptyMembers: {
    padding: Spacing.xl,
    alignItems: "center",
    gap: Spacing.sm,
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E0E0E0",
  },
  modalContent: {
    flex: 1,
    padding: Spacing.lg,
  },
  instructions: {
    marginBottom: Spacing.md,
  },
  pasteInput: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.xs,
    fontSize: 16,
    borderWidth: 1,
  },
});

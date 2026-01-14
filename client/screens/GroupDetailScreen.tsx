import React, { useState, useMemo } from "react";
import { View, ScrollView, StyleSheet, Pressable, TextInput, Alert, Modal, ActionSheetIOS, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { ContactRow } from "@/components/ContactRow";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { useGroups } from "@/hooks/useGroups";
import { useContacts } from "@/hooks/useContacts";
import { generateId, saveContacts, getContacts } from "@/lib/storage";
import { getApiUrl } from "@/lib/query-client";

type RouteProps = RouteProp<RootStackParamList, "GroupDetail">;

export default function GroupDetailScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const navigation = useNavigation();
  const route = useRoute<RouteProps>();
  const { groups, updateGroup, deleteGroup, addMembersToGroup } = useGroups();
  const { contacts, refresh, importContacts, importFromCSV, bulkAddFromText } = useContacts();

  const group = useMemo(() => {
    return groups.find((g) => g.id === route.params.groupId);
  }, [groups, route.params.groupId]);

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(group?.name || "");
  const [showMemberPicker, setShowMemberPicker] = useState(false);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pasteText, setPasteText] = useState("");

  const handleDownloadTemplate = async () => {
    try {
      const url = new URL("/api/templates/contacts-template.csv", getApiUrl()).toString();
      await WebBrowser.openBrowserAsync(url);
    } catch (error) {
      Alert.alert("Error", "Failed to download template.");
    }
  };

  const handleImportContacts = async () => {
    const imported = await importContacts();
    if (group && imported && imported.length > 0) {
      const newIds = imported.map(c => c.id);
      await addMembersToGroup(group.id, newIds);
    }
  };

  const handleImportCSV = async () => {
    const imported = await importFromCSV();
    if (group && imported && imported.length > 0) {
      const newIds = imported.map(c => c.id);
      await addMembersToGroup(group.id, newIds);
    }
  };

  const showImportOptions = () => {
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: [
            "Cancel",
            "Import from Device",
            "Paste Contacts",
            "Import CSV File",
            "Download CSV Template",
          ],
          cancelButtonIndex: 0,
          title: "Add Members",
          message: "Choose how you want to add members to this group",
        },
        (buttonIndex) => {
          if (buttonIndex === 1) handleImportContacts();
          else if (buttonIndex === 2) setShowPasteModal(true);
          else if (buttonIndex === 3) handleImportCSV();
          else if (buttonIndex === 4) handleDownloadTemplate();
        }
      );
    } else {
      Alert.alert(
        "Add Members",
        "Choose how you want to add members to this group",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Import from Device", onPress: handleImportContacts },
          { text: "Paste Contacts", onPress: () => setShowPasteModal(true) },
          { text: "Import CSV File", onPress: handleImportCSV },
          { text: "Download CSV Template", onPress: handleDownloadTemplate },
        ]
      );
    }
  };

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

  const handleToggleAllMembers = async () => {
    if (!group) return;
    const allContactIds = contacts.map(c => c.id);
    const areAllSelected = allContactIds.length > 0 && allContactIds.every(id => group.memberIds.includes(id));
    const newMemberIds = areAllSelected ? [] : allContactIds;
    await updateGroup(group.id, { memberIds: newMemberIds });
  };

  const handleToggleMember = async (contactId: string) => {
    if (!group) return;
    const isMember = group.memberIds.includes(contactId);
    const newMemberIds = isMember
      ? group.memberIds.filter((id) => id !== contactId)
      : [...group.memberIds, contactId];
    
    await updateGroup(group.id, { memberIds: newMemberIds });
  };

  const handlePasteSubmit = async () => {
    if (!group || !pasteText.trim()) return;

    const imported = await bulkAddFromText(pasteText);
    
    // Also include existing contacts that were mentioned in the paste
    // (though bulkAddFromText only returns *newly created* contacts)
    // To support adding *existing* contacts to the group via paste, we need to find them
    
    const lines = pasteText.split(/[\n,;]+/).map((line) => line.trim()).filter(Boolean);
    const normalizePhone = (p: string) => p.replace(/[^\d+]/g, "");
    const mentionPhones = new Set();
    
    for (const line of lines) {
      const phoneMatch = line.match(/(\+?\d[\d\s-]{5,}\d)/);
      if (phoneMatch) {
        mentionPhones.add(normalizePhone(phoneMatch[0]));
      }
    }

    // Refresh contacts list to get newly created ones
    const currentContacts = await getContacts();
    const contactIdsToGroup = currentContacts
      .filter(c => mentionPhones.has(normalizePhone(c.phone)))
      .map(c => c.id);

    if (contactIdsToGroup.length > 0) {
      await addMembersToGroup(group.id, contactIdsToGroup);
    }
    
    setPasteText("");
    setShowPasteModal(false);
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
                onPress={showImportOptions}
                style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1, marginRight: Spacing.md })}
              >
                <ThemedText style={{ color: theme.primary }}>
                  Add
                </ThemedText>
              </Pressable>
              <Pressable
                onPress={() => setShowMemberPicker(!showMemberPicker)}
                style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
              >
                <ThemedText style={{ color: theme.primary }}>
                  {showMemberPicker ? "Done" : "Select"}
                </ThemedText>
              </Pressable>
            </View>
          </View>

          {showMemberPicker ? (
            <View style={[styles.memberPicker, { backgroundColor: theme.backgroundDefault }]}>
              {contacts.length > 0 && (
                <Pressable
                  onPress={handleToggleAllMembers}
                  style={({ pressed }) => [
                    styles.memberPickerRow,
                    { opacity: pressed ? 0.7 : 1, borderBottomWidth: 1, borderBottomColor: theme.separator, marginBottom: Spacing.xs },
                  ]}
                >
                  <View style={styles.memberPickerContent}>
                    <View style={[styles.memberAvatar, { backgroundColor: theme.textSecondary }]}>
                      <Feather name="users" size={16} color="#FFFFFF" />
                    </View>
                    <ThemedText style={{ fontWeight: "600" }}>Select All Contacts</ThemedText>
                  </View>
                  <Feather
                    name={contacts.every(c => group.memberIds.includes(c.id)) ? "check-circle" : "circle"}
                    size={22}
                    color={contacts.every(c => group.memberIds.includes(c.id)) ? theme.primary : theme.textSecondary}
                  />
                </Pressable>
              )}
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
        presentationStyle="fullScreen"
        onRequestClose={() => {
          setPasteText("");
          setShowPasteModal(false);
        }}
      >
        <ThemedView style={styles.modalContainer}>
          <View style={[styles.modalHeader, { paddingTop: insets.top }]}>
            <Pressable 
              style={styles.headerButton}
              onPress={() => {
                setPasteText("");
                setShowPasteModal(false);
              }}
            >
              <ThemedText style={{ color: theme.primary }}>Cancel</ThemedText>
            </Pressable>
            <ThemedText type="h4">Import Members</ThemedText>
            <Pressable style={styles.headerButton} onPress={handlePasteSubmit}>
              <ThemedText style={{ color: theme.primary, fontWeight: "600" }}>Import</ThemedText>
            </Pressable>
          </View>
          <View style={styles.modalContent}>
            <ThemedText type="small" style={[styles.instructions, { color: theme.textSecondary }]}>
              Paste member info below. You can edit and moderate the list before adding to group.
              {"\n"}Format: Name Phone Key:Value (Each contact on a new line)
            </ThemedText>
            <TextInput
              style={[styles.pasteInput, { 
                backgroundColor: theme.backgroundDefault, 
                color: theme.text,
                borderColor: theme.separator,
              }]}
              placeholder="e.g., John Doe +1555123456 city:NY&#10;Jane Smith +1555987654"
              placeholderTextColor={theme.textSecondary}
              value={pasteText}
              onChangeText={setPasteText}
              multiline
              autoFocus
              textAlignVertical="top"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
        </ThemedView>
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
    paddingBottom: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E0E0E0",
  },
  headerButton: {
    paddingVertical: Spacing.sm,
    minWidth: 60,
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

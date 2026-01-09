import React, { useState, useCallback, useMemo } from "react";
import { View, FlatList, StyleSheet, Pressable, TextInput, Platform, SectionList, RefreshControl, Modal, Alert, ActionSheetIOS } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import * as WebBrowser from "expo-web-browser";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { ContactRow } from "@/components/ContactRow";
import { GroupRow } from "@/components/GroupRow";
import { SegmentedControl } from "@/components/SegmentedControl";
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { useContacts } from "@/hooks/useContacts";
import { useGroups } from "@/hooks/useGroups";
import { Contact, Group } from "@/types";
import { getApiUrl } from "@/lib/query-client";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const segments = ["All Contacts", "Groups"];

export default function ContactsScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const [selectedSegment, setSelectedSegment] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const { contacts, refreshing, refresh, importContacts, bulkAddFromText, importFromCSV } = useContacts();
  const { groups, addGroup, refreshing: groupsRefreshing, refresh: refreshGroups } = useGroups();

  const filteredContacts = useMemo(() => {
    if (!searchQuery.trim()) return contacts;
    const query = searchQuery.toLowerCase();
    return contacts.filter(
      (c) =>
        c.firstName.toLowerCase().includes(query) ||
        c.lastName.toLowerCase().includes(query) ||
        c.phone.includes(query)
    );
  }, [contacts, searchQuery]);

  const sectionedContacts = useMemo(() => {
    const sections: { title: string; data: Contact[] }[] = [];
    const sorted = [...filteredContacts].sort((a, b) =>
      a.firstName.localeCompare(b.firstName)
    );
    sorted.forEach((contact) => {
      const letter = contact.firstName.charAt(0).toUpperCase() || "#";
      const section = sections.find((s) => s.title === letter);
      if (section) {
        section.data.push(contact);
      } else {
        sections.push({ title: letter, data: [contact] });
      }
    });
    return sections;
  }, [filteredContacts]);

  const handleContactPress = useCallback((contact: Contact) => {
    navigation.navigate("ContactDetail", { contactId: contact.id });
  }, [navigation]);

  const handleGroupPress = useCallback((group: Group) => {
    navigation.navigate("GroupDetail", { groupId: group.id });
  }, [navigation]);

  const handleDownloadTemplate = async () => {
    try {
      const url = new URL("/api/templates/contacts-template.csv", getApiUrl()).toString();
      await WebBrowser.openBrowserAsync(url);
    } catch (error) {
      Alert.alert("Error", "Failed to download template.");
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
          title: "Import Contacts",
          message: "Choose how you want to add contacts",
        },
        (buttonIndex) => {
          if (buttonIndex === 1) importContacts();
          else if (buttonIndex === 2) setShowPasteModal(true);
          else if (buttonIndex === 3) importFromCSV();
          else if (buttonIndex === 4) handleDownloadTemplate();
        }
      );
    } else {
      Alert.alert(
        "Import Contacts",
        "Choose how you want to add contacts",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Import from Device", onPress: importContacts },
          { text: "Paste Contacts", onPress: () => setShowPasteModal(true) },
          { text: "Import CSV File", onPress: importFromCSV },
          { text: "Download CSV Template", onPress: handleDownloadTemplate },
        ]
      );
    }
  };

  const handleAddPress = () => {
    if (selectedSegment === 0) {
      showImportOptions();
    } else {
      addGroup({ name: `Group ${groups.length + 1}`, memberIds: [] }).then(newGroup => {
        navigation.navigate("GroupDetail", { groupId: newGroup.id });
      });
    }
  };

  const handlePasteSubmit = async () => {
    if (pasteText.trim()) {
      await bulkAddFromText(pasteText);
      setPasteText("");
      setShowPasteModal(false);
    }
  };

  const renderContactItem = useCallback(({ item }: { item: Contact }) => (
    <ContactRow contact={item} onPress={() => handleContactPress(item)} />
  ), [handleContactPress]);

  const renderGroupItem = useCallback(({ item }: { item: Group }) => (
    <GroupRow group={item} onPress={() => handleGroupPress(item)} />
  ), [handleGroupPress]);

  const renderSectionHeader = ({ section }: { section: { title: string } }) => (
    <View style={[styles.sectionHeader, { backgroundColor: theme.backgroundDefault }]}>
      <ThemedText type="small" style={{ color: theme.textSecondary }}>
        {section.title}
      </ThemedText>
    </View>
  );

  const renderEmptyContacts = () => (
    <EmptyState
      icon="users"
      title="No contacts yet"
      description="Import contacts from your device, paste phone numbers, or import a CSV file"
      actionLabel="Import Contacts"
      onAction={showImportOptions}
    />
  );

  const renderEmptyGroups = () => (
    <EmptyState
      icon="folder"
      title="No groups yet"
      description="Create groups to organize your contacts"
      actionLabel="Create Group"
      onAction={() => addGroup({ name: `Group ${groups.length + 1}`, memberIds: [] })}
    />
  );

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.lg }]}>
        <ThemedText type="h3" style={styles.title}>Contacts</ThemedText>
        <Pressable
          onPress={handleAddPress}
          style={({ pressed }) => [
            styles.addButton,
            { opacity: pressed ? 0.6 : 1 },
          ]}
        >
          <Feather name="plus" size={24} color={theme.primary} />
        </Pressable>
      </View>
      <View style={styles.searchContainer}>
        <View style={[styles.searchBar, { backgroundColor: theme.backgroundDefault }]}>
          <Feather name="search" size={18} color={theme.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search contacts..."
            placeholderTextColor={theme.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 ? (
            <Pressable onPress={() => setSearchQuery("")}>
              <Feather name="x" size={18} color={theme.textSecondary} />
            </Pressable>
          ) : null}
        </View>
      </View>
      <View style={styles.segmentContainer}>
        <SegmentedControl
          segments={segments}
          selectedIndex={selectedSegment}
          onChange={setSelectedSegment}
        />
      </View>
      {selectedSegment === 0 ? (
        <SectionList
          style={styles.list}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: 49 + insets.bottom + Spacing["4xl"] },
            sectionedContacts.length === 0 && styles.emptyList,
          ]}
          sections={sectionedContacts}
          renderItem={renderContactItem}
          renderSectionHeader={renderSectionHeader}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={renderEmptyContacts}
          stickySectionHeadersEnabled
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor={theme.primary}
            />
          }
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <FlatList
          style={styles.list}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: 49 + insets.bottom + Spacing["4xl"] },
            groups.length === 0 && styles.emptyList,
          ]}
          data={groups}
          renderItem={renderGroupItem}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={renderEmptyGroups}
          refreshControl={
            <RefreshControl
              refreshing={groupsRefreshing}
              onRefresh={refreshGroups}
              tintColor={theme.primary}
            />
          }
          showsVerticalScrollIndicator={false}
        />
      )}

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
            <ThemedText type="h4">Import Contacts</ThemedText>
            <Pressable style={styles.headerButton} onPress={handlePasteSubmit}>
              <ThemedText style={{ color: theme.primary, fontWeight: "600" }}>Import</ThemedText>
            </Pressable>
          </View>
          <View style={styles.modalContent}>
            <ThemedText type="small" style={[styles.instructions, { color: theme.textSecondary }]}>
              Paste contact info below. You can edit and moderate the list before importing.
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  title: {
    fontWeight: "700",
  },
  addButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  searchContainer: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    height: 40,
    borderRadius: BorderRadius.xs,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  segmentContainer: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
  },
  emptyList: {
    flexGrow: 1,
    justifyContent: "center",
  },
  sectionHeader: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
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

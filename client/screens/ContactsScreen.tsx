import React, { useState, useCallback, useMemo } from "react";
import { View, FlatList, StyleSheet, Pressable, TextInput, Platform, SectionList, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";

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

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const segments = ["All Contacts", "Groups"];

export default function ContactsScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const [selectedSegment, setSelectedSegment] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const { contacts, refreshing, refresh, importContacts } = useContacts();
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

  const handleAddPress = () => {
    if (selectedSegment === 0) {
      importContacts();
    } else {
      addGroup({ name: `Group ${groups.length + 1}`, memberIds: [] });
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
      description="Import contacts from your device to get started"
      actionLabel="Import Contacts"
      onAction={importContacts}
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
});

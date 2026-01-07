import React, { useMemo } from "react";
import { View, ScrollView, StyleSheet, Pressable, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { useContacts } from "@/hooks/useContacts";
import { useMessages } from "@/hooks/useMessages";

type RouteProps = RouteProp<RootStackParamList, "ContactDetail">;

export default function ContactDetailScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const navigation = useNavigation();
  const route = useRoute<RouteProps>();
  const { contacts, deleteContact } = useContacts();
  const { messages } = useMessages();

  const contact = useMemo(() => {
    return contacts.find((c) => c.id === route.params.contactId);
  }, [contacts, route.params.contactId]);

  const contactMessages = useMemo(() => {
    if (!contact) return [];
    return messages.filter((m) => m.recipientIds.includes(contact.id));
  }, [contact, messages]);

  const handleDelete = () => {
    Alert.alert(
      "Delete Contact",
      `Are you sure you want to delete ${contact?.firstName} ${contact?.lastName}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            deleteContact(route.params.contactId);
            navigation.goBack();
          },
        },
      ]
    );
  };

  if (!contact) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.emptyState}>
          <ThemedText>Contact not found</ThemedText>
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
        <View style={styles.avatarSection}>
          <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
            <ThemedText style={styles.avatarText}>
              {contact.firstName.charAt(0)}{contact.lastName.charAt(0)}
            </ThemedText>
          </View>
          <ThemedText type="h3">
            {contact.firstName} {contact.lastName}
          </ThemedText>
          <ThemedText type="body" style={{ color: theme.textSecondary }}>
            {contact.phone}
          </ThemedText>
        </View>

        <View style={styles.section}>
          <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>
            INFORMATION
          </ThemedText>
          <View style={[styles.infoCard, { backgroundColor: theme.backgroundDefault }]}>
            <View style={styles.infoRow}>
              <Feather name="phone" size={18} color={theme.textSecondary} />
              <View style={styles.infoContent}>
                <ThemedText type="small" style={{ color: theme.textSecondary }}>
                  Phone
                </ThemedText>
                <ThemedText>{contact.phone}</ThemedText>
              </View>
            </View>
            {contact.email ? (
              <View style={styles.infoRow}>
                <Feather name="mail" size={18} color={theme.textSecondary} />
                <View style={styles.infoContent}>
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>
                    Email
                  </ThemedText>
                  <ThemedText>{contact.email}</ThemedText>
                </View>
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.section}>
          <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>
            MESSAGE HISTORY ({contactMessages.length})
          </ThemedText>
          {contactMessages.length > 0 ? (
            <View style={[styles.historyCard, { backgroundColor: theme.backgroundDefault }]}>
              {contactMessages.slice(0, 5).map((msg) => (
                <View key={msg.id} style={styles.historyRow}>
                  <View style={styles.historyContent}>
                    <ThemedText numberOfLines={1}>{msg.content}</ThemedText>
                    <ThemedText type="footnote" style={{ color: theme.textSecondary }}>
                      {msg.sentAt ? new Date(msg.sentAt).toLocaleDateString() : "Scheduled"}
                    </ThemedText>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor:
                          msg.status === "sent"
                            ? theme.success
                            : msg.status === "scheduled"
                            ? theme.secondary
                            : theme.error,
                      },
                    ]}
                  >
                    <ThemedText style={styles.statusText}>
                      {msg.status.charAt(0).toUpperCase() + msg.status.slice(1)}
                    </ThemedText>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <View style={[styles.emptyHistory, { backgroundColor: theme.backgroundDefault }]}>
              <ThemedText style={{ color: theme.textSecondary }}>
                No messages sent to this contact yet
              </ThemedText>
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
          <ThemedText style={{ color: theme.error }}>Delete Contact</ThemedText>
        </Pressable>
      </ScrollView>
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
  avatarSection: {
    alignItems: "center",
    gap: Spacing.md,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 36,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  section: {
    gap: Spacing.sm,
  },
  sectionLabel: {
    fontWeight: "500",
    letterSpacing: 0.5,
    paddingLeft: Spacing.sm,
  },
  infoCard: {
    borderRadius: BorderRadius.sm,
    padding: Spacing.md,
    gap: Spacing.md,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  infoContent: {
    flex: 1,
    gap: Spacing.xs,
  },
  historyCard: {
    borderRadius: BorderRadius.sm,
    padding: Spacing.md,
    gap: Spacing.md,
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.md,
  },
  historyContent: {
    flex: 1,
    gap: Spacing.xs,
  },
  statusBadge: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.xs,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  emptyHistory: {
    borderRadius: BorderRadius.sm,
    padding: Spacing.xl,
    alignItems: "center",
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
  },
});

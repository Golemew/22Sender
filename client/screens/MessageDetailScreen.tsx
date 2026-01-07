import React, { useMemo } from "react";
import { View, ScrollView, StyleSheet, Pressable, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { ContactRow } from "@/components/ContactRow";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { useMessages } from "@/hooks/useMessages";
import { useContacts } from "@/hooks/useContacts";

type RouteProps = RouteProp<RootStackParamList, "MessageDetail">;

export default function MessageDetailScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const navigation = useNavigation();
  const route = useRoute<RouteProps>();
  const { messages, deleteMessage, retryMessage } = useMessages();
  const { contacts } = useContacts();

  const message = useMemo(() => {
    return messages.find((m) => m.id === route.params.messageId);
  }, [messages, route.params.messageId]);

  const recipients = useMemo(() => {
    if (!message) return [];
    return contacts.filter((c) => message.recipientIds.includes(c.id));
  }, [message, contacts]);

  const handleDelete = () => {
    Alert.alert(
      "Delete Message",
      "Are you sure you want to delete this message?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            deleteMessage(route.params.messageId);
            navigation.goBack();
          },
        },
      ]
    );
  };

  const handleRetry = () => {
    if (message) {
      retryMessage(message.id);
      Alert.alert("Retrying", "Message will be resent.");
    }
  };

  if (!message) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.emptyState}>
          <ThemedText>Message not found</ThemedText>
        </View>
      </ThemedView>
    );
  }

  const statusColor =
    message.status === "sent"
      ? theme.success
      : message.status === "scheduled"
      ? theme.secondary
      : theme.error;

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
        <View style={styles.statusSection}>
          <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
            <Feather
              name={
                message.status === "sent"
                  ? "check-circle"
                  : message.status === "scheduled"
                  ? "clock"
                  : "alert-circle"
              }
              size={16}
              color="#FFFFFF"
            />
            <ThemedText style={styles.statusText}>
              {message.status.charAt(0).toUpperCase() + message.status.slice(1)}
            </ThemedText>
          </View>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            {message.sentAt
              ? `Sent on ${new Date(message.sentAt).toLocaleString()}`
              : message.scheduledAt
              ? `Scheduled for ${new Date(message.scheduledAt).toLocaleString()}`
              : "Pending"}
          </ThemedText>
        </View>

        <View style={styles.section}>
          <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>
            MESSAGE
          </ThemedText>
          <View style={[styles.messageCard, { backgroundColor: theme.backgroundDefault }]}>
            <ThemedText style={styles.messageContent}>{message.content}</ThemedText>
          </View>
        </View>

        <View style={styles.section}>
          <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>
            RECIPIENTS ({recipients.length})
          </ThemedText>
          <View style={[styles.recipientList, { backgroundColor: theme.backgroundDefault }]}>
            {recipients.map((recipient) => (
              <ContactRow key={recipient.id} contact={recipient} compact />
            ))}
            {recipients.length === 0 ? (
              <View style={styles.emptyRecipients}>
                <ThemedText style={{ color: theme.textSecondary }}>
                  No recipients found
                </ThemedText>
              </View>
            ) : null}
          </View>
        </View>

        {message.status === "failed" ? (
          <Pressable
            onPress={handleRetry}
            style={({ pressed }) => [
              styles.retryButton,
              { backgroundColor: theme.primary, opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <Feather name="refresh-cw" size={18} color="#FFFFFF" />
            <ThemedText style={{ color: "#FFFFFF", fontWeight: "600" }}>
              Retry Sending
            </ThemedText>
          </Pressable>
        ) : null}

        <Pressable
          onPress={handleDelete}
          style={({ pressed }) => [
            styles.deleteButton,
            { opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Feather name="trash-2" size={18} color={theme.error} />
          <ThemedText style={{ color: theme.error }}>Delete Message</ThemedText>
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
  statusSection: {
    alignItems: "center",
    gap: Spacing.md,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.full,
    gap: Spacing.sm,
  },
  statusText: {
    fontSize: 14,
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
  messageCard: {
    borderRadius: BorderRadius.sm,
    padding: Spacing.lg,
  },
  messageContent: {
    fontSize: 16,
    lineHeight: 24,
  },
  recipientList: {
    borderRadius: BorderRadius.sm,
    padding: Spacing.sm,
  },
  emptyRecipients: {
    padding: Spacing.xl,
    alignItems: "center",
  },
  retryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
  },
});

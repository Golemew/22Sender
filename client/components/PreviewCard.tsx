import React from "react";
import { View, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { Contact } from "@/types";

interface PreviewCardProps {
  contact: Contact;
  message: string;
  personalize?: (contact: Contact, message: string) => string;
}

export function PreviewCard({ contact, message, personalize }: PreviewCardProps) {
  const { theme } = useTheme();
  const displayMessage = personalize ? personalize(contact, message) : message;

  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundDefault }]}>
      <View style={styles.header}>
        <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
          <ThemedText style={styles.avatarText}>
            {contact.firstName.charAt(0)}
          </ThemedText>
        </View>
        <View style={styles.contactInfo}>
          <ThemedText type="small" style={{ fontWeight: "600" }}>
            {contact.firstName} {contact.lastName}
          </ThemedText>
          <ThemedText type="footnote" style={{ color: theme.textSecondary }}>
            {contact.phone}
          </ThemedText>
        </View>
        <Feather name="message-circle" size={16} color={theme.success} />
      </View>
      <View style={[styles.messageBubble, { backgroundColor: theme.backgroundSecondary }]}>
        <ThemedText style={styles.messageText}>{displayMessage}</ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    gap: Spacing.sm,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  contactInfo: {
    flex: 1,
    gap: 1,
  },
  messageBubble: {
    padding: Spacing.sm,
    borderRadius: BorderRadius.xs,
    marginLeft: 40,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
  },
});

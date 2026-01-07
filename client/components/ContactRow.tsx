import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { Contact } from "@/types";

interface ContactRowProps {
  contact: Contact;
  onPress?: () => void;
  compact?: boolean;
}

export function ContactRow({ contact, onPress, compact = false }: ContactRowProps) {
  const { theme } = useTheme();

  const content = (
    <View style={[styles.row, compact && styles.rowCompact]}>
      <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
        <ThemedText style={styles.avatarText}>
          {contact.firstName.charAt(0)}
        </ThemedText>
      </View>
      <View style={styles.content}>
        <ThemedText style={styles.name}>
          {contact.firstName} {contact.lastName}
        </ThemedText>
        {!compact ? (
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            {contact.phone}
          </ThemedText>
        ) : null}
      </View>
      {onPress ? (
        <Feather name="chevron-right" size={18} color={theme.textSecondary} />
      ) : null}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1 }]}
      >
        {content}
      </Pressable>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    gap: Spacing.md,
  },
  rowCompact: {
    paddingVertical: Spacing.xs,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  content: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 16,
    fontWeight: "500",
  },
});

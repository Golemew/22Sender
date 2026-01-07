import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { Contact } from "@/types";

interface RecipientChipProps {
  contact?: Contact;
  label?: string;
  icon?: keyof typeof Feather.glyphMap;
  onRemove: () => void;
}

export function RecipientChip({ contact, label, icon, onRemove }: RecipientChipProps) {
  const { theme } = useTheme();

  return (
    <View style={[styles.chip, { backgroundColor: theme.chipBackground }]}>
      {icon ? (
        <Feather name={icon} size={14} color={theme.textSecondary} style={{ marginRight: 2 }} />
      ) : (
        <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
          <ThemedText style={styles.avatarText}>
            {contact?.firstName.charAt(0)}
          </ThemedText>
        </View>
      )}
      <ThemedText type="small" style={styles.name} numberOfLines={1}>
        {label || `${contact?.firstName} ${contact?.lastName}`}
      </ThemedText>
      <Pressable
        onPress={onRemove}
        style={({ pressed }) => [styles.removeButton, { opacity: pressed ? 0.6 : 1 }]}
        hitSlop={8}
      >
        <Feather name="x" size={14} color={theme.textSecondary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 4,
    paddingLeft: 4,
    paddingRight: 8,
    borderRadius: BorderRadius.full,
    gap: Spacing.xs,
  },
  avatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  name: {
    fontWeight: "500",
  },
  removeButton: {
    marginLeft: 2,
  },
});

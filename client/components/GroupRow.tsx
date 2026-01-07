import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { Group } from "@/types";

interface GroupRowProps {
  group: Group;
  onPress?: () => void;
}

export function GroupRow({ group, onPress }: GroupRowProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: theme.backgroundDefault, opacity: pressed ? 0.8 : 1 },
      ]}
    >
      <View style={[styles.icon, { backgroundColor: theme.secondary }]}>
        <Feather name="folder" size={20} color="#FFFFFF" />
      </View>
      <View style={styles.content}>
        <ThemedText style={styles.name}>{group.name}</ThemedText>
        <ThemedText type="small" style={{ color: theme.textSecondary }}>
          {group.memberIds.length} member{group.memberIds.length !== 1 ? "s" : ""}
        </ThemedText>
      </View>
      <Feather name="chevron-right" size={18} color={theme.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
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

import React, { ReactNode } from "react";
import { View, StyleSheet, Pressable, TextStyle } from "react-native";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

interface SettingsRowProps {
  icon?: string;
  title: string;
  titleStyle?: TextStyle;
  rightElement?: ReactNode;
  onPress?: () => void;
}

export function SettingsRow({
  icon,
  title,
  titleStyle,
  rightElement,
  onPress,
}: SettingsRowProps) {
  const { theme } = useTheme();

  const content = (
    <View style={[styles.row, { backgroundColor: theme.backgroundDefault }]}>
      {icon ? (
        <Feather name={icon as any} size={20} color={theme.textSecondary} />
      ) : null}
      <ThemedText style={[styles.title, titleStyle]}>{title}</ThemedText>
      {rightElement || (
        onPress ? (
          <Feather name="chevron-right" size={18} color={theme.textSecondary} />
        ) : null
      )}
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
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    gap: Spacing.md,
    marginBottom: 1,
  },
  title: {
    flex: 1,
    fontSize: 16,
  },
});

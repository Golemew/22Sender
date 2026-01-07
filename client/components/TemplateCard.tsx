import React, { useState } from "react";
import { View, StyleSheet, Pressable, TextInput } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { Template } from "@/types";

interface TemplateCardProps {
  template: Template;
  isEditing: boolean;
  onPress: () => void;
  onEdit: () => void;
  onSave: (name: string, content: string) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function TemplateCard({
  template,
  isEditing,
  onPress,
  onEdit,
  onSave,
  onDuplicate,
  onDelete,
}: TemplateCardProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);
  const [editName, setEditName] = useState(template.name);
  const [editContent, setEditContent] = useState(template.content);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (!isEditing) {
      scale.value = withSpring(0.98, { damping: 15, stiffness: 150 });
    }
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 150 });
  };

  const extractVariables = (content: string) => {
    const matches = content.match(/\{[^}]+\}/g);
    return matches ? [...new Set(matches)] : [];
  };

  const variables = extractVariables(template.content);

  if (isEditing) {
    return (
      <View style={[styles.card, styles.cardEditing, { backgroundColor: theme.backgroundDefault }]}>
        <TextInput
          style={[styles.editNameInput, { backgroundColor: theme.backgroundSecondary, color: theme.text }]}
          value={editName}
          onChangeText={setEditName}
          placeholder="Template name"
          placeholderTextColor={theme.textSecondary}
        />
        <TextInput
          style={[styles.editContentInput, { backgroundColor: theme.backgroundSecondary, color: theme.text }]}
          value={editContent}
          onChangeText={setEditContent}
          placeholder="Message content"
          placeholderTextColor={theme.textSecondary}
          multiline
          textAlignVertical="top"
        />
        <View style={styles.editActions}>
          <Pressable
            onPress={onEdit}
            style={({ pressed }) => [styles.editButton, { opacity: pressed ? 0.7 : 1 }]}
          >
            <ThemedText style={{ color: theme.error }}>Cancel</ThemedText>
          </Pressable>
          <Pressable
            onPress={() => onSave(editName, editContent)}
            style={({ pressed }) => [
              styles.saveButton,
              { backgroundColor: theme.primary, opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <ThemedText style={{ color: "#FFFFFF", fontWeight: "600" }}>Save</ThemedText>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[styles.card, { backgroundColor: theme.backgroundDefault }, animatedStyle]}
    >
      <View style={styles.header}>
        <ThemedText type="headline" style={styles.name}>
          {template.name}
        </ThemedText>
        <View style={styles.actions}>
          <Pressable
            onPress={onEdit}
            style={({ pressed }) => [styles.actionButton, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Feather name="edit-2" size={16} color={theme.primary} />
          </Pressable>
          <Pressable
            onPress={onDuplicate}
            style={({ pressed }) => [styles.actionButton, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Feather name="copy" size={16} color={theme.textSecondary} />
          </Pressable>
          <Pressable
            onPress={onDelete}
            style={({ pressed }) => [styles.actionButton, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Feather name="trash-2" size={16} color={theme.error} />
          </Pressable>
        </View>
      </View>
      <ThemedText numberOfLines={2} style={{ color: theme.textSecondary }}>
        {template.content}
      </ThemedText>
      {variables.length > 0 ? (
        <View style={styles.variableContainer}>
          {variables.map((v) => (
            <View
              key={v}
              style={[styles.variablePill, { backgroundColor: theme.chipBackground }]}
            >
              <ThemedText type="caption" style={{ color: theme.primary }}>
                {v}
              </ThemedText>
            </View>
          ))}
        </View>
      ) : null}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    gap: Spacing.sm,
  },
  cardEditing: {
    gap: Spacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  name: {
    flex: 1,
  },
  actions: {
    flexDirection: "row",
    gap: Spacing.xs,
  },
  actionButton: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  variableContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.xs,
  },
  variablePill: {
    paddingVertical: 2,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.xs,
  },
  editNameInput: {
    fontSize: 16,
    fontWeight: "600",
    padding: Spacing.sm,
    borderRadius: BorderRadius.xs,
  },
  editContentInput: {
    fontSize: 15,
    padding: Spacing.sm,
    borderRadius: BorderRadius.xs,
    minHeight: 80,
  },
  editActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: Spacing.md,
  },
  editButton: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  saveButton: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.xs,
  },
});

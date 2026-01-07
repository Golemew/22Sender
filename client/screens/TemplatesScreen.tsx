import React, { useCallback, useState } from "react";
import { View, FlatList, StyleSheet, Pressable, RefreshControl, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { TemplateCard } from "@/components/TemplateCard";
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { Spacing } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { useTemplates } from "@/hooks/useTemplates";
import { Template } from "@/types";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const variables = [
  { key: "{first_name}", label: "First Name" },
  { key: "{last_name}", label: "Last Name" },
  { key: "{HI}", label: "HI" },
  { key: "[free_space]", label: "Free Space" },
];

export default function TemplatesScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const { templates, addTemplate, updateTemplate, deleteTemplate, duplicateTemplate, refreshing, refresh } = useTemplates();
  const [editingId, setEditingId] = useState<string | null>(null);

  const handleAddTemplate = () => {
    addTemplate({
      name: `Template ${templates.length + 1}`,
      content: "Hey {first_name}, ",
    });
  };

  const handleUseTemplate = useCallback((template: Template) => {
    navigation.navigate("Compose", { templateId: template.id });
  }, [navigation]);

  const handleDeleteTemplate = useCallback((template: Template) => {
    Alert.alert(
      "Delete Template",
      `Are you sure you want to delete "${template.name}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteTemplate(template.id),
        },
      ]
    );
  }, [deleteTemplate]);

  const renderItem = useCallback(({ item }: { item: Template }) => (
    <TemplateCard
      template={item}
      isEditing={editingId === item.id}
      onPress={() => handleUseTemplate(item)}
      onEdit={() => setEditingId(editingId === item.id ? null : item.id)}
      onSave={(name, content) => {
        updateTemplate(item.id, { name, content });
        setEditingId(null);
      }}
      onDuplicate={() => duplicateTemplate(item.id)}
      onDelete={() => handleDeleteTemplate(item)}
    />
  ), [editingId, handleUseTemplate, updateTemplate, duplicateTemplate, handleDeleteTemplate]);

  const keyExtractor = useCallback((item: Template) => item.id, []);

  const renderEmptyState = () => (
    <EmptyState
      icon="file-text"
      title="No templates yet"
      description="Create reusable message templates with variables"
      actionLabel="Create Template"
      onAction={handleAddTemplate}
    />
  );

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.lg }]}>
        <ThemedText type="h3" style={styles.title}>Templates</ThemedText>
        <Pressable
          onPress={handleAddTemplate}
          style={({ pressed }) => [
            styles.addButton,
            { opacity: pressed ? 0.6 : 1 },
          ]}
        >
          <Feather name="plus" size={24} color={theme.primary} />
        </Pressable>
      </View>
      <FlatList
        style={styles.list}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: 49 + insets.bottom + Spacing["4xl"] },
          templates.length === 0 && styles.emptyList,
        ]}
        data={templates}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={theme.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      />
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
    paddingBottom: Spacing.md,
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
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  emptyList: {
    flexGrow: 1,
    justifyContent: "center",
  },
});

import React, { useState, useEffect } from "react";
import { View, ScrollView, StyleSheet, Pressable, Switch, Alert, Image, Modal, TextInput } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { SettingsRow } from "@/components/SettingsRow";
import { SettingsSection } from "@/components/SettingsSection";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { useSettings } from "@/hooks/useSettings";
import { clearAllData, generateId } from "@/lib/storage";
import { Variable } from "@/types";

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { settings, updateSettings } = useSettings();
  
  const [customVariables, setCustomVariables] = useState<Variable[]>([]);
  const [showVariableModal, setShowVariableModal] = useState(false);
  const [newVarName, setNewVarName] = useState("");
  const [newVarOptions, setNewVarOptions] = useState("");

  useEffect(() => {
    loadVariables();
  }, []);

  const loadVariables = async () => {
    try {
      const data = await AsyncStorage.getItem("@sendhype/custom_variables");
      if (data) setCustomVariables(JSON.parse(data));
    } catch (e) {}
  };

  const saveVariables = async (vars: Variable[]) => {
    try {
      await AsyncStorage.setItem("@sendhype/custom_variables", JSON.stringify(vars));
      setCustomVariables(vars);
    } catch (e) {}
  };

  const handleAddVariable = () => {
    if (!newVarName.trim() || !newVarOptions.trim()) {
      Alert.alert("Error", "Please provide a name and at least one option.");
      return;
    }

    const options = newVarOptions.split(",").map(o => o.trim()).filter(Boolean);
    const newVar: Variable = {
      id: generateId(),
      name: newVarName.trim().replace(/[{}]/g, ""),
      options,
      createdAt: new Date().toISOString(),
    };

    const updated = [...customVariables, newVar];
    saveVariables(updated);
    setNewVarName("");
    setNewVarOptions("");
    setShowVariableModal(false);
  };

  const deleteVariable = (id: string) => {
    const updated = customVariables.filter(v => v.id !== id);
    saveVariables(updated);
  };

  const handleClearData = () => {
    Alert.alert(
      "Clear All Data",
      "This will delete all your messages, contacts, templates, and groups. This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear Data",
          style: "destructive",
          onPress: async () => {
            await clearAllData();
            Alert.alert("Success", "All data has been cleared.");
          },
        },
      ]
    );
  };

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.lg }]}>
        <ThemedText type="h3" style={styles.title}>Settings</ThemedText>
      </View>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 49 + insets.bottom + Spacing["4xl"] },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <SettingsSection title="Profile">
          <Pressable 
            style={[styles.profileCard, { backgroundColor: theme.backgroundDefault }]}
            onPress={() => {
              Alert.prompt("Display Name", "Enter your display name", (name) => {
                if (name) updateSettings({ displayName: name });
              }, "plain-text", settings.displayName);
            }}
          >
            <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
              <Feather name="message-circle" size={32} color="#FFFFFF" />
            </View>
            <View style={styles.profileInfo}>
              <ThemedText type="h4">{settings.displayName || "User"}</ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                Personalize your profile
              </ThemedText>
            </View>
            <Feather name="chevron-right" size={20} color={theme.textSecondary} />
          </Pressable>
        </SettingsSection>

        <SettingsSection title="Personalization">
          <View style={styles.varHeader}>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>CUSTOM VARIABLES</ThemedText>
            <Pressable onPress={() => setShowVariableModal(true)}>
              <ThemedText style={{ color: theme.primary }}>+ Add</ThemedText>
            </Pressable>
          </View>
          <View style={styles.varList}>
            {customVariables.map(v => (
              <View key={v.id} style={[styles.varItem, { backgroundColor: theme.backgroundDefault }]}>
                <View style={{ flex: 1 }}>
                  <ThemedText style={{ fontWeight: "600" }}>{`{${v.name}}`}</ThemedText>
                  <ThemedText type="small" style={{ color: theme.textSecondary }} numberOfLines={1}>
                    {v.options.join(", ")}
                  </ThemedText>
                </View>
                <Pressable onPress={() => deleteVariable(v.id)}>
                  <Feather name="trash-2" size={18} color={theme.error} />
                </Pressable>
              </View>
            ))}
            {customVariables.length === 0 && (
              <ThemedText type="small" style={{ color: theme.textSecondary, textAlign: "center", padding: Spacing.md }}>
                No custom variables added yet.
              </ThemedText>
            )}
          </View>
        </SettingsSection>

        <SettingsSection title="Preferences">
          <SettingsRow
            icon="edit-3"
            title="Default Signature"
            rightElement={
              <Switch
                value={settings.defaultSignature}
                onValueChange={(value) => updateSettings({ defaultSignature: value })}
                trackColor={{ true: theme.primary }}
              />
            }
          />
          <SettingsRow
            icon="bell"
            title="Scheduled Notifications"
            rightElement={
              <Switch
                value={settings.scheduledNotifications}
                onValueChange={(value) => updateSettings({ scheduledNotifications: value })}
                trackColor={{ true: theme.primary }}
              />
            }
          />
        </SettingsSection>

        <SettingsSection title="Data & Privacy">
          <SettingsRow
            icon="download"
            title="Export Data"
            onPress={() => Alert.alert("Export", "Your data will be exported.")}
          />
          <SettingsRow
            icon="trash-2"
            title="Clear All Data"
            titleStyle={{ color: theme.error }}
            onPress={handleClearData}
          />
        </SettingsSection>

        <SettingsSection title="About">
          <SettingsRow
            icon="info"
            title="Version"
            rightElement={
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                1.0.0
              </ThemedText>
            }
          />
          <SettingsRow
            icon="shield"
            title="Privacy Policy"
            onPress={() => {}}
          />
          <SettingsRow
            icon="file-text"
            title="Terms of Service"
            onPress={() => {}}
          />
        </SettingsSection>

        <View style={styles.footer}>
          <Image
            source={require("../../assets/images/icon.png")}
            style={styles.footerIcon}
            resizeMode="contain"
          />
          <ThemedText type="small" style={{ color: theme.textSecondary, textAlign: "center" }}>
            SendHype{"\n"}Free and open bulk messaging
          </ThemedText>
        </View>
      </ScrollView>

      <Modal visible={showVariableModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowVariableModal(false)}>
        <View style={[styles.modalContainer, { backgroundColor: theme.backgroundRoot }]}>
          <View style={styles.modalHeader}>
            <Pressable onPress={() => setShowVariableModal(false)}>
              <ThemedText style={{ color: theme.primary }}>Cancel</ThemedText>
            </Pressable>
            <ThemedText type="h4">New Variable</ThemedText>
            <Pressable onPress={handleAddVariable}>
              <ThemedText style={{ color: theme.primary, fontWeight: "600" }}>Save</ThemedText>
            </Pressable>
          </View>
          <View style={styles.modalContent}>
            <ThemedText type="small" style={{ color: theme.textSecondary, marginBottom: Spacing.md }}>
              Create a variable that rotates through multiple options to keep your messages unique.
            </ThemedText>
            
            <ThemedText type="small" style={styles.inputLabel}>VARIABLE NAME (e.g. HI)</ThemedText>
            <TextInput
              style={[styles.input, { backgroundColor: theme.backgroundDefault, color: theme.text }]}
              placeholder="HI"
              placeholderTextColor={theme.textSecondary}
              value={newVarName}
              onChangeText={setNewVarName}
              autoFocus
            />

            <ThemedText type="small" style={styles.inputLabel}>OPTIONS (comma separated)</ThemedText>
            <TextInput
              style={[styles.input, { backgroundColor: theme.backgroundDefault, color: theme.text, height: 100 }]}
              placeholder="Hello, Hi, Greetings, Hey"
              placeholderTextColor={theme.textSecondary}
              value={newVarOptions}
              onChangeText={setNewVarOptions}
              multiline
              textAlignVertical="top"
            />
          </View>
        </View>
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  title: {
    fontWeight: "700",
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.xl,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.sm,
    gap: Spacing.md,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  profileInfo: {
    flex: 1,
    gap: Spacing.xs,
  },
  varHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  varList: {
    gap: Spacing.xs,
  },
  varItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E0E0E0",
  },
  modalContent: {
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  inputLabel: {
    fontWeight: "600",
    marginTop: Spacing.sm,
  },
  input: {
    padding: Spacing.md,
    borderRadius: BorderRadius.xs,
    fontSize: 16,
  },
  footer: {
    alignItems: "center",
    paddingTop: Spacing.xl,
    gap: Spacing.md,
  },
  footerIcon: {
    width: 48,
    height: 48,
    opacity: 0.5,
  },
});

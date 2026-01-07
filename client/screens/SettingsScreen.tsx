import React, { useState } from "react";
import { View, ScrollView, StyleSheet, Pressable, Switch, Alert, Image } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { SettingsRow } from "@/components/SettingsRow";
import { SettingsSection } from "@/components/SettingsSection";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { useSettings } from "@/hooks/useSettings";
import { clearAllData } from "@/lib/storage";

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { settings, updateSettings } = useSettings();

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
          <View style={[styles.profileCard, { backgroundColor: theme.backgroundDefault }]}>
            <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
              <Feather name="message-circle" size={32} color="#FFFFFF" />
            </View>
            <View style={styles.profileInfo}>
              <ThemedText type="headline">{settings.displayName || "User"}</ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                Tap to edit profile
              </ThemedText>
            </View>
            <Feather name="chevron-right" size={20} color={theme.textSecondary} />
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
          <ThemedText type="footnote" style={{ color: theme.textSecondary, textAlign: "center" }}>
            SendHype{"\n"}Free and open bulk messaging
          </ThemedText>
        </View>
      </ScrollView>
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

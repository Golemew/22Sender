import React, { useState, useCallback, useMemo, useEffect } from "react";
import { View, StyleSheet, TextInput, Pressable, Alert, ScrollView, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import DateTimePicker from "@react-native-community/datetimepicker";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { RecipientChip } from "@/components/RecipientChip";
import { VariableButton } from "@/components/VariableButton";
import { PreviewCard } from "@/components/PreviewCard";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { useContacts } from "@/hooks/useContacts";
import { useTemplates } from "@/hooks/useTemplates";
import { useMessages } from "@/hooks/useMessages";
import { Contact } from "@/types";

type RouteProps = RouteProp<RootStackParamList, "Compose">;

const variables = [
  { key: "{first_name}", label: "First Name" },
  { key: "{last_name}", label: "Last Name" },
];

export default function ComposeScreen() {
  const insets = useSafeAreaInsets();
  const { theme, isDark } = useTheme();
  const navigation = useNavigation();
  const route = useRoute<RouteProps>();
  const { contacts } = useContacts();
  const { templates } = useTemplates();
  const { sendMessage } = useMessages();

  const [selectedContacts, setSelectedContacts] = useState<Contact[]>([]);
  const [message, setMessage] = useState("");
  const [showRecipientPicker, setShowRecipientPicker] = useState(false);
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduledDate, setScheduledDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (route.params?.templateId) {
      const template = templates.find((t) => t.id === route.params?.templateId);
      if (template) {
        setMessage(template.content);
      }
    }
  }, [route.params?.templateId, templates]);

  const personalizeMessage = useCallback((contact: Contact, msg: string) => {
    return msg
      .replace(/{first_name}/g, contact.firstName)
      .replace(/{last_name}/g, contact.lastName);
  }, []);

  const previewContacts = useMemo(() => {
    return selectedContacts.slice(0, 3);
  }, [selectedContacts]);

  const handleAddRecipient = () => {
    setShowRecipientPicker(true);
  };

  const handleRemoveRecipient = (contactId: string) => {
    setSelectedContacts((prev) => prev.filter((c) => c.id !== contactId));
  };

  const handleToggleContact = (contact: Contact) => {
    setSelectedContacts((prev) => {
      const exists = prev.find((c) => c.id === contact.id);
      if (exists) {
        return prev.filter((c) => c.id !== contact.id);
      }
      return [...prev, contact];
    });
  };

  const handleInsertVariable = (variable: string) => {
    setMessage((prev) => prev + variable);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleSend = async () => {
    if (selectedContacts.length === 0) {
      Alert.alert("No Recipients", "Please add at least one recipient.");
      return;
    }
    if (!message.trim()) {
      Alert.alert("No Message", "Please enter a message.");
      return;
    }

    setSending(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    try {
      await sendMessage({
        content: message,
        recipientIds: selectedContacts.map((c) => c.id),
        status: isScheduled ? "scheduled" : "sent",
        scheduledAt: isScheduled ? scheduledDate.toISOString() : undefined,
        sentAt: isScheduled ? undefined : new Date().toISOString(),
      });

      Alert.alert(
        isScheduled ? "Message Scheduled" : "Messages Sent",
        isScheduled
          ? `Your message will be sent to ${selectedContacts.length} recipient(s) at the scheduled time.`
          : `Successfully sent to ${selectedContacts.length} recipient(s).`,
        [{ text: "OK", onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      Alert.alert("Error", "Failed to send messages. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const handleCancel = () => {
    if (message.trim() || selectedContacts.length > 0) {
      Alert.alert(
        "Discard Message?",
        "You have unsaved changes. Are you sure you want to discard this message?",
        [
          { text: "Keep Editing", style: "cancel" },
          { text: "Discard", style: "destructive", onPress: () => navigation.goBack() },
        ]
      );
    } else {
      navigation.goBack();
    }
  };

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.md }]}>
        <Pressable
          onPress={handleCancel}
          style={({ pressed }) => [styles.headerButton, { opacity: pressed ? 0.6 : 1 }]}
        >
          <ThemedText style={{ color: theme.primary }}>Cancel</ThemedText>
        </Pressable>
        <ThemedText type="headline">Compose</ThemedText>
        <Pressable
          onPress={handleSend}
          disabled={sending}
          style={({ pressed }) => [styles.headerButton, { opacity: pressed || sending ? 0.6 : 1 }]}
        >
          <ThemedText style={{ color: theme.primary, fontWeight: "600" }}>
            {isScheduled ? "Schedule" : "Send"}
          </ThemedText>
        </Pressable>
      </View>

      <KeyboardAwareScrollViewCompat
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.xl }]}
      >
        <View style={styles.section}>
          <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>
            RECIPIENTS
          </ThemedText>
          <View style={[styles.recipientContainer, { backgroundColor: theme.backgroundDefault }]}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
              <View style={styles.chipContainer}>
                {selectedContacts.map((contact) => (
                  <RecipientChip
                    key={contact.id}
                    contact={contact}
                    onRemove={() => handleRemoveRecipient(contact.id)}
                  />
                ))}
                <Pressable
                  onPress={handleAddRecipient}
                  style={({ pressed }) => [
                    styles.addRecipientButton,
                    { backgroundColor: theme.chipBackground, opacity: pressed ? 0.7 : 1 },
                  ]}
                >
                  <Feather name="plus" size={16} color={theme.primary} />
                  <ThemedText type="small" style={{ color: theme.primary }}>
                    Add
                  </ThemedText>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>

        {showRecipientPicker ? (
          <View style={[styles.pickerContainer, { backgroundColor: theme.backgroundDefault }]}>
            <View style={styles.pickerHeader}>
              <ThemedText type="headline">Select Recipients</ThemedText>
              <Pressable onPress={() => setShowRecipientPicker(false)}>
                <ThemedText style={{ color: theme.primary }}>Done</ThemedText>
              </Pressable>
            </View>
            <ScrollView style={styles.pickerList} nestedScrollEnabled>
              {contacts.map((contact) => {
                const isSelected = selectedContacts.some((c) => c.id === contact.id);
                return (
                  <Pressable
                    key={contact.id}
                    onPress={() => handleToggleContact(contact)}
                    style={({ pressed }) => [
                      styles.pickerRow,
                      { opacity: pressed ? 0.7 : 1 },
                    ]}
                  >
                    <View style={styles.pickerRowContent}>
                      <View style={[styles.contactAvatar, { backgroundColor: theme.primary }]}>
                        <ThemedText style={{ color: "#FFFFFF", fontSize: 14 }}>
                          {contact.firstName.charAt(0)}
                        </ThemedText>
                      </View>
                      <View style={styles.contactInfo}>
                        <ThemedText>{contact.firstName} {contact.lastName}</ThemedText>
                        <ThemedText type="small" style={{ color: theme.textSecondary }}>
                          {contact.phone}
                        </ThemedText>
                      </View>
                    </View>
                    <Feather
                      name={isSelected ? "check-circle" : "circle"}
                      size={22}
                      color={isSelected ? theme.primary : theme.textSecondary}
                    />
                  </Pressable>
                );
              })}
              {contacts.length === 0 ? (
                <View style={styles.emptyPicker}>
                  <ThemedText style={{ color: theme.textSecondary }}>
                    No contacts available. Import contacts from the Contacts tab.
                  </ThemedText>
                </View>
              ) : null}
            </ScrollView>
          </View>
        ) : null}

        <View style={styles.section}>
          <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>
            MESSAGE
          </ThemedText>
          <View style={styles.variableBar}>
            {variables.map((v) => (
              <VariableButton
                key={v.key}
                label={v.label}
                onPress={() => handleInsertVariable(v.key)}
              />
            ))}
          </View>
          <TextInput
            style={[
              styles.messageInput,
              { backgroundColor: theme.backgroundDefault, color: theme.text },
            ]}
            multiline
            placeholder="Type your message here..."
            placeholderTextColor={theme.textSecondary}
            value={message}
            onChangeText={setMessage}
            textAlignVertical="top"
          />
        </View>

        {selectedContacts.length > 0 && message.trim() ? (
          <View style={styles.section}>
            <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>
              PREVIEW
            </ThemedText>
            {previewContacts.map((contact) => (
              <PreviewCard
                key={contact.id}
                contact={contact}
                message={personalizeMessage(contact, message)}
              />
            ))}
            {selectedContacts.length > 3 ? (
              <ThemedText type="small" style={{ color: theme.textSecondary, textAlign: "center" }}>
                +{selectedContacts.length - 3} more recipient(s)
              </ThemedText>
            ) : null}
          </View>
        ) : null}

        <View style={styles.section}>
          <Pressable
            onPress={() => setIsScheduled(!isScheduled)}
            style={({ pressed }) => [
              styles.scheduleToggle,
              { backgroundColor: theme.backgroundDefault, opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <View style={styles.scheduleToggleContent}>
              <Feather name="clock" size={20} color={theme.secondary} />
              <ThemedText>Schedule for later</ThemedText>
            </View>
            <Feather
              name={isScheduled ? "check-square" : "square"}
              size={22}
              color={isScheduled ? theme.primary : theme.textSecondary}
            />
          </Pressable>

          {isScheduled ? (
            <View style={styles.dateTimeContainer}>
              <Pressable
                onPress={() => setShowDatePicker(true)}
                style={[styles.dateTimeButton, { backgroundColor: theme.backgroundDefault }]}
              >
                <Feather name="calendar" size={18} color={theme.primary} />
                <ThemedText>
                  {scheduledDate.toLocaleDateString()}
                </ThemedText>
              </Pressable>
              <Pressable
                onPress={() => setShowTimePicker(true)}
                style={[styles.dateTimeButton, { backgroundColor: theme.backgroundDefault }]}
              >
                <Feather name="clock" size={18} color={theme.primary} />
                <ThemedText>
                  {scheduledDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </ThemedText>
              </Pressable>
            </View>
          ) : null}

          {(showDatePicker || showTimePicker) && Platform.OS !== "web" ? (
            <DateTimePicker
              value={scheduledDate}
              mode={showDatePicker ? "date" : "time"}
              display="default"
              minimumDate={new Date()}
              onChange={(event, date) => {
                setShowDatePicker(false);
                setShowTimePicker(false);
                if (date) setScheduledDate(date);
              }}
            />
          ) : null}
        </View>

        <View style={styles.sendButtonContainer}>
          <Button onPress={handleSend} disabled={sending}>
            {sending ? "Sending..." : isScheduled ? "Schedule Message" : "Send Now"}
          </Button>
        </View>
      </KeyboardAwareScrollViewCompat>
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
  headerButton: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.xl,
  },
  section: {
    gap: Spacing.sm,
  },
  sectionLabel: {
    fontWeight: "500",
    letterSpacing: 0.5,
  },
  recipientContainer: {
    borderRadius: BorderRadius.sm,
    padding: Spacing.sm,
    minHeight: 50,
  },
  chipScroll: {
    flexGrow: 0,
  },
  chipContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    alignItems: "center",
  },
  addRecipientButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.xs,
    gap: Spacing.xs,
  },
  pickerContainer: {
    borderRadius: BorderRadius.sm,
    maxHeight: 300,
    overflow: "hidden",
  },
  pickerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.md,
  },
  pickerList: {
    maxHeight: 250,
  },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  pickerRowContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    flex: 1,
  },
  contactAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  contactInfo: {
    flex: 1,
  },
  emptyPicker: {
    padding: Spacing.xl,
    alignItems: "center",
  },
  variableBar: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  messageInput: {
    minHeight: 150,
    borderRadius: BorderRadius.sm,
    padding: Spacing.md,
    fontSize: 16,
  },
  scheduleToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  scheduleToggleContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  dateTimeContainer: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  dateTimeButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    gap: Spacing.sm,
  },
  sendButtonContainer: {
    paddingTop: Spacing.lg,
  },
});

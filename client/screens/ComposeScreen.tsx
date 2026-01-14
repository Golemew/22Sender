import React, { useState, useCallback, useMemo, useEffect, useRef } from "react";
import { View, StyleSheet, TextInput, Pressable, Alert, ScrollView, Platform, Linking, Switch } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useKeepAwake } from 'expo-keep-awake';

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
import { Contact, Group, Variable } from "@/types";
import { useGroups } from "@/hooks/useGroups";
import AsyncStorage from "@react-native-async-storage/async-storage";

type RouteProps = RouteProp<RootStackParamList, "Compose">;

const variables = [
  { key: "{first_name}", label: "First Name" },
  { key: "{last_name}", label: "Last Name" },
];

export default function ComposeScreen() {
  const insets = useSafeAreaInsets();
  const { theme, isDark } = useTheme();
  useKeepAwake();
  const navigation = useNavigation();
  const route = useRoute<RouteProps>();
  const { contacts } = useContacts();
  const { groups } = useGroups();
  const { templates } = useTemplates();
  const { sendMessage } = useMessages();

  const [selectedContacts, setSelectedContacts] = useState<Contact[]>([]);
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const [customVariables, setCustomVariables] = useState<Variable[]>([]);
  const [messages, setMessages] = useState<string[]>([""]);
  const [messageCount, setMessageCount] = useState(1);

  useEffect(() => {
    if (messages.length !== messageCount) {
      if (messages.length < messageCount) {
        setMessages([...messages, ...Array(messageCount - messages.length).fill("")]);
      } else {
        setMessages(messages.slice(0, messageCount));
      }
    }
  }, [messageCount]);

  const [activeMessageIndex, setActiveMessageIndex] = useState(0);

  useEffect(() => {
    loadCustomVariables();
  }, []);

  const loadCustomVariables = async () => {
    try {
      const data = await AsyncStorage.getItem("@mysender/custom_variables");
      if (data) setCustomVariables(JSON.parse(data));
    } catch (e) {}
  };
  const [showRecipientPicker, setShowRecipientPicker] = useState(false);
  const [pickerSegment, setPickerSegment] = useState<"contacts" | "groups">("contacts");
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduledDate, setScheduledDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [sending, setSending] = useState(false);
  
  // State for step-by-step sending
  const [sendingIndex, setSendingIndex] = useState<number | null>(null);
  const [recipientList, setRecipientList] = useState<Contact[]>([]);

  // Pacing Timer State
  const [pacingEnabled, setPacingEnabled] = useState(false);
  const [minPacing, setMinPacing] = useState(10);
  const [maxPacing, setMaxPacing] = useState(30);
  const [pacingVibration, setPacingVibration] = useState(false);
  const [autoSendEnabled, setAutoSendEnabled] = useState(false);
  const [checkingMode, setCheckingMode] = useState(false);
  const [pasteNumberOnly, setPasteNumberOnly] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [isTimerActive, setIsTimerActive] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Ref for auto-send callback to avoid stale closure
  const autoSendCallbackRef = useRef<(() => void) | null>(null);

  const startNewTimer = useCallback(() => {
    if (!pacingEnabled) return;
    const randomTime = Math.floor(Math.random() * (maxPacing - minPacing + 1)) + minPacing;
    setTimerSeconds(randomTime);
    setIsTimerActive(true);
    
    if (timerRef.current) clearInterval(timerRef.current);
    
    timerRef.current = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          setIsTimerActive(false);
          if (pacingVibration) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          }
          // Auto-send logic: automatically trigger the next message
          if (autoSendEnabled && autoSendCallbackRef.current) {
            // Slight delay to ensure UI state is ready
            setTimeout(() => {
              if (autoSendCallbackRef.current) {
                autoSendCallbackRef.current();
              }
            }, 500);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, [pacingEnabled, minPacing, maxPacing, pacingVibration, autoSendEnabled]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (route.params?.templateId && templates.length > 0) {
      const template = templates.find((t) => t.id === route.params?.templateId);
      if (template) {
        // Only update the active message slot if we're not in the middle of a sending process
        // OR if the user explicitly wants to change the template during sending
        setMessages(prev => {
          const newMsgs = [...prev];
          newMsgs[activeMessageIndex] = template.content;
          return newMsgs;
        });
      }
    }
  }, [route.params?.templateId, templates, activeMessageIndex]);

  const personalizeMessage = useCallback((contact: Contact, msg: string, variablesList: Variable[]) => {
    let personalized = msg
      .replace(/{first_name}/g, contact.firstName)
      .replace(/{last_name}/g, contact.lastName);

    // Track chosen indices to synchronize variables
    const chosenIndices: Record<string, number> = {};

    // 1. Process explicit index variables like {variable_name:1}
    variablesList.forEach(v => {
      const regex = new RegExp(`\\{${v.name}:(\\d+)\\}`, 'gi');
      personalized = personalized.replace(regex, (match, indexStr) => {
        const idx = parseInt(indexStr) - 1; // 1-indexed to 0-indexed
        return v.options[idx] || "";
      });
    });

    // 2. Process synchronized random variables
    // First pass: find all unique variable names that are used without an index
    const syncPattern = /\{sync:([^}:]+)\}/gi;
    personalized = personalized.replace(syncPattern, (match, syncId) => {
      // If we haven't picked an index for this syncId yet, pick one
      if (chosenIndices[syncId] === undefined) {
        // We'll use the first variable encountered to determine the max range
        // This is a bit arbitrary but works if variables are designed to match
        chosenIndices[syncId] = Math.floor(Math.random() * 10); // Default range
      }
      return match; 
    });

    // 3. Process normal variables and synchronized ones
    variablesList.forEach(v => {
      // Handle {variable_name} - normal random
      const normalRegex = new RegExp(`\\{${v.name}\\}`, 'gi');
      personalized = personalized.replace(normalRegex, () => {
        return v.options[Math.floor(Math.random() * v.options.length)] || "";
      });

      // Handle {variable_name:sync:ID} - synchronized across different variables
      const syncRegex = new RegExp(`\\{${v.name}:sync:([^}]+)\\}`, 'gi');
      personalized = personalized.replace(syncRegex, (match, syncId) => {
        if (chosenIndices[syncId] === undefined) {
          chosenIndices[syncId] = Math.floor(Math.random() * v.options.length);
        }
        // Ensure index is within bounds for this specific variable
        const idx = chosenIndices[syncId] % v.options.length;
        return v.options[idx] || "";
      });
    });

    // 4. Process contact-specific variables
    if (contact.variables) {
      Object.entries(contact.variables).forEach(([key, value]) => {
        const regex = new RegExp(`\\{${key}\\}`, 'gi');
        personalized = personalized.replace(regex, value);
      });
    }

    return personalized;
  }, []);

  const allRecipients = useMemo(() => {
    const contactSet = new Set(selectedContacts.map(c => c.id));
    selectedGroupIds.forEach(groupId => {
      const group = groups.find(g => g.id === groupId);
      if (group) {
        group.memberIds.forEach(memberId => contactSet.add(memberId));
      }
    });
    return contacts.filter(c => contactSet.has(c.id));
  }, [selectedContacts, selectedGroupIds, groups, contacts]);

  const previewContacts = useMemo(() => {
    return allRecipients.slice(0, 3);
  }, [allRecipients]);

  const handleAddRecipient = () => {
    setShowRecipientPicker(true);
  };

  const handleRemoveRecipient = (contactId: string) => {
    setSelectedContacts((prev) => prev.filter((c) => c.id !== contactId));
  };

  const handleRemoveGroup = (groupId: string) => {
    setSelectedGroupIds((prev) => prev.filter((id) => id !== groupId));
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

  const handleToggleGroup = (groupId: string) => {
    setSelectedGroupIds((prev) => {
      if (prev.includes(groupId)) {
        return prev.filter((id) => id !== groupId);
      }
      return [...prev, groupId];
    });
  };

  const handleInsertVariable = (variable: string) => {
    setMessages((prev) => {
      const newMsgs = [...prev];
      newMsgs[activeMessageIndex] = (newMsgs[activeMessageIndex] || "") + variable;
      return newMsgs;
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const openSMSApp = async (contact: Contact, personalizedMsg: string) => {
    // Ensure we are using the phone number, not the contact name/id
    const phoneNumber = contact.phone || "";
    // If checkingMode is active or personalizedMsg is empty, we only paste number
    const isNumberOnly = checkingMode || personalizedMsg === "";
    const bodyParam = isNumberOnly ? "" : `${Platform.OS === 'ios' ? '&' : '?'}body=${encodeURIComponent(personalizedMsg)}`;
    const url = `sms:${phoneNumber}${Platform.OS === 'ios' && !isNumberOnly ? '&' : '?'}${bodyParam.replace(/^[&?]/, '')}`;
    
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert("Error", "SMS is not supported on this device.");
      }
    } catch (error) {
      Alert.alert("Error", "Failed to open SMS app.");
    }
  };

  const handleSend = async () => {
    if (allRecipients.length === 0) {
      Alert.alert("No Recipients", "Please add at least one recipient or group.");
      return;
    }
    
    const hasEmptyMessage = messages.some(m => !m.trim());
    if (hasEmptyMessage) {
      Alert.alert("Incomplete Messages", "Please ensure all messages have content.");
      return;
    }

    if (isScheduled) {
      setSending(true);
      try {
        await sendMessage({
          content: messages.join("\n---\n"),
          recipientIds: allRecipients.map((c) => c.id),
          status: "scheduled",
          scheduledAt: scheduledDate.toISOString(),
        });
        Alert.alert("Success", "Messages scheduled successfully.", [{ text: "OK", onPress: () => navigation.goBack() }]);
      } catch (error) {
        Alert.alert("Error", "Failed to schedule messages.");
      } finally {
        setSending(false);
      }
      return;
    }

    // Direct Sending Flow (Step-by-step)
    setRecipientList(allRecipients);
    setSendingIndex(0);
    setSending(true);
    
    if (pacingEnabled) {
      startNewTimer();
    }
    
    // Open first recipient with first message
    const firstContact = allRecipients[0];
    const firstPersonalized = personalizeMessage(firstContact, messages[0], customVariables);
    await openSMSApp(firstContact, firstPersonalized);
  };

  const handlePrevRecipient = useCallback(async () => {
    if (sendingIndex === null || sendingIndex <= 0) return;
    
    // In checking mode, we skip message-count steps and go directly to the previous contact
    const prevIndex = checkingMode 
      ? Math.max(0, (Math.floor(sendingIndex / messageCount) - 1) * messageCount)
      : sendingIndex - 1;
      
    setSendingIndex(prevIndex);
    
    if (pacingEnabled) {
      startNewTimer();
    }
    
    const recipientIdx = Math.floor(prevIndex / messageCount);
    const messageIdx = prevIndex % messageCount;
    
    const contact = recipientList[recipientIdx];
    const messageToPersonalize = messages[messageIdx];
    
    // In checking mode, we send empty message (only number)
    const personalized = checkingMode ? "" : personalizeMessage(contact, messageToPersonalize, customVariables);
    await openSMSApp(contact, personalized);
  }, [sendingIndex, recipientList, messageCount, pacingEnabled, startNewTimer, messages, personalizeMessage, customVariables, openSMSApp, checkingMode]);

  const handleNextRecipient = useCallback(async () => {
    if (sendingIndex === null) return;
    
    // In checking mode, we skip message-count steps and go directly to the next contact
    const nextIndex = checkingMode
      ? (Math.floor(sendingIndex / messageCount) + 1) * messageCount
      : sendingIndex + 1;
      
    const totalSteps = recipientList.length * messageCount;

    if (nextIndex < totalSteps) {
      setSendingIndex(nextIndex);
      
      if (pacingEnabled) {
        startNewTimer();
      }
      
      const recipientIdx = Math.floor(nextIndex / messageCount);
      const messageIdx = nextIndex % messageCount;
      
      const contact = recipientList[recipientIdx];
      const messageToPersonalize = messages[messageIdx];
      
      // In checking mode, we send empty message (only number)
      const personalized = checkingMode ? "" : personalizeMessage(contact, messageToPersonalize, customVariables);
      await openSMSApp(contact, personalized);
    } else {
      // Finished all recipients
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      // Save to history
      await sendMessage({
        content: messages.join("\n---\n"),
        recipientIds: recipientList.map((c) => c.id),
        status: "sent",
        sentAt: new Date().toISOString(),
      });

      Alert.alert(
        "Finished",
        `Successfully processed ${recipientList.length} recipient(s).`,
        [{ text: "OK", onPress: () => navigation.goBack() }]
      );
      setSending(false);
      setSendingIndex(null);
    }
  }, [sendingIndex, recipientList, messageCount, pacingEnabled, startNewTimer, messages, personalizeMessage, customVariables, openSMSApp, sendMessage, navigation]);

  // Keep the ref updated with the latest callback
  useEffect(() => {
    autoSendCallbackRef.current = handleNextRecipient;
  }, [handleNextRecipient]);

  const handleCancel = () => {
    if (sendingIndex !== null) {
      Alert.alert(
        "Stop Sending?",
        "Are you sure you want to stop the bulk sending process?",
        [
          { text: "Continue", style: "cancel" },
          { text: "Stop", style: "destructive", onPress: () => {
            setSending(false);
            setSendingIndex(null);
            navigation.goBack();
          }},
        ]
      );
      return;
    }

    const hasContent = messages.some(m => m.trim().length > 0) || allRecipients.length > 0;
    if (hasContent) {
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
        <ThemedText type="h4">Compose</ThemedText>
        <Pressable
          onPress={sendingIndex === null ? handleSend : handleNextRecipient}
          disabled={sending && sendingIndex === null}
          style={({ pressed }) => [styles.headerButton, { opacity: pressed ? 0.6 : 1 }]}
        >
          <ThemedText style={{ color: theme.primary, fontWeight: "600" }}>
            {sendingIndex !== null ? (timerSeconds > 0 && pacingEnabled ? `${timerSeconds}s` : "Next") : (isScheduled ? "Schedule" : "Send")}
          </ThemedText>
        </Pressable>
      </View>

      <KeyboardAwareScrollViewCompat
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.xl }]}
      >
        {sendingIndex !== null && (
          <View style={[styles.sendingStatus, { backgroundColor: theme.primary + '20', borderColor: theme.primary }]}>
            <View style={styles.sendingHeader}>
              <View style={{ flex: 1 }}>
                <ThemedText style={{ color: theme.primary, fontWeight: '600' }}>
                  Sending message {sendingIndex + 1} of {recipientList.length * messageCount}
                </ThemedText>
                <ThemedText type="small" style={{ color: theme.textSecondary }}>
                  Recipient {Math.floor(sendingIndex / messageCount) + 1} of {recipientList.length} (Msg { (sendingIndex % messageCount) + 1 }/{messageCount})
                </ThemedText>
              </View>
              {pacingEnabled && (
                <View style={[styles.timerContainer, !isTimerActive && { backgroundColor: theme.primary }]}>
                  <ThemedText style={[styles.timerText, !isTimerActive && { color: '#FFFFFF' }]}>
                    {timerSeconds > 0 ? timerSeconds : "READY"}
                  </ThemedText>
                </View>
              )}
            </View>
            <View style={styles.sendingActions}>
              <Pressable 
                onPress={handlePrevRecipient}
                disabled={sendingIndex === 0}
                style={({ pressed }) => [
                  styles.backButton, 
                  { backgroundColor: theme.backgroundSecondary, opacity: (pressed || sendingIndex === 0) ? 0.6 : 1 }
                ]}
              >
                <Feather name="chevron-left" size={24} color={theme.text} />
              </Pressable>
            </View>
          </View>
        )}

        {sendingIndex === null && (
          <View style={styles.section}>
            <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>
              ADVANCED SENDING
            </ThemedText>
          <View style={[styles.optionRow, { backgroundColor: theme.backgroundDefault }]}>
            <View style={{ flex: 1 }}>
              <ThemedText>Auto-Send Mode</ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                Automatically trigger "Next" when timer is ready
              </ThemedText>
            </View>
            <Switch
              value={autoSendEnabled}
              onValueChange={setAutoSendEnabled}
              trackColor={{ true: theme.primary }}
            />
          </View>
          <View style={[styles.optionRow, { backgroundColor: theme.backgroundDefault, marginTop: 1 }]}>
            <View style={{ flex: 1 }}>
              <ThemedText>Checking Mode</ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                Paste number only without skipping contact
              </ThemedText>
            </View>
            <Switch
              value={checkingMode}
              onValueChange={setCheckingMode}
              trackColor={{ true: theme.primary }}
            />
          </View>
        </View>

        <View style={styles.section}>
          <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>
            SENDING PACER
          </ThemedText>
          <View style={[styles.optionRow, { backgroundColor: theme.backgroundDefault }]}>
            <View style={{ flex: 1 }}>
              <ThemedText>Enable Timer</ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                Wait random time between messages
              </ThemedText>
            </View>
            <Switch
              value={pacingEnabled}
              onValueChange={setPacingEnabled}
              trackColor={{ true: theme.primary }}
            />
          </View>
          {pacingEnabled && (
            <>
              <View style={[styles.optionRow, { backgroundColor: theme.backgroundDefault, marginTop: 1 }]}>
                <View style={{ flex: 1 }}>
                  <ThemedText>Timer Range (seconds)</ThemedText>
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>
                    From {minPacing} to {maxPacing} sec
                  </ThemedText>
                </View>
                <View style={styles.counterContainer}>
                  <View style={styles.rangeControl}>
                    <Pressable 
                      onPress={() => setMinPacing(Math.max(5, minPacing - 5))}
                      style={styles.pacingButton}
                    >
                      <Feather name="minus" size={16} color={theme.primary} />
                    </Pressable>
                    <ThemedText type="small" style={{ width: 25, textAlign: 'center' }}>{minPacing}</ThemedText>
                    <Pressable 
                      onPress={() => setMinPacing(Math.min(maxPacing - 5, minPacing + 5))}
                      style={styles.pacingButton}
                    >
                      <Feather name="plus" size={16} color={theme.primary} />
                    </Pressable>
                  </View>
                  <ThemedText type="small" style={{ marginHorizontal: 4 }}>-</ThemedText>
                  <View style={styles.rangeControl}>
                    <Pressable 
                      onPress={() => setMaxPacing(Math.max(minPacing + 5, maxPacing - 5))}
                      style={styles.pacingButton}
                    >
                      <Feather name="minus" size={16} color={theme.primary} />
                    </Pressable>
                    <ThemedText type="small" style={{ width: 25, textAlign: 'center' }}>{maxPacing}</ThemedText>
                    <Pressable 
                      onPress={() => setMaxPacing(Math.min(120, maxPacing + 5))}
                      style={styles.pacingButton}
                    >
                      <Feather name="plus" size={16} color={theme.primary} />
                    </Pressable>
                  </View>
                </View>
              </View>
              <View style={[styles.optionRow, { backgroundColor: theme.backgroundDefault, marginTop: 1 }]}>
                <View style={{ flex: 1 }}>
                  <ThemedText>Vibrate when ready</ThemedText>
                </View>
                <Switch
                  value={pacingVibration}
                  onValueChange={setPacingVibration}
                  trackColor={{ true: theme.primary }}
                />
              </View>
            </>
          )}
        </View>

        <View style={styles.section}>
          <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>
            RECIPIENTS
          </ThemedText>
          <View style={[styles.recipientContainer, { backgroundColor: theme.backgroundDefault }]}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
              <View style={styles.chipContainer}>
                {selectedGroupIds.map((groupId) => {
                  const group = groups.find(g => g.id === groupId);
                  if (!group) return null;
                  return (
                    <RecipientChip
                      key={group.id}
                      label={group.name}
                      icon="folder"
                      onRemove={() => handleRemoveGroup(group.id)}
                    />
                  );
                })}
                {selectedContacts.map((contact) => (
                  <RecipientChip
                    key={contact.id}
                    contact={contact}
                    onRemove={() => handleRemoveRecipient(contact.id)}
                  />
                ))}
                <Pressable
                  onPress={handleAddRecipient}
                  disabled={sendingIndex !== null}
                  style={({ pressed }) => [
                    styles.addRecipientButton,
                    { backgroundColor: theme.chipBackground, opacity: pressed || sendingIndex !== null ? 0.7 : 1 },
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
              <View style={styles.pickerSegmentContainer}>
                <Pressable 
                  onPress={() => setPickerSegment("contacts")}
                  style={[styles.pickerSegment, pickerSegment === "contacts" && { borderBottomColor: theme.primary, borderBottomWidth: 2 }]}
                >
                  <ThemedText style={pickerSegment === "contacts" ? { color: theme.primary, fontWeight: "600" } : { color: theme.textSecondary }}>Contacts</ThemedText>
                </Pressable>
                <Pressable 
                  onPress={() => setPickerSegment("groups")}
                  style={[styles.pickerSegment, pickerSegment === "groups" && { borderBottomColor: theme.primary, borderBottomWidth: 2 }]}
                >
                  <ThemedText style={pickerSegment === "groups" ? { color: theme.primary, fontWeight: "600" } : { color: theme.textSecondary }}>Groups</ThemedText>
                </Pressable>
              </View>
              <Pressable onPress={() => setShowRecipientPicker(false)}>
                <ThemedText style={{ color: theme.primary }}>Done</ThemedText>
              </Pressable>
            </View>
            <ScrollView style={styles.pickerList} nestedScrollEnabled>
              {pickerSegment === "contacts" ? (
                contacts.map((contact) => {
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
                })
              ) : (
                groups.map((group) => {
                  const isSelected = selectedGroupIds.includes(group.id);
                  return (
                    <Pressable
                      key={group.id}
                      onPress={() => handleToggleGroup(group.id)}
                      style={({ pressed }) => [
                        styles.pickerRow,
                        { opacity: pressed ? 0.7 : 1 },
                      ]}
                    >
                      <View style={styles.pickerRowContent}>
                        <View style={[styles.contactAvatar, { backgroundColor: theme.secondary }]}>
                          <Feather name="folder" size={18} color="#FFFFFF" />
                        </View>
                        <View style={styles.contactInfo}>
                          <ThemedText>{group.name}</ThemedText>
                          <ThemedText type="small" style={{ color: theme.textSecondary }}>
                            {group.memberIds.length} member(s)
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
                })
              )}
            </ScrollView>
          </View>
        ) : null}

        <View style={styles.section}>
          <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>
            MESSAGE OPTIONS
          </ThemedText>
          <View style={[styles.optionRow, { backgroundColor: theme.backgroundDefault }]}>
            <View style={{ flex: 1 }}>
              <ThemedText>Messages per recipient</ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                Send multiple personalized versions to each person
              </ThemedText>
            </View>
            <View style={styles.counterContainer}>
              <Pressable 
                onPress={() => setMessageCount(Math.max(1, messageCount - 1))}
                style={({ pressed }) => [styles.counterButton, { opacity: pressed ? 0.6 : 1 }]}
              >
                <Feather name="minus" size={20} color={theme.primary} />
              </Pressable>
              <ThemedText style={styles.counterText}>{messageCount}</ThemedText>
              <Pressable 
                onPress={() => setMessageCount(Math.min(10, messageCount + 1))}
                style={({ pressed }) => [styles.counterButton, { opacity: pressed ? 0.6 : 1 }]}
              >
                <Feather name="plus" size={20} color={theme.primary} />
              </Pressable>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>
            MESSAGES
          </ThemedText>
          <View style={styles.messageTabs}>
            {messages.map((_, index) => (
              <Pressable
                key={index}
                onPress={() => setActiveMessageIndex(index)}
                style={[
                  styles.messageTab,
                  { backgroundColor: theme.backgroundDefault },
                  activeMessageIndex === index && { borderColor: theme.primary, borderWidth: 2 }
                ]}
              >
                <ThemedText style={activeMessageIndex === index ? { color: theme.primary, fontWeight: '600' } : { color: theme.textSecondary }}>
                  Msg {index + 1}
                </ThemedText>
              </Pressable>
            ))}
          </View>
          <View style={styles.variableBar}>
            {variables.map((v) => (
              <VariableButton
                key={v.key}
                label={v.label}
                onPress={() => handleInsertVariable(v.key)}
                disabled={sendingIndex !== null}
              />
            ))}
            {customVariables.map((v) => (
              <VariableButton
                key={v.id}
                label={v.name}
                onPress={() => handleInsertVariable(`{${v.name}}`)}
                disabled={sendingIndex !== null}
              />
            ))}
          </View>
          <TextInput
            style={[
              styles.messageInput,
              { backgroundColor: theme.backgroundDefault, color: theme.text },
            ]}
            multiline
            placeholder={`Type message ${activeMessageIndex + 1} here...`}
            placeholderTextColor={theme.textSecondary}
            value={messages[activeMessageIndex] || ""}
            onChangeText={(text) => {
              setMessages((prev) => {
                const newMsgs = [...prev];
                newMsgs[activeMessageIndex] = text;
                return newMsgs;
              });
            }}
            multiline
            textAlignVertical="top"
          />
        </View>

        {allRecipients.length > 0 && messages.some(m => m.trim()) && sendingIndex === null ? (
          <View style={styles.section}>
            <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>
              PREVIEW (RECIPIENT 1)
            </ThemedText>
            {messages.map((msg, index) => msg.trim() ? (
              <View key={index} style={{ marginBottom: Spacing.sm }}>
                <ThemedText type="small" style={{ color: theme.textSecondary, marginBottom: 4 }}>
                  Message {index + 1}
                </ThemedText>
                <PreviewCard
                  contact={allRecipients[0]}
                  message={personalizeMessage(allRecipients[0], msg, customVariables)}
                />
              </View>
            ) : null)}
          </View>
        ) : null}

        {sendingIndex === null && (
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
        )}

        <View style={styles.sendButtonContainer}>
          <Button 
            onPress={sendingIndex === null ? handleSend : handleNextRecipient} 
            disabled={sending && sendingIndex === null}
          >
            {sendingIndex !== null 
              ? `Next (${sendingIndex + 1}/${recipientList.length})` 
              : (sending ? "Sending..." : (isScheduled ? "Schedule Message" : "Send Now"))}
          </Button>
        </View>
      </KeyboardAwareScrollViewCompat>

      {sendingIndex !== null && (
        <ThemedView style={[styles.footerActions, { paddingBottom: insets.bottom + Spacing.md, backgroundColor: theme.backgroundDefault }]}>
          <View style={styles.footerActionRow}>
            <Pressable 
              onPress={handlePrevRecipient}
              disabled={sendingIndex === 0}
              style={({ pressed }) => [
                styles.backButton, 
                { backgroundColor: theme.backgroundSecondary, opacity: (pressed || sendingIndex === 0) ? 0.6 : 1 }
              ]}
            >
              <Feather name="chevron-left" size={24} color={theme.text} />
            </Pressable>
            <Button 
              onPress={handleNextRecipient}
              style={{ flex: 1, marginLeft: Spacing.sm }}
            >
              {timerSeconds > 0 && pacingEnabled ? `Next (${timerSeconds}s)` : "Next"}
            </Button>
          </View>
        </ThemedView>
      )}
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
    minWidth: 60,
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
  pickerSegmentContainer: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  pickerSegment: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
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
  variableBar: {
    flexDirection: "row",
    flexWrap: "wrap",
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
  sendingStatus: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    marginBottom: Spacing.lg,
  },
  sendingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    gap: Spacing.md,
  },
  sendingActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timerContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerText: {
    fontSize: 20,
    fontWeight: '900',
    color: '#007AFF',
  },
  footerActions: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 100,
  },
  footerActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rangeControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pacingButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#007AFF15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    gap: Spacing.md,
  },
  counterContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0, 122, 255, 0.1)",
    borderRadius: BorderRadius.sm,
    padding: 4,
  },
  counterButton: {
    padding: Spacing.xs,
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  counterText: {
    paddingHorizontal: Spacing.sm,
    fontWeight: "600",
    minWidth: 30,
    textAlign: "center",
    fontSize: 16,
  },
  messageTabs: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  messageTab: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: "transparent",
  },
});


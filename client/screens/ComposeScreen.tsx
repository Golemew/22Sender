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
  
  const [sendingIndex, setSendingIndex] = useState<number | null>(null);
  const [recipientList, setRecipientList] = useState<Contact[]>([]);

  const [pacingEnabled, setPacingEnabled] = useState(false);
  const [minPacing, setMinPacing] = useState(10);
  const [maxPacing, setMaxPacing] = useState(30);
  const [pacingVibration, setPacingVibration] = useState(false);
  const [autoSendEnabled, setAutoSendEnabled] = useState(false);
  const [checkingMode, setCheckingMode] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [isTimerActive, setIsTimerActive] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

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
          if (autoSendEnabled && autoSendCallbackRef.current) {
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
        setMessages(prev => {
          const newMsgs = [...prev];
          newMsgs[activeMessageIndex] = template.content;
          return newMsgs;
        });
      }
    }
  }, [route.params?.templateId, templates, activeMessageIndex]);

  const [syncIndices, setSyncIndices] = useState<Record<string, number>>({});

  const personalizeMessage = useCallback((contact: Contact, msg: string, variablesList: Variable[]) => {
    if (checkingMode) return "";
    let personalized = msg
      .replace(/{first_name}/g, contact.firstName)
      .replace(/{last_name}/g, contact.lastName);

    variablesList.forEach(v => {
      const regex = new RegExp(`\\{${v.name}:(\\d+)\\}`, 'gi');
      personalized = personalized.replace(regex, (match, indexStr) => {
        const idx = parseInt(indexStr) - 1;
        return v.options[idx] || "";
      });
    });

    const currentSyncIndices: Record<string, number> = { ...syncIndices };
    let changed = false;

    variablesList.forEach(v => {
      const normalRegex = new RegExp(`\\{${v.name}\\}`, 'gi');
      personalized = personalized.replace(normalRegex, () => {
        return v.options[Math.floor(Math.random() * v.options.length)] || "";
      });

      const syncRegex = new RegExp(`\\{${v.name}:sync:([^}]+)\\}`, 'gi');
      personalized = personalized.replace(syncRegex, (match, syncId) => {
        if (currentSyncIndices[syncId] === undefined) {
          currentSyncIndices[syncId] = Math.floor(Math.random() * 100);
          changed = true;
        }
        const idx = currentSyncIndices[syncId] % v.options.length;
        return v.options[idx] || "";
      });
    });

    if (changed) {
      setSyncIndices(currentSyncIndices);
    }

    if (contact.variables) {
      Object.entries(contact.variables).forEach(([key, value]) => {
        const regex = new RegExp(`\\{${key}\\}`, 'gi');
        personalized = personalized.replace(regex, value);
      });
    }

    // FINAL CHECK: If checking mode is on, return empty string regardless of personalization result
    return checkingMode ? "" : personalized;
  }, [checkingMode, syncIndices]);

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

  const openSMSApp = useCallback(async (contact: Contact, personalizedMsg: string) => {
    const phoneNumber = contact.phone || "";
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
  }, [checkingMode]);

  const handleSend = async () => {
    if (allRecipients.length === 0) {
      Alert.alert("No Recipients", "Please add at least one recipient or group.");
      return;
    }
    
    if (!checkingMode && messages.some(m => !m.trim())) {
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

    setRecipientList(allRecipients);
    setSendingIndex(0);
    setSending(true);
    
    if (pacingEnabled) {
      startNewTimer();
    }
    
    const firstContact = allRecipients[0];
    const firstPersonalized = personalizeMessage(firstContact, messages[0], customVariables);
    await openSMSApp(firstContact, firstPersonalized);
  };

  const handlePrevRecipient = useCallback(async () => {
    if (sendingIndex === null || sendingIndex <= 0) return;
    const prevIndex = checkingMode 
      ? Math.max(0, sendingIndex - messageCount)
      : sendingIndex - 1;
    setSendingIndex(prevIndex);
    if (pacingEnabled) startNewTimer();
    const recipientIdx = Math.floor(prevIndex / messageCount);
    const messageIdx = prevIndex % messageCount;
    const contact = recipientList[recipientIdx];
    const personalized = personalizeMessage(contact, messages[messageIdx], customVariables);
    await openSMSApp(contact, personalized);
  }, [sendingIndex, recipientList, messageCount, pacingEnabled, startNewTimer, messages, personalizeMessage, customVariables, openSMSApp, checkingMode]);

  const handleNextRecipient = useCallback(async () => {
    if (sendingIndex === null) return;
    const nextIndex = checkingMode
      ? sendingIndex + messageCount
      : sendingIndex + 1;
    const totalSteps = recipientList.length * messageCount;

    if (nextIndex < totalSteps) {
      setSendingIndex(nextIndex);
      if (pacingEnabled) startNewTimer();
      const recipientIdx = Math.floor(nextIndex / messageCount);
      const messageIdx = nextIndex % messageCount;
      const contact = recipientList[recipientIdx];
      const personalized = personalizeMessage(contact, messages[messageIdx], customVariables);
      await openSMSApp(contact, personalized);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await sendMessage({
        content: messages.join("\n---\n"),
        recipientIds: recipientList.map((c) => c.id),
        status: "sent",
        sentAt: new Date().toISOString(),
      });
      Alert.alert("Finished", `Processed ${recipientList.length} recipient(s).`, [{ text: "OK", onPress: () => navigation.goBack() }]);
      setSending(false);
      setSendingIndex(null);
    }
  }, [sendingIndex, recipientList, messageCount, pacingEnabled, startNewTimer, messages, personalizeMessage, customVariables, openSMSApp, sendMessage, navigation, checkingMode]);

  useEffect(() => {
    autoSendCallbackRef.current = handleNextRecipient;
  }, [handleNextRecipient]);

  const handleCancel = () => {
    if (sendingIndex !== null) {
      Alert.alert("Stop Sending?", "Are you sure you want to stop?", [
        { text: "Continue", style: "cancel" },
        { text: "Stop", style: "destructive", onPress: () => {
          setSending(false);
          setSendingIndex(null);
          navigation.goBack();
        }},
      ]);
    } else {
      navigation.goBack();
    }
  };

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.md }]}>
        <Pressable onPress={handleCancel} style={({ pressed }) => [styles.headerButton, { opacity: pressed ? 0.6 : 1 }]}>
          <ThemedText style={{ color: theme.primary }}>Cancel</ThemedText>
        </Pressable>
        <ThemedText type="h4">Compose</ThemedText>
        <Pressable onPress={sendingIndex === null ? handleSend : handleNextRecipient} disabled={sending && sendingIndex === null} style={({ pressed }) => [styles.headerButton, { opacity: pressed ? 0.6 : 1 }]}>
          <ThemedText style={{ color: theme.primary, fontWeight: "600" }}>
            {sendingIndex !== null ? (timerSeconds > 0 && pacingEnabled ? `${timerSeconds}s` : "Next") : (isScheduled ? "Schedule" : "Send")}
          </ThemedText>
        </Pressable>
      </View>

      <KeyboardAwareScrollViewCompat style={styles.scrollView} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.xl }]}>
        {sendingIndex !== null && (
          <View style={[styles.sendingStatus, { backgroundColor: theme.primary + '20', borderColor: theme.primary }]}>
            <View style={styles.sendingHeader}>
              <View style={{ flex: 1 }}>
                <ThemedText style={{ color: theme.primary, fontWeight: '600' }}>
                  Sending {sendingIndex + 1} of {recipientList.length * messageCount}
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
          </View>
        )}

        {sendingIndex !== null && (
          <View style={styles.section}>
            <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>LIVE SETTINGS</ThemedText>
            <View style={[styles.optionRow, { backgroundColor: theme.backgroundDefault }]}>
              <View style={{ flex: 1 }}>
                <ThemedText>Auto-Send Mode</ThemedText>
              </View>
              <Switch value={autoSendEnabled} onValueChange={setAutoSendEnabled} trackColor={{ true: theme.primary }} />
            </View>
            <View style={[styles.optionRow, { backgroundColor: theme.backgroundDefault, marginTop: 1 }]}>
              <View style={{ flex: 1 }}>
                <ThemedText>Checking Mode</ThemedText>
              </View>
              <Switch value={checkingMode} onValueChange={setCheckingMode} trackColor={{ true: theme.primary }} />
            </View>
            <View style={[styles.optionRow, { backgroundColor: theme.backgroundDefault, marginTop: 1 }]}>
              <View style={{ flex: 1 }}>
                <ThemedText>Timer Pacer</ThemedText>
              </View>
              <Switch value={pacingEnabled} onValueChange={setPacingEnabled} trackColor={{ true: theme.primary }} />
            </View>
          </View>
        )}

        {sendingIndex === null && (
          <>
            <View style={styles.section}>
              <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>RECIPIENTS</ThemedText>
              <Pressable 
                onPress={() => setShowRecipientPicker(!showRecipientPicker)}
                style={[styles.optionRow, { backgroundColor: theme.backgroundDefault }]}
              >
                <Feather name="users" size={20} color={theme.primary} />
                <View style={{ flex: 1, marginLeft: Spacing.sm }}>
                  <ThemedText>{allRecipients.length > 0 ? `${allRecipients.length} recipients selected` : "Select recipients or groups"}</ThemedText>
                </View>
                <Feather name={showRecipientPicker ? "chevron-up" : "chevron-down"} size={20} color={theme.textSecondary} />
              </Pressable>

              {showRecipientPicker && (
                <View style={styles.pickerContainer}>
                  <View style={styles.segmentControl}>
                    <Pressable 
                      onPress={() => setPickerSegment("contacts")}
                      style={[styles.segment, pickerSegment === "contacts" && { backgroundColor: theme.backgroundSecondary }]}
                    >
                      <ThemedText style={pickerSegment === "contacts" ? { fontWeight: "600" } : { color: theme.textSecondary }}>Contacts</ThemedText>
                    </Pressable>
                    <Pressable 
                      onPress={() => setPickerSegment("groups")}
                      style={[styles.segment, pickerSegment === "groups" && { backgroundColor: theme.backgroundSecondary }]}
                    >
                      <ThemedText style={pickerSegment === "groups" ? { fontWeight: "600" } : { color: theme.textSecondary }}>Groups</ThemedText>
                    </Pressable>
                  </View>

                  <ScrollView style={{ maxHeight: 200 }}>
                    {pickerSegment === "contacts" ? (
                      contacts.map(contact => (
                        <Pressable 
                          key={contact.id}
                          onPress={() => handleToggleContact(contact)}
                          style={styles.pickerItem}
                        >
                          <ThemedText>{contact.firstName} {contact.lastName}</ThemedText>
                          {selectedContacts.find(c => c.id === contact.id) && <Feather name="check" size={18} color={theme.primary} />}
                        </Pressable>
                      ))
                    ) : (
                      groups.map(group => (
                        <Pressable 
                          key={group.id}
                          onPress={() => handleToggleGroup(group.id)}
                          style={styles.pickerItem}
                        >
                          <ThemedText>{group.name} ({group.memberIds.length})</ThemedText>
                          {selectedGroupIds.includes(group.id) && <Feather name="check" size={18} color={theme.primary} />}
                        </Pressable>
                      ))
                    )}
                  </ScrollView>
                </View>
              )}
            </View>

            <View style={styles.section}>
              <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>SCHEDULING</ThemedText>
              <View style={[styles.optionRow, { backgroundColor: theme.backgroundDefault }]}>
                <Feather name="calendar" size={20} color={theme.primary} />
                <View style={{ flex: 1, marginLeft: Spacing.sm }}>
                  <ThemedText>Schedule for later</ThemedText>
                </View>
                <Switch value={isScheduled} onValueChange={setIsScheduled} trackColor={{ true: theme.primary }} />
              </View>

              {isScheduled && (
                <View style={styles.datePickerContainer}>
                  <Pressable onPress={() => setShowDatePicker(true)} style={styles.dateButton}>
                    <ThemedText>{scheduledDate.toLocaleDateString()}</ThemedText>
                  </Pressable>
                  <Pressable onPress={() => setShowTimePicker(true)} style={styles.dateButton}>
                    <ThemedText>{scheduledDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</ThemedText>
                  </Pressable>
                </View>
              )}

              {showDatePicker && (
                <DateTimePicker
                  value={scheduledDate}
                  mode="date"
                  onChange={(event, date) => {
                    setShowDatePicker(false);
                    if (date) setScheduledDate(date);
                  }}
                />
              )}
              {showTimePicker && (
                <DateTimePicker
                  value={scheduledDate}
                  mode="time"
                  onChange={(event, date) => {
                    setShowTimePicker(false);
                    if (date) setScheduledDate(date);
                  }}
                />
              )}
            </View>

            <View style={styles.section}>
              <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>MESSAGE SETTINGS</ThemedText>
              <View style={[styles.optionRow, { backgroundColor: theme.backgroundDefault }]}>
                <View style={{ flex: 1 }}>
                  <ThemedText>Number of messages</ThemedText>
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>Messages per recipient</ThemedText>
                </View>
                <View style={styles.countControl}>
                  <Pressable onPress={() => setMessageCount(Math.max(1, messageCount - 1))} style={styles.countButton}>
                    <Feather name="minus" size={16} color={theme.text} />
                  </Pressable>
                  <ThemedText style={styles.countText}>{messageCount}</ThemedText>
                  <Pressable onPress={() => setMessageCount(messageCount + 1)} style={styles.countButton}>
                    <Feather name="plus" size={16} color={theme.text} />
                  </Pressable>
                </View>
              </View>

              {messageCount > 1 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.messageTabs}>
                  {Array.from({ length: messageCount }).map((_, i) => (
                    <Pressable 
                      key={i}
                      onPress={() => setActiveMessageIndex(i)}
                      style={[styles.messageTab, activeMessageIndex === i && { backgroundColor: theme.primary }]}
                    >
                      <ThemedText style={activeMessageIndex === i ? { color: '#FFF' } : { color: theme.textSecondary }}>Msg {i + 1}</ThemedText>
                    </Pressable>
                  ))}
                </ScrollView>
              )}
            </View>

            <View style={styles.section}>
              <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>ADVANCED SENDING</ThemedText>
              <View style={[styles.optionRow, { backgroundColor: theme.backgroundDefault }]}>
                <View style={{ flex: 1 }}>
                  <ThemedText>Auto-Send Mode</ThemedText>
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>Trigger "Next" when timer is ready</ThemedText>
                </View>
                <Switch value={autoSendEnabled} onValueChange={setAutoSendEnabled} trackColor={{ true: theme.primary }} />
              </View>
              <View style={[styles.optionRow, { backgroundColor: theme.backgroundDefault, marginTop: 1 }]}>
                <View style={{ flex: 1 }}>
                  <ThemedText>Checking Mode</ThemedText>
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>Paste number only</ThemedText>
                </View>
                <Switch value={checkingMode} onValueChange={setCheckingMode} trackColor={{ true: theme.primary }} />
              </View>
            </View>

            <View style={styles.section}>
              <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>SENDING PACER</ThemedText>
              <View style={[styles.optionRow, { backgroundColor: theme.backgroundDefault }]}>
                <View style={{ flex: 1 }}><ThemedText>Enable Timer</ThemedText></View>
                <Switch value={pacingEnabled} onValueChange={setPacingEnabled} trackColor={{ true: theme.primary }} />
              </View>
              {pacingEnabled && (
                <>
                  <View style={[styles.optionRow, { backgroundColor: theme.backgroundDefault, marginTop: 1 }]}>
                    <View style={{ flex: 1 }}>
                      <ThemedText>Min Pacing (seconds)</ThemedText>
                    </View>
                    <TextInput 
                      value={minPacing.toString()} 
                      onChangeText={t => setMinPacing(parseInt(t) || 0)}
                      keyboardType="numeric"
                      style={[styles.numericInput, { color: theme.text }]}
                    />
                  </View>
                  <View style={[styles.optionRow, { backgroundColor: theme.backgroundDefault, marginTop: 1 }]}>
                    <View style={{ flex: 1 }}>
                      <ThemedText>Max Pacing (seconds)</ThemedText>
                    </View>
                    <TextInput 
                      value={maxPacing.toString()} 
                      onChangeText={t => setMaxPacing(parseInt(t) || 0)}
                      keyboardType="numeric"
                      style={[styles.numericInput, { color: theme.text }]}
                    />
                  </View>
                  <View style={[styles.optionRow, { backgroundColor: theme.backgroundDefault, marginTop: 1 }]}>
                    <View style={{ flex: 1 }}>
                      <ThemedText>Haptic Feedback</ThemedText>
                    </View>
                    <Switch value={pacingVibration} onValueChange={setPacingVibration} trackColor={{ true: theme.primary }} />
                  </View>
                </>
              )}
            </View>
          </>
        )}

        <View style={styles.section}>
          <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>MESSAGES</ThemedText>
          <View style={styles.variableBar}>
            {variables.map((v) => <VariableButton key={v.key} label={v.label} onPress={() => handleInsertVariable(v.key)} />)}
            {customVariables.map((v) => <VariableButton key={v.id} label={v.name} onPress={() => handleInsertVariable(`{${v.name}}`)} />)}
          </View>
          <TextInput
            style={[styles.messageInput, { backgroundColor: theme.backgroundDefault, color: theme.text }]}
            multiline
            placeholder="Type message here..."
            placeholderTextColor={theme.textSecondary}
            value={messages[activeMessageIndex] || ""}
            onChangeText={(text) => setMessages(prev => {
              const newMsgs = [...prev];
              newMsgs[activeMessageIndex] = text;
              return newMsgs;
            })}
            textAlignVertical="top"
          />
        </View>

        {sendingIndex === null && allRecipients.length > 0 && (
          <View style={styles.section}>
            <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>PREVIEW</ThemedText>
            <PreviewCard 
              contact={allRecipients[0]}
              message={messages[activeMessageIndex] || ""}
              personalize={(c, m) => personalizeMessage(c, m, customVariables)}
            />
          </View>
        )}

        <View style={styles.sendButtonContainer}>
          <Button onPress={sendingIndex === null ? handleSend : handleNextRecipient} disabled={sending && sendingIndex === null}>
            {sendingIndex !== null ? `Next (${sendingIndex + 1}/${recipientList.length * messageCount})` : "Start Sending"}
          </Button>
        </View>
      </KeyboardAwareScrollViewCompat>

      {sendingIndex !== null && (
        <ThemedView style={[styles.footerActions, { paddingBottom: insets.bottom + Spacing.md, backgroundColor: theme.backgroundDefault }]}>
          <View style={styles.footerActionRow}>
            <Pressable onPress={handlePrevRecipient} disabled={sendingIndex === 0} style={({ pressed }) => [styles.backButton, { backgroundColor: theme.backgroundSecondary, opacity: (pressed || sendingIndex === 0) ? 0.6 : 1 }]}>
              <Feather name="chevron-left" size={24} color={theme.text} />
            </Pressable>
            <Button onPress={handleNextRecipient} style={{ flex: 1, marginLeft: Spacing.sm }}>
              {timerSeconds > 0 && pacingEnabled ? `Next (${timerSeconds}s)` : "Next"}
            </Button>
          </View>
        </ThemedView>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: Spacing.lg, paddingBottom: Spacing.md },
  headerButton: { paddingVertical: Spacing.sm, paddingHorizontal: Spacing.sm, minWidth: 60 },
  scrollView: { flex: 1 },
  content: { paddingHorizontal: Spacing.lg, gap: Spacing.xl },
  section: { gap: Spacing.sm },
  sectionLabel: { fontWeight: "500", letterSpacing: 0.5 },
  optionRow: { flexDirection: "row", alignItems: "center", padding: Spacing.md, borderRadius: BorderRadius.sm },
  messageInput: { minHeight: 150, borderRadius: BorderRadius.sm, padding: Spacing.md, fontSize: 16 },
  variableBar: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm, marginBottom: Spacing.sm },
  sendingStatus: { padding: Spacing.md, borderRadius: BorderRadius.sm, borderWidth: 1, marginBottom: Spacing.md },
  sendingHeader: { flexDirection: "row", alignItems: "center" },
  timerContainer: { width: 50, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center" },
  timerText: { fontWeight: "bold" },
  footerActions: { position: "absolute", bottom: 0, left: 0, right: 0, padding: Spacing.lg, borderTopWidth: 1, borderTopColor: "#E0E0E0" },
  footerActionRow: { flexDirection: "row", alignItems: "center" },
  backButton: { width: 50, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center" },
  sendButtonContainer: { marginTop: Spacing.md },
  pickerContainer: { padding: Spacing.sm, borderRadius: BorderRadius.sm, backgroundColor: 'rgba(0,0,0,0.05)', marginTop: 4 },
  segmentControl: { flexDirection: 'row', marginBottom: Spacing.sm, gap: 4 },
  segment: { flex: 1, padding: 8, borderRadius: 8, alignItems: 'center' },
  pickerItem: { flexDirection: 'row', justifyContent: 'space-between', padding: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(0,0,0,0.1)' },
  datePickerContainer: { flexDirection: 'row', gap: 8, marginTop: 4 },
  dateButton: { flex: 1, padding: 12, borderRadius: 8, backgroundColor: 'rgba(0,0,0,0.05)', alignItems: 'center' },
  countControl: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  countButton: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.1)', alignItems: 'center', justifyContent: 'center' },
  countText: { fontSize: 18, fontWeight: '600', minWidth: 20, textAlign: 'center' },
  messageTabs: { flexDirection: 'row', marginTop: 4 },
  messageTab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginRight: 8, backgroundColor: 'rgba(0,0,0,0.05)' },
  numericInput: { width: 60, padding: 8, borderRadius: 8, backgroundColor: 'rgba(0,0,0,0.05)', textAlign: 'center' },
});

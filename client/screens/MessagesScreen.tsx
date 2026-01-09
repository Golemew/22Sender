import React, { useState, useCallback } from "react";
import { View, FlatList, StyleSheet, Pressable, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { HeaderTitle } from "@/components/HeaderTitle";
import { MessageCard } from "@/components/MessageCard";
import { SegmentedControl } from "@/components/SegmentedControl";
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { useMessages } from "@/hooks/useMessages";
import { Message } from "@/types";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const segments = ["Sent", "Scheduled", "Failed"];

export default function MessagesScreen() {
  const insets = useSafeAreaInsets();
  const { theme, isDark } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const [selectedSegment, setSelectedSegment] = useState(0);
  const { messages, refreshing, refresh } = useMessages();

  const filteredMessages = messages.filter((msg) => {
    switch (selectedSegment) {
      case 0:
        return msg.status === "sent";
      case 1:
        return msg.status === "scheduled";
      case 2:
        return msg.status === "failed";
      default:
        return true;
    }
  });

  const handleMessagePress = useCallback((message: Message) => {
    navigation.navigate("MessageDetail", { messageId: message.id });
  }, [navigation]);

  const renderItem = useCallback(({ item }: { item: Message }) => (
    <MessageCard message={item} onPress={() => handleMessagePress(item)} />
  ), [handleMessagePress]);

  const keyExtractor = useCallback((item: Message) => item.id, []);

  const renderEmptyState = () => {
    const titles = [
      "No sent messages yet",
      "No scheduled messages",
      "No failed messages",
    ];
    const descriptions = [
      "Compose your first bulk message to get started",
      "Schedule messages to send at a specific time",
      "Failed messages will appear here for retry",
    ];
    return (
      <EmptyState
        icon="message-circle"
        title={titles[selectedSegment]}
        description={descriptions[selectedSegment]}
        actionLabel={selectedSegment === 0 ? "Start Composing" : undefined}
        onAction={selectedSegment === 0 ? () => navigation.navigate("Compose") : undefined}
      />
    );
  };

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.lg }]}>
        <HeaderTitle title="MySender" />
        <Pressable
          style={({ pressed }) => [
            styles.filterButton,
            { opacity: pressed ? 0.6 : 1 },
          ]}
        >
          <Feather name="filter" size={20} color={theme.primary} />
        </Pressable>
      </View>
      <View style={styles.segmentContainer}>
        <SegmentedControl
          segments={segments}
          selectedIndex={selectedSegment}
          onChange={setSelectedSegment}
        />
      </View>
      <FlatList
        style={styles.list}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: 49 + insets.bottom + Spacing["4xl"] },
          filteredMessages.length === 0 && styles.emptyList,
        ]}
        data={filteredMessages}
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
  filterButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentContainer: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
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

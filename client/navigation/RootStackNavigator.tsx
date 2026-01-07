import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MainTabNavigator from "@/navigation/MainTabNavigator";
import ComposeScreen from "@/screens/ComposeScreen";
import ContactDetailScreen from "@/screens/ContactDetailScreen";
import GroupDetailScreen from "@/screens/GroupDetailScreen";
import MessageDetailScreen from "@/screens/MessageDetailScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type RootStackParamList = {
  Main: undefined;
  Compose: { templateId?: string } | undefined;
  ContactDetail: { contactId: string };
  GroupDetail: { groupId: string };
  MessageDetail: { messageId: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="Main"
        component={MainTabNavigator}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Compose"
        component={ComposeScreen}
        options={{
          presentation: "modal",
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="ContactDetail"
        component={ContactDetailScreen}
        options={{
          headerTitle: "Contact",
        }}
      />
      <Stack.Screen
        name="GroupDetail"
        component={GroupDetailScreen}
        options={{
          headerTitle: "Group",
        }}
      />
      <Stack.Screen
        name="MessageDetail"
        component={MessageDetailScreen}
        options={{
          headerTitle: "Message",
        }}
      />
    </Stack.Navigator>
  );
}

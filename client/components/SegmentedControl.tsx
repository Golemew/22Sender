import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import Animated, {
  useAnimatedStyle,
  withTiming,
} from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

interface SegmentedControlProps {
  segments: string[];
  selectedIndex: number;
  onChange: (index: number) => void;
}

export function SegmentedControl({
  segments,
  selectedIndex,
  onChange,
}: SegmentedControlProps) {
  const { theme } = useTheme();

  const segmentWidth = 100 / segments.length;

  const indicatorStyle = useAnimatedStyle(() => ({
    left: withTiming(`${selectedIndex * segmentWidth}%`, { duration: 200 }),
    width: `${segmentWidth}%`,
  }));

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundDefault }]}>
      <Animated.View
        style={[
          styles.indicator,
          { backgroundColor: theme.backgroundRoot },
          indicatorStyle,
        ]}
      />
      {segments.map((segment, index) => (
        <Pressable
          key={segment}
          onPress={() => onChange(index)}
          style={styles.segment}
        >
          <ThemedText
            style={[
              styles.segmentText,
              {
                color: selectedIndex === index ? theme.text : theme.textSecondary,
                fontWeight: selectedIndex === index ? "600" : "400",
              },
            ]}
          >
            {segment}
          </ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    borderRadius: BorderRadius.xs,
    padding: 2,
    position: "relative",
  },
  indicator: {
    position: "absolute",
    top: 2,
    bottom: 2,
    borderRadius: BorderRadius.xs - 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 1,
    elevation: 1,
  },
  segment: {
    flex: 1,
    paddingVertical: Spacing.sm,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  segmentText: {
    fontSize: 13,
  },
});

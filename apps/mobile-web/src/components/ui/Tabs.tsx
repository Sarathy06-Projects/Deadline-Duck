import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { minTouchTarget } from '@/theme/tokens';

export interface TabItem<T extends string = string> {
  key: T;
  label: string;
  badge?: string | number;
}

export interface TabsProps<T extends string = string> {
  items: TabItem<T>[];
  activeKey: T;
  onChange: (key: T) => void;
}

export function Tabs<T extends string = string>({ items, activeKey, onChange }: TabsProps<T>) {
  const theme = useTheme();

  const isCompactGroup = items.length <= 3;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="tablist"
      contentContainerStyle={[
        styles.container,
        {
          minWidth: '100%',
          backgroundColor: theme.colors.secondary,
          borderRadius: theme.radii.full,
          padding: 4,
        },
      ]}
    >
      {items.map((item) => {
        const isActive = item.key === activeKey;
        return (
          <Pressable
            key={item.key}
            onPress={() => onChange(item.key)}
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: isActive }}
            style={({ pressed }) => [
              styles.tab,
              isCompactGroup ? styles.tabFlex : styles.tabScrollable,
              {
                minHeight: minTouchTarget - 6,
                borderRadius: theme.radii.full,
                backgroundColor: isActive ? theme.colors.surface : 'transparent',
                opacity: pressed ? 0.88 : 1,
                paddingHorizontal: isCompactGroup ? theme.spacing.sm : theme.spacing.md,
              },
              isActive ? theme.elevation('sm') : null,
            ]}
          >
            <Text
              style={[
                theme.typography.label,
                {
                  fontSize: 13,
                  color: isActive ? theme.colors.text : theme.colors.textSecondary,
                },
              ]}
            >
              {item.label}
            </Text>
            {item.badge !== undefined ? (
              <View
                style={[
                  styles.badge,
                  {
                    backgroundColor: isActive
                      ? theme.colors.primarySoft
                      : theme.colors.surfaceMuted,
                    borderRadius: theme.radii.full,
                  },
                ]}
              >
                <Text
                  style={[
                    theme.typography.caption,
                    {
                      color: isActive ? theme.colors.primary : theme.colors.textMuted,
                      fontWeight: '600',
                    },
                  ]}
                >
                  {item.badge}
                </Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    flexGrow: 1,
    minWidth: '100%',
    gap: 3,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  tabFlex: {
    flex: 1,
  },
  tabScrollable: {
    flexGrow: 1,
    flexShrink: 0,
  },
  badge: {
    paddingHorizontal: 7,
    paddingVertical: 1,
  },
});

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Card } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';

export default function NotFoundScreen() {
  const theme = useTheme();
  const router = useRouter();

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <Card
        title="Page not found"
        subtitle="The requested route does not exist."
        style={styles.card}
      >
        <View style={styles.content}>
          <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
            Check the URL or return to the application home screen.
          </Text>
          <Button label="Go home" onPress={() => router.replace('/')} />
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
  },
  content: {
    gap: 16,
  },
});

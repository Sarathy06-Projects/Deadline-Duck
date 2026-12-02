import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { Button } from './Button';
import { Modal } from './Modal';

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const theme = useTheme();

  return (
    <Modal
      visible={visible}
      onClose={loading ? () => undefined : onCancel}
      title={title}
      maxWidth={420}
      closeOnBackdropPress={!loading}
      footer={
        <View style={styles.actions}>
          <Button
            label={cancelLabel}
            variant="outline"
            size="sm"
            disabled={loading}
            onPress={onCancel}
          />
          <Button
            label={confirmLabel}
            variant={destructive ? 'danger' : 'primary'}
            size="sm"
            loading={loading}
            onPress={onConfirm}
          />
        </View>
      }
    >
      <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
        {message}
      </Text>
    </Modal>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
});

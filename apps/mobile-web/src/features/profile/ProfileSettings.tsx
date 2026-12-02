import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { updateProfileSchema, type UpdateProfileInput } from '@app/shared';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Input,
  LoadingIndicator,
  Tabs,
} from '@/components/ui';
import {
  useLogoutMutation,
  useRevokeSessionMutation,
  useSessionsQuery,
} from '@/hooks/useAuth';
import { useProfileQuery, useUpdateProfileMutation } from '@/hooks/useProfile';
import { useToast } from '@/hooks/useToast';
import { ApiClientError } from '@/services/apiClient';
import { useUiStore } from '@/stores/uiStore';
import { useTheme } from '@/theme/ThemeProvider';
import type { ThemePreference } from '@/types';
import { formatRelativeDate } from '@/utils/format';

export function ProfileSettings() {
  const theme = useTheme();
  const router = useRouter();
  const { showToast } = useToast();
  const themePreference = useUiStore((s) => s.themePreference);
  const setThemePreference = useUiStore((s) => s.setThemePreference);

  const profileQuery = useProfileQuery();
  const updateProfileMutation = useUpdateProfileMutation();
  const logoutMutation = useLogoutMutation();
  const sessionsQuery = useSessionsQuery(1, 5);
  const revokeSession = useRevokeSessionMutation();

  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [revokeTargetId, setRevokeTargetId] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      name: profileQuery.data?.name ?? '',
      email: profileQuery.data?.email ?? '',
    },
  });

  useEffect(() => {
    if (profileQuery.data) {
      reset({
        name: profileQuery.data.name,
        email: profileQuery.data.email,
      });
    }
  }, [profileQuery.data, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      await updateProfileMutation.mutateAsync(values);
      showToast({
        title: 'Profile saved',
        variant: 'success',
      });
    } catch (err) {
      if (err instanceof ApiClientError && err.details) {
        if (err.details.name?.[0]) setError('name', { message: err.details.name[0] });
        if (err.details.email?.[0]) setError('email', { message: err.details.email[0] });
      }
    }
  });

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
    } finally {
      setLogoutConfirmOpen(false);
      router.replace('/(auth)/login');
    }
  };

  return (
    <View style={styles.container}>
      <Card title="Profile">
        <View style={styles.form}>
          {updateProfileMutation.isError ? (
            <ErrorState
              title="Update failed"
              message={updateProfileMutation.error.message}
            />
          ) : null}

          <Controller
            control={control}
            name="name"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Display name"
                value={value ?? ''}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.name?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Email address"
                autoCapitalize="none"
                keyboardType="email-address"
                value={value ?? ''}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.email?.message}
              />
            )}
          />

          <View style={styles.actions}>
            <Button
              label="Save changes"
              disabled={!isDirty}
              loading={updateProfileMutation.isPending}
              onPress={() => {
                void onSubmit();
              }}
            />
          </View>
        </View>
      </Card>

      <Card title="Appearance" subtitle="Theme preference">
        <Tabs<ThemePreference>
          activeKey={themePreference}
          onChange={setThemePreference}
          items={[
            { key: 'light', label: 'Light' },
            { key: 'dark', label: 'Dark' },
            { key: 'system', label: 'System' },
          ]}
        />
      </Card>

      <Card title="Active Devices">
        {sessionsQuery.isLoading ? (
          <LoadingIndicator size="small" label="Loading sessions..." />
        ) : sessionsQuery.isError ? (
          <ErrorState
            message={sessionsQuery.error.message}
            onRetry={() => sessionsQuery.refetch()}
          />
        ) : !sessionsQuery.data || sessionsQuery.data.items.length === 0 ? (
          <EmptyState title="No active devices" description="Sign in to view active sessions." />
        ) : (
          <View style={styles.sessionList}>
            {sessionsQuery.data.items.map((s) => (
              <View
                key={s.id}
                style={[
                  styles.sessionRow,
                  {
                    backgroundColor: s.isCurrent ? theme.colors.pastelSky : theme.colors.surfaceMuted,
                    borderRadius: theme.radii.md,
                    padding: theme.spacing.md,
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[theme.typography.label, { color: theme.colors.text }]}>
                    {s.platform.charAt(0).toUpperCase() + s.platform.slice(1)}
                    {s.isCurrent ? ' • This device' : ''}
                  </Text>
                  <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                    Active {formatRelativeDate(s.createdAt)}
                  </Text>
                </View>
                <Button
                  label="Revoke"
                  variant="outline"
                  size="sm"
                  onPress={() => setRevokeTargetId(s.id)}
                />
              </View>
            ))}
          </View>
        )}
      </Card>

      <View style={styles.signOutWrap}>
        <Button
          label="Sign out"
          variant="danger"
          fullWidth
          onPress={() => setLogoutConfirmOpen(true)}
        />
      </View>

      <ConfirmDialog
        visible={Boolean(revokeTargetId)}
        title="Revoke device session?"
        message="This device will be signed out immediately."
        confirmLabel="Revoke"
        destructive
        loading={revokeSession.isPending}
        onCancel={() => setRevokeTargetId(null)}
        onConfirm={async () => {
          if (!revokeTargetId) return;
          await revokeSession.mutateAsync(revokeTargetId);
          setRevokeTargetId(null);
          showToast({ title: 'Session revoked', variant: 'success' });
        }}
      />

      <ConfirmDialog
        visible={logoutConfirmOpen}
        title="Sign out of Deadline Duck?"
        message="Your current session will be revoked on the server and cleared from this device."
        confirmLabel="Sign out"
        destructive
        loading={logoutMutation.isPending}
        onCancel={() => setLogoutConfirmOpen(false)}
        onConfirm={handleLogout}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 20,
  },
  form: {
    gap: 14,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  sessionList: {
    gap: 10,
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  signOutWrap: {
    paddingTop: 4,
  },
});

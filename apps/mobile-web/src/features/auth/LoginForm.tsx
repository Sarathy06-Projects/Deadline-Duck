import React, { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { loginSchema, type LoginInput } from '@app/shared';
import { Button, ErrorState, Input, type TextInputHandle } from '@/components/ui';
import { useLoginMutation } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { ApiClientError } from '@/services/apiClient';
import { useTheme } from '@/theme/ThemeProvider';

export function LoginForm() {
  const theme = useTheme();
  const router = useRouter();
  const { showToast } = useToast();
  const loginMutation = useLoginMutation();
  const passwordInputRef = useRef<TextInputHandle>(null);

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await loginMutation.mutateAsync(values);
      showToast({
        title: 'Welcome back',
        variant: 'success',
      });
      router.replace('/(dashboard)');
    } catch (err) {
      if (err instanceof ApiClientError && err.details) {
        if (err.details.email?.[0]) {
          setError('email', { message: err.details.email[0] });
        }
        if (err.details.password?.[0]) {
          setError('password', { message: err.details.password[0] });
        }
      }
    }
  });

  return (
    <View style={styles.form}>
      {loginMutation.isError ? (
        <ErrorState
          title="Sign in failed"
          message={loginMutation.error.message}
        />
      ) : null}

      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <Input
            label="Email address"
            placeholder="you@example.com"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            returnKeyType="next"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            onSubmitEditing={() => passwordInputRef.current?.focus()}
            error={errors.email?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <Input
            ref={passwordInputRef}
            label="Password"
            placeholder="Enter your password"
            autoComplete="password"
            enablePasswordToggle
            returnKeyType="done"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            onSubmitEditing={() => {
              void onSubmit();
            }}
            error={errors.password?.message}
          />
        )}
      />

      <Button
        label="Sign in"
        fullWidth
        loading={loginMutation.isPending}
        onPress={() => {
          void onSubmit();
        }}
      />

      <View style={styles.footerRow}>
        <Text style={[theme.typography.bodySmall, { color: theme.colors.textMuted }]}>
          Need an account?
        </Text>
        <Link href="/(auth)/register" asChild>
          <Pressable accessibilityRole="link" hitSlop={8}>
            <Text style={[theme.typography.label, { color: theme.colors.primary }]}>
              Create account
            </Text>
          </Pressable>
        </Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 16,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
});

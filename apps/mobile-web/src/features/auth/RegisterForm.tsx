import React, { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { registerSchema, type RegisterInput } from '@app/shared';
import { Button, ErrorState, Input, type TextInputHandle } from '@/components/ui';
import { useRegisterMutation } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { ApiClientError } from '@/services/apiClient';
import { useTheme } from '@/theme/ThemeProvider';

export function RegisterForm() {
  const theme = useTheme();
  const router = useRouter();
  const { showToast } = useToast();
  const registerMutation = useRegisterMutation();
  const emailRef = useRef<TextInputHandle>(null);
  const passwordRef = useRef<TextInputHandle>(null);

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await registerMutation.mutateAsync(values);
      showToast({
        title: 'Account created',
        description: 'Your workspace is ready.',
        variant: 'success',
      });
      router.replace('/(dashboard)');
    } catch (err) {
      if (err instanceof ApiClientError && err.details) {
        if (err.details.name?.[0]) setError('name', { message: err.details.name[0] });
        if (err.details.email?.[0]) setError('email', { message: err.details.email[0] });
        if (err.details.password?.[0]) setError('password', { message: err.details.password[0] });
      }
    }
  });

  return (
    <View style={styles.form}>
      {registerMutation.isError ? (
        <ErrorState
          title="Registration failed"
          message={registerMutation.error.message}
        />
      ) : null}

      <Controller
        control={control}
        name="name"
        render={({ field: { onChange, onBlur, value } }) => (
          <Input
            label="Full name"
            placeholder="Alex Rivera"
            autoComplete="name"
            returnKeyType="next"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            onSubmitEditing={() => emailRef.current?.focus()}
            error={errors.name?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <Input
            ref={emailRef}
            label="Email address"
            placeholder="alex@example.com"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            returnKeyType="next"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            onSubmitEditing={() => passwordRef.current?.focus()}
            error={errors.email?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <Input
            ref={passwordRef}
            label="Password"
            placeholder="Minimum 8 chars with letter and number"
            helperText="At least 8 characters including 1 letter and 1 number."
            autoComplete="new-password"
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
        label="Create account"
        fullWidth
        loading={registerMutation.isPending}
        onPress={() => {
          void onSubmit();
        }}
      />

      <View style={styles.footerRow}>
        <Text style={[theme.typography.bodySmall, { color: theme.colors.textMuted }]}>
          Already have an account?
        </Text>
        <Link href="/(auth)/login" asChild>
          <Pressable accessibilityRole="link" hitSlop={8}>
            <Text style={[theme.typography.label, { color: theme.colors.primary }]}>
              Sign in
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

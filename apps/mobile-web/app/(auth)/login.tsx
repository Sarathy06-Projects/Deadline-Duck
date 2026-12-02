import React from 'react';
import { AuthScreenLayout } from '@/features/auth/AuthScreenLayout';
import { LoginForm } from '@/features/auth/LoginForm';

export default function LoginScreen() {
  return (
    <AuthScreenLayout
      title="Welcome back"
      subtitle="Sign in to continue your daily flow"
    >
      <LoginForm />
    </AuthScreenLayout>
  );
}

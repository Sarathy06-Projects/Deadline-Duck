import React from 'react';
import { AuthScreenLayout } from '@/features/auth/AuthScreenLayout';
import { RegisterForm } from '@/features/auth/RegisterForm';

export default function RegisterScreen() {
  return (
    <AuthScreenLayout
      title="Create account"
      subtitle="Organize tasks, habits, and calm focus"
    >
      <RegisterForm />
    </AuthScreenLayout>
  );
}

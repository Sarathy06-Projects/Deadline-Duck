import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Button,
  Card,
  Checkbox,
  ConfirmDialog,
  Drawer,
  Dropdown,
  EmptyState,
  ErrorState,
  Input,
  LoadingIndicator,
  Modal,
  RadioGroup,
  Tabs,
  Textarea,
} from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import { useTheme } from '@/theme/ThemeProvider';

type ShowcaseTab = 'controls' | 'overlays' | 'feedback';

export function WorkspaceShowcase() {
  const theme = useTheme();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<ShowcaseTab>('controls');
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [region, setRegion] = useState<string | null>('us-east');
  const [priority, setPriority] = useState<'low' | 'normal' | 'high'>('normal');
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <View style={styles.container}>
      <Tabs<ShowcaseTab>
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          { key: 'controls', label: 'Form Controls' },
          { key: 'overlays', label: 'Modals & Drawers' },
          { key: 'feedback', label: 'States & Toasts', badge: 4 },
        ]}
      />

      {activeTab === 'controls' ? (
        <Card
          title="Universal Input Controls"
          subtitle="Shared accessible controls calibrated for mouse, keyboard, and Android touch"
        >
          <View style={styles.stack}>
            <Input
              label="Workspace Item Title"
              placeholder="e.g. Quarterly architecture review"
              value={title}
              onChangeText={setTitle}
            />

            <Dropdown
              label="Deployment Region"
              value={region}
              onChange={setRegion}
              options={[
                { label: 'US East (Virginia)', value: 'us-east', description: 'Lowest Vercel + Neon latency' },
                { label: 'EU Central (Frankfurt)', value: 'eu-central', description: 'GDPR regional compute' },
                { label: 'AP Southeast (Singapore)', value: 'ap-southeast', description: 'Asia-Pacific edge' },
              ]}
            />

            <RadioGroup
              label="Execution Priority"
              direction="horizontal"
              value={priority}
              onChange={setPriority}
              options={[
                { value: 'low', label: 'Low' },
                { value: 'normal', label: 'Normal' },
                { value: 'high', label: 'High' },
              ]}
            />

            <Textarea
              label="Implementation Notes"
              placeholder="Add cross-platform release notes..."
              value={notes}
              onChangeText={setNotes}
              maxLength={280}
              showCount
            />

            <Checkbox
              checked={notifyEmail}
              onChange={setNotifyEmail}
              label="Require confirmation before destructive actions"
              description="Enforces confirmation modal for session or data revocation."
            />

            <View style={styles.actionRow}>
              <Button
                label="Save Draft"
                onPress={() =>
                  showToast({
                    title: 'Draft saved locally',
                    description: `Region: ${region ?? 'none'} | Priority: ${priority}`,
                    variant: 'success',
                  })
                }
              />
              <Button
                label="Reset"
                variant="outline"
                onPress={() => {
                  setTitle('');
                  setNotes('');
                  setPriority('normal');
                }}
              />
            </View>
          </View>
        </Card>
      ) : null}

      {activeTab === 'overlays' ? (
        <Card
          title="Cross-Platform Overlays"
          subtitle="Keyboard Escape on Web and Hardware Back interception on Android"
        >
          <View style={styles.actionRow}>
            <Button label="Open Modal" onPress={() => setModalOpen(true)} />
            <Button label="Open Action Drawer" variant="secondary" onPress={() => setDrawerOpen(true)} />
            <Button label="Open Confirm Dialog" variant="danger" onPress={() => setConfirmOpen(true)} />
          </View>
        </Card>
      ) : null}

      {activeTab === 'feedback' ? (
        <View style={styles.stack}>
          <Card title="Toast Notifications" subtitle="Trigger cross-platform toast variants">
            <View style={styles.actionRow}>
              <Button
                label="Success Toast"
                size="sm"
                onPress={() =>
                  showToast({ title: 'Synced', description: 'Cache invalidated cleanly.', variant: 'success' })
                }
              />
              <Button
                label="Info Toast"
                size="sm"
                variant="secondary"
                onPress={() =>
                  showToast({ title: 'Background check', description: 'Neon pool healthy.', variant: 'info' })
                }
              />
              <Button
                label="Warning Toast"
                size="sm"
                variant="outline"
                onPress={() =>
                  showToast({ title: 'Rate limit near', description: 'Slow down requests.', variant: 'warning' })
                }
              />
              <Button
                label="Error Toast"
                size="sm"
                variant="danger"
                onPress={() =>
                  showToast({ title: 'Request failed', description: 'Simulated API error.', variant: 'error' })
                }
              />
            </View>
          </Card>

          <Card title="Loading, Empty & Error States">
            <View style={styles.stack}>
              <LoadingIndicator size="small" label="Loading remote resources..." />
              <EmptyState
                title="No pending items"
                description="Everything in your queue has been processed."
                actionLabel="Create item"
                onAction={() => setModalOpen(true)}
              />
              <ErrorState
                message="Example retryable error banner for transient network failures."
                onRetry={() =>
                  showToast({ title: 'Retrying request', variant: 'info' })
                }
              />
            </View>
          </Card>
        </View>
      ) : null}

      <Modal
        visible={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Universal Modal Dialog"
        description="Adapts cleanly between desktop viewports and Android screens."
        footer={
          <View style={styles.actionRow}>
            <Button label="Close" variant="outline" size="sm" onPress={() => setModalOpen(false)} />
            <Button
              label="Apply"
              size="sm"
              onPress={() => {
                setModalOpen(false);
                showToast({ title: 'Modal action applied', variant: 'success' });
              }}
            />
          </View>
        }
      >
        <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
          Press Escape on Web or the Hardware Back button on Android to dismiss this dialog cleanly.
        </Text>
      </Modal>

      <Drawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        side="right"
        title="Inspector Drawer"
      >
        <View style={styles.stack}>
          <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
            Right-aligned utility drawer for contextual filters, inspectors, or mobile navigation.
          </Text>
          <Button label="Done" onPress={() => setDrawerOpen(false)} />
        </View>
      </Drawer>

      <ConfirmDialog
        visible={confirmOpen}
        title="Confirm destructive action?"
        message="Confirm dialogs guard irreversible updates across both Web and Android."
        confirmLabel="Proceed"
        destructive
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          showToast({ title: 'Confirmed', variant: 'warning' });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 18,
  },
  stack: {
    gap: 14,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
});

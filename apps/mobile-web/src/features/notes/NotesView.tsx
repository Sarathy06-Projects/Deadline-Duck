import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NoteItem } from '@app/shared';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Input,
  LoadingIndicator,
  Modal,
  Tabs,
  Textarea,
} from '@/components/ui';
import {
  useConvertNoteToTaskMutation,
  useCreateNoteMutation,
  useDeleteNoteMutation,
  useNotesQuery,
  useUpdateNoteMutation,
} from '@/hooks/useProductivity';
import { useToast } from '@/hooks/useToast';
import { useTheme } from '@/theme/ThemeProvider';

const FOLDERS = ['All', 'Inbox', 'Work', 'Study', 'Ideas'] as const;

export function NotesView() {
  const theme = useTheme();
  const { showToast } = useToast();

  const [folder, setFolder] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [noteFolder, setNoteFolder] = useState('Inbox');
  const [deleteTarget, setDeleteTarget] = useState<NoteItem | null>(null);

  const notesQuery = useNotesQuery({
    folder,
    search: search.trim() || undefined,
  });
  const createNote = useCreateNoteMutation();
  const updateNote = useUpdateNoteMutation();
  const convertNote = useConvertNoteToTaskMutation();
  const deleteNote = useDeleteNoteMutation();

  const handleCreate = async () => {
    if (!title.trim()) return;
    await createNote.mutateAsync({
      title: title.trim(),
      content: content.trim(),
      folder: noteFolder.trim() || 'Inbox',
      tags: [],
      isPinned: false,
    });
    showToast({ title: 'Note saved', variant: 'success' });
    setTitle('');
    setContent('');
    setCreateOpen(false);
  };

  const handleConvert = async (note: NoteItem) => {
    try {
      await convertNote.mutateAsync(note.id);
      showToast({
        title: 'Converted to Task',
        description: `"${note.title}" is now pinned to My Day.`,
        variant: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Conversion failed',
        description: err instanceof Error ? err.message : 'Unable to convert note',
        variant: 'error',
      });
    }
  };

  return (
    <View style={styles.container}>
      <Tabs
        activeKey={folder}
        onChange={setFolder}
        items={FOLDERS.map((f) => ({ key: f, label: f }))}
      />

      <View style={styles.searchActionRow}>
        <View style={{ flex: 1 }}>
          <Input placeholder="Search notes..." value={search} onChangeText={setSearch} />
        </View>
        <Button
          label="New Note"
          size="sm"
          leftIcon={<Ionicons name="add" size={16} color={theme.colors.primaryForeground} />}
          onPress={() => setCreateOpen(true)}
        />
      </View>

      {notesQuery.isLoading ? (
        <LoadingIndicator label="Loading notes..." />
      ) : notesQuery.isError ? (
        <ErrorState message={notesQuery.error.message} onRetry={() => notesQuery.refetch()} />
      ) : !notesQuery.data || notesQuery.data.length === 0 ? (
        <EmptyState
          title="No notes yet"
          description="Jot down ideas, meeting notes, or study bullets and convert them to tasks in one tap."
          actionLabel="Create Note"
          onAction={() => setCreateOpen(true)}
        />
      ) : (
        <View style={styles.list}>
          {notesQuery.data.map((note) => (
            <Card key={note.id} padding="md">
              <View style={styles.noteHeader}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[theme.typography.h3, { color: theme.colors.text }]}>
                    {note.title}
                  </Text>
                  <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                    {note.folder}
                    {note.linkedTaskId ? ' • Linked to Task' : ''}
                  </Text>
                </View>

                <Pressable
                  onPress={() => {
                    void updateNote.mutateAsync({
                      id: note.id,
                      input: { isPinned: !note.isPinned },
                    });
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={note.isPinned ? `Unpin ${note.title}` : `Pin ${note.title}`}
                  style={styles.iconBtn}
                >
                  <Ionicons
                    name={note.isPinned ? 'bookmark' : 'bookmark-outline'}
                    size={18}
                    color={note.isPinned ? theme.colors.primary : theme.colors.textMuted}
                  />
                </Pressable>
              </View>

              {note.content ? (
                <Text
                  style={[
                    theme.typography.bodySmall,
                    styles.contentText,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  {note.content}
                </Text>
              ) : null}

              <View style={styles.actions}>
                {!note.linkedTaskId ? (
                  <Button
                    label="Move to Tasks"
                    variant="secondary"
                    size="sm"
                    loading={convertNote.isPending}
                    onPress={() => {
                      void handleConvert(note);
                    }}
                  />
                ) : <View />}
                <Pressable
                  onPress={() => setDeleteTarget(note)}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete ${note.title}`}
                  style={styles.iconBtn}
                >
                  <Ionicons name="trash-outline" size={18} color={theme.colors.textMuted} />
                </Pressable>
              </View>
            </Card>
          ))}
        </View>
      )}

      <Modal
        visible={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Note"
        footer={
          <View style={styles.modalFooter}>
            <Button label="Cancel" variant="outline" size="sm" onPress={() => setCreateOpen(false)} />
            <Button
              label="Save Note"
              size="sm"
              loading={createNote.isPending}
              disabled={!title.trim()}
              onPress={() => {
                void handleCreate();
              }}
            />
          </View>
        }
      >
        <View style={styles.modalStack}>
          <Input label="Title" placeholder="Note headline" value={title} onChangeText={setTitle} />
          <Input label="Folder" placeholder="Inbox, Work, Study..." value={noteFolder} onChangeText={setNoteFolder} />
          <Textarea
            label="Content"
            placeholder="Write freely..."
            value={content}
            onChangeText={setContent}
            minHeight={120}
          />
        </View>
      </Modal>

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="Delete note?"
        message={`Delete "${deleteTarget?.title ?? ''}"?`}
        confirmLabel="Delete"
        destructive
        loading={deleteNote.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteNote.mutateAsync(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
  },
  searchActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  list: {
    gap: 12,
  },
  noteHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  contentText: {
    marginTop: 8,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 12,
  },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalStack: {
    gap: 14,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
});

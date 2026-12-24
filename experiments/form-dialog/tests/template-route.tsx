import { useState } from 'react';
import { Button, Text, YStack } from 'tamagui';
import { Dialog, TextField } from 'ui-form-dialog-experiment';

export default function QualificationRoute() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('initial');
  const [saved, setSaved] = useState('initial');
  const [error, setError] = useState('');
  return <YStack padding={24} gap={12}>
    <Text>Template integration fixture</Text>
    <Text testID="saved-value">{saved}</Text>
    <Dialog open={open} onOpenChange={setOpen} trigger={<Button>Open editor</Button>} title="Edit fixture" description="Synthetic data only" actions={<Button onPress={() => {
      if (!draft.trim()) { setError('A value is required'); return; }
      setSaved(draft.trim()); setError(''); setOpen(false);
    }}>Save</Button>}>
      <TextField label="Fixture value" value={draft} onChange={setDraft} {...(error ? { error } : {})} />
    </Dialog>
  </YStack>;
}

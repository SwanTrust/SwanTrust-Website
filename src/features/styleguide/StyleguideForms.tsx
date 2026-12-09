import { useState } from 'react';
import {
  Container,
  Field,
  Heading,
  Section,
  Select,
  Switch,
  TextArea,
  TextInput,
} from '@/components/ui';
import styles from './StyleguidePage.module.css';

export function StyleguideForms() {
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [campStatus, setCampStatus] = useState('completed');
  const [showSection, setShowSection] = useState(true);
  const [sampleFlag, setSampleFlag] = useState(false);

  return (
    <Section id="sg-forms" surface="mist" rhythm="compact">
      <Container>
        <div className={styles.stackMd}>
          <Heading as="h2">Accessible Form Primitives</Heading>
          <div className={styles.gridTwo}>
            <div className={styles.card}>
              <Field
                label="WhatsApp Enquiry Number"
                hint="10-digit Indian mobile number without country code."
                required
              >
                <TextInput
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="8309841129"
                />
              </Field>

              <Field
                label="Error State Example"
                error="Please enter a valid 10-digit phone number."
                required
              >
                <TextInput defaultValue="1234" />
              </Field>

              <Field label="Disabled Input" hint="Read-only registration reference.">
                <TextInput value="123/2026" disabled />
              </Field>
            </div>

            <div className={styles.card}>
              <Field label="Camp Status">
                <Select
                  value={campStatus}
                  onChange={(event) => setCampStatus(event.target.value)}
                  options={[
                    { value: 'completed', label: 'Completed' },
                    { value: 'upcoming', label: 'Upcoming' },
                    { value: 'tba', label: 'To be announced' },
                  ]}
                />
              </Field>

              <Field label="Clinical Notes" hint="Displayed beneath the camp summary.">
                <TextArea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="General medicine, orthopaedic consultations, and free medicines."
                />
              </Field>

              <Field label="Visibility Controls" hint="Wired via FieldContext aria-describedby.">
                <div className={styles.stackSm}>
                  <Switch
                    checked={showSection}
                    onCheckedChange={setShowSection}
                    label="Show section on public site"
                  />
                  <Switch
                    checked={sampleFlag}
                    onCheckedChange={setSampleFlag}
                    label="Mark testimonial as sample"
                  />
                  <Switch
                    checked={false}
                    onCheckedChange={() => undefined}
                    disabled
                    label="Disabled switch"
                  />
                </div>
              </Field>
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}

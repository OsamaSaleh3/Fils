import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { startOfDay } from '@/domain/cycle';
import { dayLabel } from '@/domain/dates';
import {
  backupNow,
  chooseBackupFolder,
  eraseAllData,
  NotABackupError,
  restoreFromPickedFile,
} from '@/features/backup/backup';
import { ensureNotificationPermission } from '@/features/notifications/notifications';
import {
  disableSmsAutoRead,
  enableSmsAutoRead,
  importInbox,
  INBOX_DAYS,
  isSmsAutoReadOn,
  smsReadingAvailable,
} from '@/features/sms/autoImport';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Icon } from '@/ui/components/Icon';
import { Screen } from '@/ui/components/Screen';
import { Section } from '@/ui/components/Section';
import { ToggleRow } from '@/ui/components/ToggleRow';
import { useToday } from '@/ui/hooks/useToday';
import { colors, layout, radius, space } from '@/ui/theme';
import { toast } from '@/ui/toast';

import { setSetting, useSetting } from './settings';

function folderLabel(uri: string): string {
  const tail = decodeURIComponent(uri.split('/tree/')[1] ?? uri);
  return tail.replace(/^primary:/, '').replace(/^[^:]*:/, '') || tail;
}

export function SettingsScreen() {
  return (
    <Screen
      header={
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="رجوع"
            style={styles.back}
          >
            <Icon name="chevronBack" size={22} strokeWidth={2} />
          </Pressable>
          <AppText size={22} weight="600">
            الإعدادات
          </AppText>
        </View>
      }
    >
      <SmsSection />
      <BackupSection />
      <NotificationsSection />
      <EraseSection />
    </Screen>
  );
}

function SmsSection() {
  const stored = useSetting('smsAutoRead');
  const on = stored === '1' && isSmsAutoReadOn();
  const [busy, setBusy] = useState(false);

  const importRecent = async () => {
    setBusy(true);
    try {
      const n = await importInbox();
      toast(n ? `انضافت ${n} رسالة للمراجعة` : 'ما في رسائل بنك جديدة');
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (next: boolean) => {
    if (!next) {
      disableSmsAutoRead();
      return;
    }
    if (!(await enableSmsAutoRead())) {
      toast('لازم تسمح بقراءة الرسائل من إعدادات الجهاز');
      return;
    }
    await importRecent();
  };

  return (
    <Section title="رسائل البنك">
      <View style={styles.card}>
        {smsReadingAvailable ? (
          <ToggleRow
            title="اقرأ رسائل البنك تلقائيا"
            subtitle="أي رسالة بنك بتوصل بتنضاف للمراجعة لحالها، حتى لو التطبيق مسكّر"
            value={on}
            onChange={toggle}
          />
        ) : (
          <AppText size={13} color={colors.muted} style={styles.pad}>
            القراءة التلقائية بتشتغل بالنسخة المثبّتة من التطبيق فقط.
          </AppText>
        )}
      </View>
      {on ? (
        <Button
          label={busy ? 'عم نقرأ…' : `استيراد رسائل آخر ${INBOX_DAYS} يوم`}
          variant="soft"
          disabled={busy}
          onPress={importRecent}
        />
      ) : null}
    </Section>
  );
}

function BackupSection() {
  const today = useToday();
  const folder = useSetting('backupFolder');
  const lastAt = useSetting('lastBackupAt');
  const [busy, setBusy] = useState(false);

  const run = (label: string, work: () => void) => {
    setBusy(true);
    setTimeout(() => {
      try {
        work();
        toast(label);
      } catch (e) {
        console.error(e);
        toast('ما زبط النسخ، جرّب تختار المجلد من جديد');
      } finally {
        setBusy(false);
      }
    }, 50);
  };

  const restore = () =>
    Alert.alert(
      'استرجاع من نسخة؟',
      'كل البيانات الحالية بتنمسح وبتنحط مكانها بيانات النسخة. اختار ملف fils.db من مجلد النسخة.',
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'استرجاع',
          style: 'destructive',
          onPress: async () => {
            try {
              if (await restoreFromPickedFile()) toast('رجعت البيانات من النسخة');
            } catch (e) {
              console.error(e);
              toast(
                e instanceof NotABackupError ? 'هاد الملف مش نسخة من Fils' : 'ما زبط الاسترجاع',
              );
            }
          },
        },
      ],
    );

  return (
    <Section title="النسخ الاحتياطي">
      <View style={[styles.card, styles.pad, styles.gap]}>
        <AppText size={13} color={colors.muted}>
          لما يخلص كل شهر (ينزل الراتب) بتنحفظ نسخة كاملة: ملف قاعدة البيانات للاسترجاع، وملفات CSV
          بتنفتح على Excel.
        </AppText>
        <AppText size={14}>
          {'المجلد: '}
          <AppText size={14} weight="600">
            {folder ? folderLabel(folder) : 'ما اخترت مجلد لسا'}
          </AppText>
        </AppText>
        <AppText size={13} color={colors.muted}>
          {lastAt
            ? `آخر نسخة: ${dayLabel(startOfDay(Number(lastAt)), today)}`
            : 'لسا ما انعملت نسخة'}
        </AppText>
      </View>
      <Button
        label={folder ? 'غيّر المجلد' : 'اختار مجلد النسخ'}
        variant={folder ? 'soft' : 'primary'}
        onPress={async () => {
          if (await chooseBackupFolder()) toast('انحفظ المجلد');
        }}
      />
      {folder ? (
        <Button
          label={busy ? 'عم ننسخ…' : 'انسخ هلق'}
          variant="dark"
          disabled={busy}
          onPress={() => run('انحفظت النسخة', () => backupNow())}
        />
      ) : null}
      <Button label="استرجاع من نسخة" variant="danger" onPress={restore} />
    </Section>
  );
}

function NotificationsSection() {
  const recurringOn = useSetting('notifyRecurring') !== '0';
  const budgetOn = useSetting('notifyBudget') !== '0';

  const toggle = (key: 'notifyRecurring' | 'notifyBudget') => async (next: boolean) => {
    if (next && !(await ensureNotificationPermission())) {
      toast('لازم تسمح بالإشعارات من إعدادات الجهاز');
      return;
    }
    setSetting(key, next ? '1' : '0');
  };

  return (
    <Section title="التنبيهات">
      <View style={styles.card}>
        <ToggleRow
          title="ذكّرني بالالتزامات"
          subtitle="الساعة 9 الصبح بيوم الاستحقاق"
          value={recurringOn}
          onChange={toggle('notifyRecurring')}
        />
        <ToggleRow
          title="تنبيه الميزانية"
          subtitle="لما فئة توصل نسبة التنبيه أو تتجاوز حدها"
          value={budgetOn}
          onChange={toggle('notifyBudget')}
          divider
        />
      </View>
    </Section>
  );
}

function EraseSection() {
  const erase = () =>
    Alert.alert(
      'مسح كل البيانات؟',
      'كل المصاريف والدخل والرسائل والالتزامات والأهداف والفئات اللي ضفتها بتنمسح، وما بترجع إلا من نسخة احتياطية.',
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'امسح كل شي',
          style: 'destructive',
          onPress: () => {
            try {
              eraseAllData();
              toast('انمسحت البيانات، بلّش من جديد');
              router.navigate('/');
            } catch (e) {
              console.error(e);
              toast('ما زبط المسح');
            }
          },
        },
      ],
    );

  return (
    <Section title="البيانات">
      <AppText size={13} color={colors.muted}>
        إذا بدك تبلّش من الصفر. اعمل نسخة احتياطية قبل إذا ممكن تحتاج البيانات.
      </AppText>
      <Button label="مسح كل البيانات" variant="danger" onPress={erase} />
    </Section>
  );
}

const styles = StyleSheet.create({
  header: { height: layout.headerHeight, flexDirection: 'row', alignItems: 'center' },
  back: {
    width: layout.minTouch,
    height: layout.minTouch,
    marginStart: -12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: { backgroundColor: colors.surface, borderRadius: radius.xl, paddingHorizontal: space.lg },
  pad: { paddingVertical: space.lg },
  gap: { gap: space.sm },
});

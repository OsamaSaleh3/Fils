import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Category } from '@/db/schema';
import { isProtectedCategory, PICKABLE_ICONS, type IconName } from '@/domain/categories';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Icon } from '@/ui/components/Icon';
import { SheetHeader } from '@/ui/components/SheetHeader';
import { TextField } from '@/ui/components/TextField';
import { colors, space } from '@/ui/theme';
import { toast } from '@/ui/toast';

import { addCategory, deleteCategory, updateCategory } from './repository';
import { categoryIcon, useCategories } from './useCategories';

export function CategorySheet({ id }: { id?: string }) {
  const { all, byId } = useCategories();
  if (id === undefined) return <CategoryForm all={all} />;
  const category = byId.get(id);
  return category && !category.system ? <CategoryForm all={all} category={category} /> : null;
}

function CategoryForm({ all, category }: { all: Category[]; category?: Category }) {
  const insets = useSafeAreaInsets();
  const [label, setLabel] = useState(category?.label ?? '');
  const [icon, setIcon] = useState<IconName>(category ? categoryIcon(category) : 'more');
  const clean = label.trim();
  const taken = all.some((c) => c.id !== category?.id && c.label === clean);
  const ok = !!clean && !taken;

  const save = () => {
    if (!ok) return;
    try {
      if (category) {
        updateCategory(category.id, { label: clean, icon });
        toast('انحفظت الفئة');
      } else {
        addCategory({ label: clean, icon });
        toast(`انضافت فئة ${clean}`);
      }
      router.back();
    } catch (e) {
      console.error(e);
      toast('ما انحفظت الفئة');
    }
  };

  const remove = () => {
    if (!category) return;
    Alert.alert(`حذف ${category.label}؟`, 'المصاريف والالتزامات اللي فيها بتنتقل لـ"أخرى".', [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'حذف',
        style: 'destructive',
        onPress: () => {
          deleteCategory(category.id);
          toast('انحذفت الفئة');
          router.back();
        },
      },
    ]);
  };

  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + space.xl }]}>
      <SheetHeader title={category ? 'تعديل الفئة' : 'فئة جديدة'} />
      <TextField
        label="الاسم"
        value={label}
        onChangeText={setLabel}
        placeholder="قهوة، بنزين، هدايا…"
      />
      {taken ? (
        <AppText size={12} color={colors.danger}>
          في فئة بنفس الاسم
        </AppText>
      ) : null}
      <View style={styles.block}>
        <AppText size={13} color={colors.muted}>
          الأيقونة
        </AppText>
        <View style={styles.icons}>
          {PICKABLE_ICONS.map((name) => {
            const on = name === icon;
            return (
              <Pressable
                key={name}
                onPress={() => setIcon(name)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                style={[styles.icon, { backgroundColor: on ? colors.ink : colors.chip }]}
              >
                <Icon name={name} size={20} color={on ? colors.surface : colors.ink} />
              </Pressable>
            );
          })}
        </View>
      </View>
      <Button label={category ? 'حفظ' : 'إضافة الفئة'} onPress={save} disabled={!ok} />
      {category && !isProtectedCategory(category) ? (
        <Button label="حذف الفئة" variant="danger" onPress={remove} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingHorizontal: space.xl, paddingTop: space.xl, gap: space.lg },
  block: { gap: space.sm },
  icons: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});

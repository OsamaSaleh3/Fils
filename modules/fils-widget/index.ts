import { requireOptionalNativeModule } from 'expo';

declare class FilsWidgetModule {
  update(spent: number, budget: number, cycleEnd: number): void;
}

const native = requireOptionalNativeModule<FilsWidgetModule>('FilsWidget');

export function updateWidget(spent: number, budget: number, cycleEnd: number): void {
  native?.update(spent, budget, cycleEnd);
}

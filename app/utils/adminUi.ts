// Общие свойства кнопок админки. Выбранный вариант (пресет, фильтр) не красится в акцент: акцентом залита
// только главная кнопка карточки, иначе «выбрано» и «нажми» выглядят одинаково. Выбранный вариант получает
// светлее фон и линию акцента снизу.
const CHOICE_SELECTED = 'bg-accented text-highlighted shadow-[inset_0_-2px_0_var(--ui-primary)]';

export const choiceProps = (selected: boolean) =>
  ({
    color: 'neutral',
    variant: 'subtle',
    'aria-pressed': selected,
    class: selected ? CHOICE_SELECTED : undefined,
  }) as const;

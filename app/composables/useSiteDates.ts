import { affiliateYears } from '#shared/channelDates';

// Плашки праздников и личных дат для главной: что сейчас включено в «Событиях» (Валентин, годовщина партнёрки, день рождения).
export const useSiteDates = () => {
  const { active } = useSeasons();
  const { t, fill, plural, num } = useSiteI18n();

  return computed(() => {
    const list: { id: string; icon: string; title: string; text: string }[] = [];
    const years = affiliateYears(new Date());
    if (active('valentine')) {
      list.push({ id: 'valentine', icon: 'i-lucide-heart', title: t.value.dates.valentine.title, text: t.value.dates.valentine.text });
    }
    if (active('affiliate') && years >= 1) {
      list.push({
        id: 'affiliate',
        icon: 'i-lucide-party-popper',
        title: fill(t.value.dates.affiliate.title, { n: num(years), years: plural(years, t.value.dates.affiliate.years) }),
        text: t.value.dates.affiliate.text,
      });
    }
    if (active('birthday')) {
      list.push({ id: 'birthday', icon: 'i-lucide-cake', title: t.value.dates.birthday.title, text: t.value.dates.birthday.text });
    }
    return list;
  });
};

// Перенесено из старого fox-sphere (apps/overlay/src/constants/ranks.ts) без изменений в логике.
// Здесь только иконки рангов; звания, цвета и getRankConfigByLevel лежат в rankTitles.ts.
import type { Component } from 'vue';
import IconRank01 from '~/components/icons/ranks/IconRank01.vue';
import IconRank02 from '~/components/icons/ranks/IconRank02.vue';
import IconRank03 from '~/components/icons/ranks/IconRank03.vue';
import IconRank04 from '~/components/icons/ranks/IconRank04.vue';
import IconRank05 from '~/components/icons/ranks/IconRank05.vue';
import IconRank06 from '~/components/icons/ranks/IconRank06.vue';
import IconRank07 from '~/components/icons/ranks/IconRank07.vue';
import IconRank08 from '~/components/icons/ranks/IconRank08.vue';
import IconRank09 from '~/components/icons/ranks/IconRank09.vue';
import IconRing01 from '~/components/icons/ranks/IconRing01.vue';
import IconRing02 from '~/components/icons/ranks/IconRing02.vue';
import IconRing03 from '~/components/icons/ranks/IconRing03.vue';
import IconRing04 from '~/components/icons/ranks/IconRing04.vue';
import IconRing05 from '~/components/icons/ranks/IconRing05.vue';
import IconRing06 from '~/components/icons/ranks/IconRing06.vue';
import IconRing07 from '~/components/icons/ranks/IconRing07.vue';
import IconRing08 from '~/components/icons/ranks/IconRing08.vue';
import IconRing09 from '~/components/icons/ranks/IconRing09.vue';

export * from './rankTitles';

export const RANK_BADGES: Record<number, Component> = {
  1: IconRank01,
  2: IconRank02,
  3: IconRank03,
  4: IconRank04,
  5: IconRank05,
  6: IconRank06,
  7: IconRank07,
  8: IconRank08,
  9: IconRank09,
};

// Кольца вокруг цифры уровня в шапке стрима
export const RANK_RINGS: Record<number, Component> = {
  1: IconRing01,
  2: IconRing02,
  3: IconRing03,
  4: IconRing04,
  5: IconRing05,
  6: IconRing06,
  7: IconRing07,
  8: IconRing08,
  9: IconRing09,
};


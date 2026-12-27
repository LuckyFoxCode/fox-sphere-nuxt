<script setup lang="ts">
import { ref, watch } from 'vue';
import AchievementsTab from './components/AchievementsTab.vue';
import ExtHeader from './components/ExtHeader.vue';
import ExtIcon from './components/ExtIcon.vue';
import HeroesTab from './components/HeroesTab.vue';
import ProfileTab from './components/ProfileTab.vue';
import ShopTab from './components/ShopTab.vue';
import { useExtension } from './composables/useExtension';

const {
  isDev,
  open,
  activeTab,
  locale,
  t,
  auth,
  useMock,
  mockMode,
  devViewport,
  devToolbarComp,
  catalog,
  me,
  loadingCatalog,
  loadingMe,
  catalogError,
  busyKey,
  toast,
  isLinked,
  viewer,
  heroCount,
  achievementEarned,
  achievementTotal,
  viewportClass,
  setLocale,
  loadCatalog,
  loadMe,
  refreshAll,
  onShareId,
  onBuyHero,
  onBuyFruit,
  onEquipHero,
  onUseSkin,
  onAscendHero,
  toggleOpen,
  closePanel,
  setDevMockMode,
} = useExtension();

const bodyRef = ref<HTMLElement | null>(null);
watch(activeTab, () => {
  if (bodyRef.value) bodyRef.value.scrollTop = 0;
});
</script>

<template>
  <div class="ext-root" :class="viewportClass">
    <!-- Превью-фон только в dev-режиме с имитацией плеера -->
    <div v-if="isDev && devViewport !== 'auto'" class="dev-stage-hint" aria-hidden="true">
      <span>{{ devViewport === 'normal' ? '900 × 506' : '1280 × 720' }}</span>
    </div>

    <!-- Клик мимо закрывает окно -->
    <div v-if="open" class="ext-backdrop" @click="closePanel" />

    <!-- Свёрнутая кнопка-пилюля у правого края плеера -->
    <button
      type="button"
      class="ext-fab fox-glass-pill"
      :class="{ 'is-open': open }"
      :aria-expanded="open"
      :aria-label="open ? t.closeOverlay : t.openOverlay"
      @click="toggleOpen"
    >
      <ExtIcon :name="open ? 'close' : 'fox'" class="fab-icon" />
      <span class="fab-label">{{ t.brand }}</span>
    </button>

    <!-- Главное стеклянное окно Fox Glass -->
    <Transition name="fox-panel">
      <section
        v-if="open"
        class="ext-panel fox-glass-strong"
        role="dialog"
        aria-modal="false"
        :aria-label="t.brand"
      >
        <div class="fox-corners" aria-hidden="true" />

        <ExtHeader
          v-model:active-tab="activeTab"
          :coins="viewer ? viewer.coins : null"
          :hero-count="heroCount"
          :achievement-earned="achievementEarned"
          :achievement-total="achievementTotal"
          :loading="loadingCatalog || loadingMe"
          :locale="locale"
          :t="t"
          @set-locale="setLocale"
          @refresh="refreshAll"
          @close="closePanel"
        />

        <!-- Плашка гостя (пока не поделён Twitch ID) -->
        <div v-if="!isLinked && activeTab !== 'profile' && activeTab !== 'achievements'" class="share-banner">
          <div class="share-copy">
            <strong>{{ auth.source === 'waiting' && !useMock ? t.shareBanner.waiting : t.shareBanner.title }}</strong>
            <span>{{ t.shareBanner.body }}</span>
          </div>
          <button type="button" class="fox-btn fox-btn--brass fox-btn--sm" @click="onShareId">
            {{ t.shareBanner.cta }}
          </button>
        </div>

        <!-- Тело с внутренней прокруткой -->
        <main ref="bodyRef" class="ext-body fox-scroll" :class="{ 'is-fit-view': activeTab === 'achievements' && Boolean(viewer) }">
          <!-- Ошибка загрузки каталога -->
          <div v-if="catalogError && !catalog" class="error-state fox-glass-row">
            <p>{{ catalogError }}</p>
            <button type="button" class="fox-btn fox-btn--brass fox-btn--sm" @click="loadCatalog">
              {{ t.errorBox.retry }}
            </button>
          </div>

          <!-- Первая загрузка (скелетоны) -->
          <div v-else-if="loadingCatalog && !catalog" class="skeleton-grid" aria-busy="true">
            <div v-for="n in 6" :key="n" class="fox-skeleton skeleton-card" />
          </div>

          <Transition v-else-if="catalog" name="fox-tab" mode="out-in">
            <ShopTab
              v-if="activeTab === 'shop'"
              key="shop"
              :catalog="catalog"
              :viewer="viewer"
              :is-linked="isLinked"
              :busy-key="busyKey"
              :locale="locale"
              :t="t"
              @buy-hero="onBuyHero"
              @buy-fruit="onBuyFruit"
              @share-id="onShareId"
            />
            <HeroesTab
              v-else-if="activeTab === 'heroes'"
              key="heroes"
              :catalog="catalog"
              :viewer="viewer"
              :busy-key="busyKey"
              :locale="locale"
              :t="t"
              @equip-hero="onEquipHero"
              @buy-fruit="onBuyFruit"
              @use-skin="onUseSkin"
              @ascend-hero="onAscendHero"
            />
            <ProfileTab
              v-else-if="activeTab === 'profile'"
              key="profile"
              :viewer="viewer"
              :registered="Boolean(me?.registered)"
              :is-linked="isLinked"
              :site-url="catalog.siteUrl"
              :loading="loadingMe"
              :locale="locale"
              :t="t"
              @refresh="loadMe"
              @share-id="onShareId"
              @set-locale="setLocale"
            />
            <AchievementsTab
              v-else
              key="achievements"
              :viewer="viewer"
              :registered="Boolean(me?.registered)"
              :is-linked="isLinked"
              :loading="loadingMe"
              :locale="locale"
              :t="t"
              @refresh="loadMe"
              @share-id="onShareId"
            />
          </Transition>
        </main>

        <!-- Уведомление об успехе / ошибке -->
        <Transition name="fox-toast">
          <div
            v-if="toast"
            class="ext-toast"
            :class="toast.kind === 'ok' ? 'is-ok' : 'is-err'"
            role="status"
          >
            {{ toast.text }}
          </div>
        </Transition>
      </section>
    </Transition>

    <!-- Dev-панель (полностью вырезается из прод-сборки `.zip`) -->
    <component
      :is="devToolbarComp"
      v-if="devToolbarComp && useMock"
      :mock-mode="mockMode"
      :dev-viewport="devViewport"
      @set-mode="setDevMockMode"
      @set-viewport="devViewport = $event"
    />
  </div>
</template>

<style scoped>
.ext-root {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 1;
}

.ext-root.is-dev-normal {
  width: 900px;
  height: 506px;
  inset: 0 auto auto 0;
  border: 1px dashed rgba(235, 204, 148, 0.5);
}

.ext-root.is-dev-theatre {
  width: 1280px;
  height: 720px;
  inset: 0 auto auto 0;
  border: 1px dashed rgba(235, 204, 148, 0.5);
}

.dev-stage-hint {
  position: absolute;
  top: 8px;
  left: 8px;
  font-size: 10px;
  color: rgba(240, 203, 136, 0.85);
  background: rgba(12, 14, 21, 0.8);
  padding: 2px 6px;
  border-radius: 6px;
}

.ext-backdrop {
  position: absolute;
  inset: 0;
  pointer-events: auto;
  background: rgba(5, 7, 12, 0.24);
}

.ext-fab {
  position: absolute;
  right: 14px;
  top: 50%;
  transform: translateY(-50%);
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 15px;
  border-radius: 999px;
  color: var(--glass-brass-text);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.05em;
  cursor: pointer;
  z-index: 5;
  transition:
    border-color 160ms var(--glass-ease-out),
    transform 160ms var(--glass-ease-out),
    opacity 160ms var(--glass-ease-out);
}

.ext-fab:hover {
  border-color: rgba(240, 203, 136, 0.68);
  transform: translateY(-50%) translateX(-2px);
}

.ext-fab.is-open {
  opacity: 0;
  pointer-events: none;
}

.fab-icon {
  width: 17px;
  height: 17px;
  color: var(--glass-brass-soft);
}

.fab-label {
  text-transform: uppercase;
  font-size: 12px;
  letter-spacing: 0.08em;
}

/* Главное окно: шире и воздушнее для комфортного чтения на 1080p/2K, не перекрывает контролы Twitch */
.ext-panel {
  container-name: ext-panel;
  container-type: inline-size;
  position: absolute;
  right: clamp(10px, 1.8%, 26px);
  top: clamp(10px, 2.8%, 28px);
  bottom: clamp(56px, 9.5%, 86px);
  width: min(880px, 68%, calc(100% - 20px));
  pointer-events: auto;
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  z-index: 6;
}

.ext-root.is-theatre .ext-panel,
.ext-root.is-dev-theatre .ext-panel {
  width: min(980px, 68%, calc(100% - 24px));
}

.ext-root.is-fullscreen .ext-panel {
  width: min(1080px, 58%, calc(100% - 32px));
}

.share-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 18px;
  border-bottom: 1px solid rgba(235, 204, 148, 0.22);
  background: linear-gradient(90deg, rgba(230, 181, 102, 0.14), rgba(230, 181, 102, 0.04));
  flex-shrink: 0;
  position: relative;
  z-index: 4;
}

.share-copy {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 3px 10px;
  font-size: var(--fs-sm);
  line-height: 1.4;
  min-width: 0;
}

.share-copy strong {
  color: var(--glass-brass-text);
  font-size: var(--fs-sm);
}

.share-copy span {
  color: var(--glass-muted);
}

.ext-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 16px 18px 20px;
  position: relative;
  z-index: 4;
}

.ext-body.is-fit-view {
  padding: 12px 18px 14px;
}

.error-state {
  padding: 22px;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  text-align: center;
  font-size: var(--fs-base);
  color: var(--glass-danger);
}

.error-state p {
  margin: 0;
}

.skeleton-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 12px;
}

.skeleton-card {
  height: 232px;
}

.ext-toast {
  position: absolute;
  left: 50%;
  bottom: 14px;
  transform: translateX(-50%);
  z-index: 10;
  padding: 8px 16px;
  border-radius: 999px;
  font-size: var(--fs-base);
  font-weight: 600;
  max-width: calc(100% - 28px);
  text-align: center;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
}

.ext-toast.is-ok {
  border: 1px solid var(--glass-ok-border);
  background: rgba(15, 36, 24, 0.96);
  color: var(--glass-ok);
}

.ext-toast.is-err {
  border: 1px solid var(--glass-danger-border);
  background: rgba(42, 16, 20, 0.96);
  color: var(--glass-danger);
}

@media (max-width: 560px) {
  .share-banner {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>

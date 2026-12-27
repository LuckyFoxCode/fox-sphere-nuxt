<script setup lang="ts">
export type IconName =
  | 'fox'
  | 'coin'
  | 'hp'
  | 'atk'
  | 'def'
  | 'spd'
  | 'star'
  | 'close'
  | 'refresh'
  | 'search'
  | 'lock'
  | 'check'
  | 'external'
  | 'trophy'
  | 'flame'
  | 'swords'
  | 'crown'
  | 'shop'
  | 'heroes'
  | 'profile'
  | 'award'
  | 'fruit'
  | 'shield-user'
  | 'boss'
  | 'spin';

defineProps<{ name: IconName }>();
</script>

<template>
  <!-- Лисичка из app/components/icons/IconFoxMark.vue -->
  <svg
    v-if="name === 'fox'"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.65"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M5 4l3.5 5.2L12 8.2l3.5 1L19 4l1 8.5L12 20 4 12.5 5 4z" />
    <path d="M8.5 13l1.3.7M15.5 13l-1.3.7" />
    <path d="M11 16.5h2l-1 1.1-1-1.1z" fill="currentColor" stroke="none" />
  </svg>

  <!-- Монета из app/components/icons/IconCoin.vue -->
  <svg v-else-if="name === 'coin'" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="10.5" fill="currentColor" />
    <circle cx="12" cy="12" r="7.4" fill="none" stroke="#1c1917" stroke-opacity="0.55" stroke-width="1.6" />
    <path
      d="M12 7.4v9.2M9.4 10.4h4.1a1.5 1.5 0 0 1 0 3H10.5a1.5 1.5 0 0 0 0 3h4.1"
      fill="none"
      stroke="#1c1917"
      stroke-opacity="0.78"
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-width="1.6"
    />
  </svg>

  <!-- Статы из app/components/icons/Icon{HeartPlus,Sword,Shield,Boot}.vue -->
  <svg v-else-if="name === 'hp'" viewBox="0 0 512 512" aria-hidden="true">
    <path
      fill="currentColor"
      d="M372.48 31.215c-77.65 0-116.48 65.73-116.48 65.73s-38.83-65.72-116.48-65.72c-37.14 0-107.77 33.72-107.77 125.13c0 161.24 224.25 324.43 224.25 324.43s224.25-163.19 224.25-324.43c0-91.42-70.63-125.13-107.77-125.14m-145.492 115.02h60.698v79.415h79.238v60.7h-79.238v79.884h-60.698V286.35h-80.064v-60.7h80.064z"
    />
  </svg>

  <svg v-else-if="name === 'atk'" viewBox="0 0 512 512" aria-hidden="true">
    <path
      fill="currentColor"
      fill-rule="evenodd"
      d="M255.999 42.667c37.609 0 72.944 9.731 103.626 26.814l-56.664 15.454l-73.449 88.139q-1.014-1.062-2.058-2.106c-43.584-43.585-111.239-48.43-160.176-14.536C103.05 88.772 174.14 42.667 256 42.667m150.298 152.329l34.217-125.463l-125.462 34.217l-147.049 176.459l-21.878-21.879l-30.17 30.17l37.711 37.711l-49.292 49.292c-14.234-3.801-30.05-.118-41.218 11.049c-16.662 16.662-16.662 43.677 0 60.34c16.663 16.662 43.678 16.662 60.34 0c11.168-11.167 14.85-26.985 11.049-41.22l49.291-49.291l37.713 37.714l30.17-30.17l-21.88-21.881zm-37.63-24.181L207.772 304.894l-2.618-2.619L339.233 141.38l40.472-11.037z"
      clip-rule="evenodd"
    />
  </svg>

  <svg v-else-if="name === 'def'" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="currentColor"
      d="M8.75 11.17q0 1.13 1.125 2.165q1.125 1.034 1.858 1.73q.13.106.27.106t.265-.102q.751-.675 1.866-1.728t1.116-2.172q0-.727-.53-1.252q-.531-.525-1.266-.525q-.448 0-.833.172t-.621.474q-.242-.303-.626-.474q-.383-.172-.828-.172q-.727 0-1.261.525q-.535.525-.535 1.252m2.964 9.648q-.15-.025-.282-.075q-2.951-1.125-4.691-3.816Q5 14.235 5 11.1V6.817q0-.514.293-.926q.292-.412.757-.597l5.385-2q.292-.106.565-.106t.566.106l5.384 2q.464.186.757.597q.293.412.293.926V11.1q0 3.135-1.74 5.826t-4.692 3.816q-.131.05-.281.075t-.287.025t-.287-.025"
    />
  </svg>

  <svg v-else-if="name === 'spd'" viewBox="0 0 512 512" aria-hidden="true">
    <path
      fill="currentColor"
      d="M230.313 18.22c-38.374 0-65.98 2.768-85.032 8.5c-19.05 5.73-29.247 13.7-35.874 25.468c-12.14 21.562-10.572 61.474-8.375 120.593c19.884-8.89 47.444-11.333 78.19-10.905c35.384.493 74.694 5.72 109.31 14.375c18.682-46.793 28.3-91.058 38-135.344c.553 43.798.98 87.61-9.655 131.406c26.36 9.144 45.587 23.717 56.53 39.438c11.877-31.154 20.094-58.353 23.626-81.094c4.292-27.623 1.972-48.605-6.874-64.406c-8.846-15.8-24.57-27.567-50.656-35.75c-26.087-8.183-62.19-12.28-109.188-12.28zM171.97 180.53c-9.123.087-17.842.61-25.94 1.47c-9.856 77.77-11.774 156.56-4.468 254.563c26.544 23.08 66.735 31.19 105.47 40.906c-32.55 1.308-65.25.195-98.5-9.595c8.33 17.868 23.528 25.03 44 25.03H450.5c37.102 0 22.515-40.208 3.094-66.936c-22.223-30.585-65.654-34.498-101.22-58.533l.126.22c-38.968-15.458-77.94.41-116.906 31.562c20.12-29.928 48.293-56.017 80.187-56.47c3.742-.053 7.544.276 11.376.97a242 242 0 0 1-7.656-24.376c-33.092-22.49-73.682-16.99-118 2.5c22.384-19.514 49.346-35.1 75.438-35.625c13.233-.267 26.238 3.352 38.312 12.28c-5.426-35.452-1.14-68.74 9.438-102.47a118 118 0 0 0-14.782-6.31l-12.375-2.126l-2.717 9.656c-35.354-9.928-78.42-16.166-115.875-16.688a301 301 0 0 0-6.97-.03z"
    />
  </svg>

  <svg v-else-if="name === 'star'" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="currentColor"
      d="M12 2.5l2.9 5.88 6.5.94-4.7 4.58 1.11 6.47L12 17.3l-5.81 3.07 1.11-6.47-4.7-4.58 6.5-.94L12 2.5z"
    />
  </svg>

  <svg
    v-else-if="name === 'close'"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    aria-hidden="true"
  >
    <path d="M18 6L6 18M6 6l12 12" />
  </svg>

  <svg
    v-else-if="name === 'refresh'"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M21 12a9 9 0 1 1-2.64-6.36" />
    <path d="M21 3v6h-6" />
  </svg>

  <svg
    v-else-if="name === 'search'"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    aria-hidden="true"
  >
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </svg>

  <svg
    v-else-if="name === 'lock'"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <rect x="4" y="11" width="16" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 1 1 8 0v4" />
  </svg>

  <svg
    v-else-if="name === 'check'"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2.4"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>

  <svg
    v-else-if="name === 'external'"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M14 4h6v6M20 4l-9 9" />
    <path d="M10 6H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" />
  </svg>

  <svg
    v-else-if="name === 'trophy'"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.9"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
    <path d="M6 4h12v5a6 6 0 0 1-12 0V4z" />
    <path d="M12 15v4M8 20h8" />
  </svg>

  <svg
    v-else-if="name === 'flame'"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.9"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M12 3c1.5 3 4.5 4.7 4.5 9a4.5 4.5 0 1 1-9 0c0-1.9.9-3.6 2-5-.1 1.6.9 2.4 1.6 2.4 0-2.5 1-4.8.9-6.4z" />
  </svg>

  <svg
    v-else-if="name === 'swords'"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.9"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2" />
    <path d="M14.5 6.5L18 3h3v3l-3.5 3.5M5 14l4 4M7 17l-3 3M3 19l2 2" />
  </svg>

  <svg
    v-else-if="name === 'crown'"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.9"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M3 18l1.5-10 5 4L12 5l2.5 7 5-4L21 18H3z" />
  </svg>

  <svg
    v-else-if="name === 'shop'"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.9"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M4 9l1.5-5h13L20 9" />
    <path d="M4 9a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 6 0 2.5 2.5 0 0 0 5 0" />
    <path d="M5 11.5V20h14v-8.5" />
    <path d="M9.5 20v-5h5v5" />
  </svg>

  <svg
    v-else-if="name === 'heroes'"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.9"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M12 3l7 3v5c0 4.5-3 8.1-7 10-4-1.9-7-5.5-7-10V6l7-3z" />
    <path d="M9.5 11.5l1.8 1.8 3.2-3.6" />
  </svg>

  <svg
    v-else-if="name === 'profile'"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.9"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="8" r="4" />
    <path d="M4.5 20c0-3.8 3.4-6.5 7.5-6.5s7.5 2.7 7.5 6.5" />
  </svg>

  <svg
    v-else-if="name === 'fruit'"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.9"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M12 6c0-2 1.2-3 3-3" />
    <path d="M12 6c-1.8 0-3-1-3-2.5 1.8 0 3 1 3 2.5z" />
    <path d="M16.5 8.5c2.2 1.2 3 4.2 2 7.5-1 3.3-3.2 5-5 5-1 0-1.2-.5-1.5-.5s-.5.5-1.5.5c-1.8 0-4-1.7-5-5-1-3.3-.2-6.3 2-7.5 1.6-.9 3.2-.5 4.5.3 1.3-.8 2.9-1.2 4.5-.3z" />
  </svg>

  <svg
    v-else-if="name === 'shield-user'"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.9"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M12 3l7 3v5c0 4.5-3 8.1-7 10-4-1.9-7-5.5-7-10V6l7-3z" />
    <circle cx="12" cy="10" r="2.2" />
    <path d="M8.5 15.5c.8-1.5 2-2.2 3.5-2.2s2.7.7 3.5 2.2" />
  </svg>

  <svg
    v-else-if="name === 'boss'"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.9"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="7" />
    <circle cx="9.5" cy="11" r="1" fill="currentColor" stroke="none" />
    <circle cx="14.5" cy="11" r="1" fill="currentColor" stroke="none" />
    <path d="M9.5 15.5h5M8 6.5L5.5 4M16 6.5L18.5 4" />
  </svg>

  <svg
    v-else-if="name === 'award'"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.9"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="8.5" r="5.5" />
    <path d="M8.6 13.1L7.5 21l4.5-2.5L16.5 21l-1.1-7.9" />
  </svg>

  <svg
    v-else-if="name === 'spin'"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.9"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9" />
    <path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4" opacity="0.55" />
    <circle cx="12" cy="12" r="2.2" fill="currentColor" />
  </svg>
</template>

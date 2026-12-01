<script setup lang="ts">
// Какие данные зрителей хранит сайт. Короткая и честная: правьте текст вместе с кодом.
definePageMeta({ layout: 'site' });
useHead({ title: 'Privacy' });
</script>

<template>
  <article class="mx-auto flex max-w-2xl flex-col gap-4 text-sm text-default">
    <h1 class="text-xl font-semibold text-highlighted">Privacy</h1>
    <p class="text-muted">Коротко о том, что сайт знает о вас и зачем.</p>

    <h2 class="mt-2 text-lg font-semibold text-highlighted">Что хранится</h2>
    <ul class="list-disc space-y-1 ps-5">
      <li>Ник и Twitch ID: их бот получает из чата, когда вы пишете на канале.</li>
      <li>Игровые данные: монеты, уровень, XP, герои, ачивки, стрики просмотров, результаты игр.</li>
      <li>История операций с монетами (её видите только вы и стример).</li>
    </ul>

    <h2 class="mt-2 text-lg font-semibold text-highlighted">Вход через Twitch</h2>
    <p>
      Сайт просит у Twitch только узнать, кто вы: ник, имя и аватарку. Никаких прав на ваш аккаунт он не получает, а
      токен Twitch не сохраняется нигде. В вашем браузере остаётся зашифрованная cookie входа, она нужна только сайту.
    </p>

    <h2 class="mt-2 text-lg font-semibold text-highlighted">Кто что видит</h2>
    <p>
      Список зрителей, уровни и героев видят все посетители. Скрыть свой профиль из списков можно будет на странице
      «Мой профиль». Twitch ID и токены никому не показываются.
    </p>

    <h2 class="mt-2 text-lg font-semibold text-highlighted">Удаление данных</h2>
    <p>Чтобы удалить свои данные с сайта и из бота, напишите стримеру в чате или в Twitch. Выйти можно в любой момент в меню профиля.</p>

    <p class="text-xs text-muted">Сайт неофициальный и никак не связан с Twitch.</p>
  </article>
</template>

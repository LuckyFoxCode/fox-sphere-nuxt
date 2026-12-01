// Сохранить ссылки подвала сайта целиком. Каждая проверяется: сеть из списка, только https, подпись до 40 знаков.
import { checkSocials } from '../../../../shared/socials';

export default defineAdminHandler(async (event) => {
  const result = checkSocials((await readBody<{ links?: unknown } | null>(event))?.links);
  if (!result.ok) {
    throw createError({ statusCode: 400, statusMessage: 'Bad socials', data: { error: result.error } });
  }
  await setSocials(result.links);
  // Подвал читает кэш: после правки он не должен ждать минуту
  forgetMemo('public-socials');
  return { ok: true, links: result.links };
});

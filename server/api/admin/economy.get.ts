// Сводка по монетам канала за период (?period=7|30|all): обороты по дням и причинам, лидеры. Только чтение.
import { parseEconomyPeriod, type AdminEconomy } from '../../../shared/economyStats';

export default defineAdminHandler(async (event): Promise<AdminEconomy> => loadEconomy(parseEconomyPeriod(getQuery(event).period)));

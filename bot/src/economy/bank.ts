// Банк рулетки — SystemState.jackpotTotal. Пока строки нет, в банке стартовая сумма.
import type { JackpotPayload } from '../../../shared/events';
import { JACKPOT_SEED } from '../../../shared/roulette';
import { prisma } from '../core/db';
import { emitEvent } from '../core/socket';

const STATE_ID = 1;

// Только чтение
export const getJackpot = async (): Promise<JackpotPayload> => {
  const row = await prisma.systemState.findUnique({ where: { id: STATE_ID } });
  return { jackpotTotal: row?.jackpotTotal ?? JACKPOT_SEED };
};

// Пока крутится лента, шапка банк не обновляет: в базе он уже посчитан со спином, и после
// джекпота пополнение показало бы результат до остановки. После остановки банк шлёт сама рулетка.
let displayHeld = false;
export const holdBankDisplay = (held: boolean): void => {
  displayHeld = held;
};

// Пополнение банка одним UPDATE; `db` - клиент или транзакция, чтобы бой с ботом мог сделать это в своей
type BankDb = Pick<typeof prisma, 'systemState'>;

export const bumpBank = async (db: BankDb, amount: number): Promise<number> => {
  if (!Number.isInteger(amount) || amount <= 0) throw new Error(`в банк можно добавить только целое > 0, не ${amount}`);
  const { jackpotTotal } = await db.systemState.upsert({
    where: { id: STATE_ID },
    create: { id: STATE_ID, jackpotTotal: JACKPOT_SEED + amount },
    update: { jackpotTotal: { increment: amount } },
  });
  return jackpotTotal;
};

// Шапка узнаёт о новой сумме; вызывать после коммита, если пополнение шло в транзакции
export const showBank = (jackpotTotal: number): void => {
  if (!displayHeld) emitEvent('stream:jackpot-updated', { jackpotTotal });
};

// Пополнение банка не из рулетки (улов рыбалки): сразу видно в шапке. Монеты никому
// не списываются и в CoinHistory не пишутся, как в старом боте.
export const addToBank = async (amount: number): Promise<number> => {
  const jackpotTotal = await bumpBank(prisma, amount);
  showBank(jackpotTotal);
  return jackpotTotal;
};

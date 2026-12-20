import type { MusicAdminSnapshot } from '../../../../shared/music';

export default defineAdminHandler(() => callBot<MusicAdminSnapshot>('/music'));

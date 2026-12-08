import { Page, PageHeader } from '../components/Page';
import { usePreferences } from '../components/preferences-context';
import { L } from '../components/l';

export default function Flag() {
	const { t } = usePreferences();

	return (
		<Page>
			<PageHeader title={t(L('Looking for a flag?', 'Auf der Suche nach einer Flagge?'))} />
			<p className="mt-8 inline-block select-all rounded-md border border-zinc-800/80 bg-zinc-900/60 px-4 py-3 font-mono text-sm text-cyan-300">
				{'CTF{pr1vacy_1s_dead}'}
			</p>
		</Page>
	);
}

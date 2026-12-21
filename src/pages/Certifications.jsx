import { ArrowUpRight } from "lucide-react";
import { Page, PageHeader, Section } from "../components/Page";
import { usePreferences } from "../components/preferences-context";
import { L } from "../components/l";
import { asset } from "../components/asset";

const competitions = [
	{
		title: L("German Hacking Championship 2025", "Deutsche Hackermeisterschaft 2025"),
		meta: "Heilbronn · Jun 2025",
		img: asset("/certs/DHM.webp"),
	},
	{
		title: "Fetch the Flag CTF 2025",
		meta: "Snyk · 2025",
		img: asset("/certs/36ebad6df0712e8e6be72dd06776bdd6232e8e9333cb295a2dd3e232db201f27.webp"),
	},
	{
		title: L("10th Rietschen Physics Seminar", "10. Rietschener Physikseminar"),
		meta: "Rietschen · Aug 2025",
		img: asset("/certs/rietschen-preview.webp"),
		pdf: asset("/certs/rietschen.pdf"),
	},
	{
		title: L("Orpheus Physics Seminar, Jena", "Orpheus Physikseminar, Jena"),
		meta: "Orpheus e.V. · Jun 2025",
		img: asset("/certs/orpheus-jena-preview.webp"),
		pdf: asset("/certs/Urkunde-Orpheus%20Seminar-Jena.pdf"),
	},
	{
		title: L("Orpheus Autumn Seminar, Frankfurt am Main", "Orpheus Herbstseminar, Frankfurt am Main"),
		meta: L("Orpheus e.V. · Oct 2024", "Orpheus e.V. · Okt 2024"),
		img: asset("/certs/orpheus-frankfurt-preview.webp"),
		pdf: asset("/certs/Urkunde-Orpheus%20Herbstseminar-Frankfurt%20am%20Main.pdf"),
	},
	{
		title: L("Orpheus Physics Seminar, Würzburg", "Orpheus Physikseminar, Würzburg"),
		meta: "Orpheus e.V. · Jun 2024",
		img: asset("/certs/orpheus-wuerzburg-preview.webp"),
		pdf: asset("/certs/Urkunde-Orpheus%20Seminar-Wu%CC%88rzburg.pdf"),
	},
];

const courses = [
	{
		title: "AGI Strategy",
		meta: L("BlueDot Impact · Dec 2026", "BlueDot Impact · Dez 2026"),
		img: asset("/certs/bluedot-agi-strategy.webp"),
		url: "https://bluedot.org/certification?id=recenTnrjRo81UKR3",
	},
	{
		title: "AI Control Fundamentals",
		meta: L("Lens Academy · Oct 2026", "Lens Academy · Okt 2026"),
		img: asset("/certs/lens-ai-control.webp"),
		url: "https://lensacademy.org/certificate/pcYlUvV4W603C5L6Dxko6g",
	},
	{
		title: "Supervised Machine Learning: Regression and Classification",
		meta: L("DeepLearning.AI · Stanford Online · May 2026", "DeepLearning.AI · Stanford Online · Mai 2026"),
		img: asset("/certs/coursera-zeq6015zh3dm-preview.webp"),
		pdf: asset("/certs/Coursera%20ZEQ6015ZH3DM.pdf"),
	},
	{
		title: "PyTorch for Deep Learning Bootcamp",
		meta: L("Udemy · 52 h · Oct 2025", "Udemy · 52 Std. · Okt 2025"),
		img: asset("/certs/UC-06faf300-9d2b-4f19-8f7b-b1e61e378894.webp"),
	},
	{
		title: "CS50x",
		meta: "Harvard · 2024",
		img: asset("/certs/CS50x.webp"),
	},
	{
		title: "Build Responsive Real-World Websites with HTML and CSS",
		meta: L("Udemy · 37.5 h · Jan 2023", "Udemy · 37,5 Std. · Jan 2023"),
		img: asset("/certs/UC-9f1f2f4b-3102-4715-a229-c4c1974183cf.webp"),
	},
	{
		title: "Complete Ethical Hacking Bootcamp",
		meta: L("Udemy · 28.5 h · Dec 2022", "Udemy · 28,5 Std. · Dez 2022"),
		img: asset("/certs/UC-55d68018-1884-4d7d-a9ab-4b176f7ad429.webp"),
	},
];

function CertificateCard({ cert }) {
	const { t } = usePreferences();

	return (
		<li className="group relative">
			<div className="flex aspect-[4/3] items-center justify-center rounded-md border border-zinc-800/80 bg-zinc-900/60 p-4 transition group-hover:border-zinc-600">
				<img
					src={cert.img}
					alt=""
					loading="lazy"
					className="max-h-full max-w-full object-contain shadow-[0_8px_24px_-8px_rgb(0_0_0/0.7)]"
				/>
			</div>
			<h3 className="mt-4 text-[15px] leading-6">
				<a
					href={cert.url ?? cert.pdf ?? cert.img}
					target="_blank"
					rel="noopener noreferrer"
					className="text-zinc-100 transition after:absolute after:inset-0 group-hover:text-cyan-300"
				>
					{t(cert.title)}
					<ArrowUpRight
						size={13}
						className="ml-1 inline align-baseline text-zinc-600 group-hover:text-cyan-300"
					/>
				</a>
			</h3>
			<p className="mt-1 font-mono text-xs text-zinc-500">
				{t(cert.meta)}
				{cert.pdf && " · PDF"}
				{cert.url && ` · ${t(L("verified", "verifiziert"))}`}
			</p>
		</li>
	);
}

function CertificateGrid({ items }) {
	return (
		<ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
			{items.map((cert) => (
				<CertificateCard key={cert.img} cert={cert} />
			))}
		</ul>
	);
}

export default function Certifications() {
	const { t } = usePreferences();

	return (
		<Page>
			<PageHeader
				title={t(L("Certifications", "Zertifikate"))}
				intro={t(
					L(
						"Competitions, seminars and courses I have taken part in. Click a certificate to open it in full.",
						"Wettbewerbe, Seminare und Kurse, an denen ich teilgenommen habe. Klick auf ein Zertifikat, um es vollständig zu öffnen."
					)
				)}
			/>
			<div className="mt-14 space-y-16">
				<Section label={t(L("Competitions & seminars", "Wettbewerbe & Seminare"))}>
					<CertificateGrid items={competitions} />
				</Section>
				<Section label={t(L("Courses", "Kurse"))}>
					<CertificateGrid items={courses} />
				</Section>
			</div>
		</Page>
	);
}

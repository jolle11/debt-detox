import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";

export default function NotFound() {
	const t = useTranslations("notFound");

	return (
		<div className="min-h-screen flex items-center justify-center bg-base-100">
			<div className="text-center">
				<h1 className="text-2xl font-bold mb-2">{t("title")}</h1>
				<p className="mb-6">{t("description")}</p>
				<Link href="/" className="btn btn-primary">
					{t("backHome")}
				</Link>
			</div>
		</div>
	);
}

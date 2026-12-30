import Link from "next/link";
import { useTranslations } from "next-intl";
import "./globals.css";
import { fontVariables } from "@/lib/fonts";

export default function NotFound() {
	const t = useTranslations("notFound");

	return (
		<html lang="es" className={fontVariables}>
			<head>
				<meta charSet="utf-8" />
				<meta name="viewport" content="width=device-width, initial-scale=1" />
				<title>{t("title")} | Debt Detox</title>
			</head>
			<body className="antialiased">
				<div className="min-h-screen flex items-center justify-center bg-base-100">
					<div className="text-center">
						<h1 className="text-2xl font-bold mb-2">{t("title")}</h1>
						<p className="mb-6">{t("description")}</p>
						<Link href="/" className="btn btn-primary">
							{t("backHome")}
						</Link>
					</div>
				</div>
			</body>
		</html>
	);
}

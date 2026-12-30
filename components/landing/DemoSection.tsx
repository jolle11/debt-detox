"use client";

import { useTranslations } from "next-intl";
import DemoContainer from "@/components/demo/DemoContainer";
import { DemoProvider } from "@/components/demo/DemoProvider";

export default function DemoSection() {
	const tLanding = useTranslations("landing");

	return (
		<section className="py-16" aria-labelledby="demo-title">
			<div className="container mx-auto px-4">
				<header className="text-center mb-8">
					<h2 id="demo-title" className="text-2xl font-bold">
						{tLanding("demo.title")}
					</h2>
				</header>

				<div className="max-w-6xl mx-auto">
					<DemoProvider>
						<DemoContainer />
					</DemoProvider>
				</div>
			</div>
		</section>
	);
}

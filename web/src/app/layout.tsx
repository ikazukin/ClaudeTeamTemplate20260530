import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/Header";
import { SessionProvider } from "@/lib/auth/session-context";

export const metadata: Metadata = {
	title: "yntskit-web",
	description: "yntskit-web Application",
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="ja">
			<body>
				<SessionProvider>
					<Header />
					{children}
				</SessionProvider>
			</body>
		</html>
	);
}

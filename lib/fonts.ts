import { Archivo, Inconsolata } from "next/font/google";

// `wdth` is only for the brand name.
const archivo = Archivo({
	variable: "--font-archivo",
	subsets: ["latin", "latin-ext"],
	axes: ["wdth"],
});

const inconsolata = Inconsolata({
	variable: "--font-inconsolata",
	subsets: ["latin", "latin-ext"],
});

/** For `<html>`, where Tailwind sets the family: Archivo for text and Inconsolata for amounts. */
export const fontVariables = `${archivo.variable} ${inconsolata.variable}`;

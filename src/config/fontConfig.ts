import type { FontConfig, ResolvedFontOptions } from "../types/fontConfig.ts";
import { withUserConfig } from "../utils/config-overlay.ts";
import { resolveFontOptions as resolve } from "../utils/font-options.ts";

/**
 * 全站字体配置：统一使用 Noto Sans SC Variable Font（100–900 无级字重，覆盖中英文与数字），
 * 代码块保留 JetBrains Mono 等宽字体。
 * 生产构建时会自动将本地 VF 字体裁剪为极速 .woff2 子集。
 */
export const fontConfig: FontConfig = withUserConfig("font", {
	mode: "custom",

	fontFamilies: [
		{
			id: "noto-sans-sc-vf",
			family: "Noto Sans SC",
			role: "body",
			source: "local",
			variants: [
				{
					file: "src/assets/fonts/NotoSansSC-VF.ttf",
					weight: "100 900",
					style: "normal",
				},
			],
			fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
			display: "swap",
			preload: false,
		},
		{
			id: "jetbrains-mono",
			family: "JetBrains Mono",
			role: "mono",
			source: "fontsource",
			variants: [
				{
					file: "@fontsource-variable/jetbrains-mono/index.css",
					weight: "100 800",
					style: "normal",
				},
				{
					file: "@fontsource-variable/jetbrains-mono/wght-italic.css",
					weight: "100 800",
					style: "italic",
				},
			],
			fallback: [
				"ui-monospace",
				"SFMono-Regular",
				"Menlo",
				"Monaco",
				"Consolas",
				"monospace",
			],
			display: "swap",
			preload: false,
		},
	],

	subsetting: {
		enable: true,
		includeContent: true,
		includeI18n: true,
		includeConfig: true,
		includeCommon: true,
		allowRemoteText: false,
	},

	budget: {
		maxTotalBytes: 6 * 1024 * 1024,
		maxFamilyBytes: 4 * 1024 * 1024,
	},
});

export const resolvedFontOptions: ResolvedFontOptions = resolve(fontConfig);

export const resolveFontOptions: (config: FontConfig) => ResolvedFontOptions =
	resolve;

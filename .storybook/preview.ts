import type { Preview } from "@storybook/nextjs-vite";
import "../app/globals.css";

// 어두운 테마만 쓴다 (ADR-013). 배경을 토큰 값 --color-background와 같게 둔다.
const preview: Preview = {
  parameters: {
    layout: "centered",
    backgrounds: { default: "app", options: { app: { name: "app", value: "#131519" }, light: { name: "light", value: "#ffffff" } } },
    viewport: { options: { mobile: { name: "Phone 390×844", styles: { width: "390px", height: "844px" } } } },
    docs: { toc: true },
  },
  tags: ["autodocs"],
};
export default preview;

import type { Preview } from "@storybook/nextjs-vite";
import "../app/globals.css";

const preview: Preview = {
  parameters: {
    layout: "centered",
    backgrounds: { default: "app", options: { app: { name: "app", value: "#ffffff" } } },
    viewport: { options: { mobile: { name: "Phone 390×844", styles: { width: "390px", height: "844px" } } } },
    docs: { toc: true },
  },
  tags: ["autodocs"],
};
export default preview;

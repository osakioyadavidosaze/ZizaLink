import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.zizalink.app",
  appName: "Ziza Link",
  webDir: "www",
  server: {
    url: process.env.CAPACITOR_SERVER_URL || "https://zizalink.vercel.app",
    cleartext: false,
  },
};

export default config;

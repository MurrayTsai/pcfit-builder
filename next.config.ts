import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // GitHub Pages 静态部署：构建产物输出到 out/
  output: "export",
  // 仓库名如果不是 pcfit-builder，请同步修改 basePath
  basePath: "/pcfit-builder",
  trailingSlash: true,
};

export default nextConfig;

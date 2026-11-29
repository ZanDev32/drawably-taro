import path from "node:path";
import { defineConfig } from "@tarojs/cli";

// one React copy for the app and for the linked library, or hooks see a null
// dispatcher in the mini program chunk split
const reactDir = path.dirname(require.resolve("react/package.json", { paths: [__dirname] }));
const reactDomDir = path.dirname(require.resolve("react-dom/package.json", { paths: [__dirname] }));

export default defineConfig({
  projectName: "drawably-taro-demo",
  date: "2026-11-29",
  designWidth: 375,
  deviceRatio: {
    640: 2.34 / 2,
    750: 1,
    375: 2,
    828: 1.81 / 2,
  },
  sourceRoot: "src",
  outputRoot: "dist",
  framework: "react",
  compiler: {
    type: "webpack5",
    prebundle: { enable: false },
  },
  cache: { enable: false },
  mini: {
    // the library is linked with link:..; resolve it as if it sat in
    // demo/node_modules and force one React copy into the page chunk
    webpackChain(chain) {
      chain.resolve.symlinks(false);
      chain.resolve.alias.set("react", reactDir).set("react-dom", reactDomDir);
    },
    postcss: {
      pxtransform: { enable: true, config: {} },
      cssModules: { enable: false },
    },
  },
  h5: {
    webpackChain(chain) {
      chain.resolve.symlinks(false);
      chain.resolve.alias.set("react", reactDir).set("react-dom", reactDomDir);
    },
    publicPath: "/",
    staticDirectory: "static",
    postcss: {
      autoprefixer: { enable: true, config: {} },
      cssModules: { enable: false },
      pxtransform: { enable: false },
    },
  },
});

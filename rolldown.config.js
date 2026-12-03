/*global process*/
import replace from '@rollup/plugin-replace';
import babel from '@rollup/plugin-babel';
import external from 'rollup-plugin-peer-deps-external';
import postcss from 'rollup-plugin-postcss';
import nodePolyfills from 'rollup-plugin-polyfill-node';
import externalGlobals from 'rollup-plugin-external-globals';
import dotenv from 'dotenv';
import { esmExternalRequirePlugin } from 'rolldown/plugins';

dotenv.config();

const apiUrl = process.env.API_URL;
const env = process.env.NODE_ENV || 'production';

export default [
  {
    input: './src/index.js',
    moduleTypes: { '.css': 'js' },
    output: [
      {
        dir: 'dist/esm',
        format: 'esm',
        minify: true,
        sourcemap: true,
        entryFileNames: () => 'index.js',
      },
    ],
    plugins: [
      replace({
        'process.env.NODE_ENV': JSON.stringify(env),
        'process.env.API_URL': JSON.stringify(apiUrl),
        preventAssignment: true,
      }),
      esmExternalRequirePlugin({
        external: [/^react(?:\/|$)/, /^react-dom(?:\/|$)/, /^@babel\/runtime/],
      }),
      babel({
        presets: [
          '@babel/preset-env',
          ['@babel/preset-react', { runtime: 'automatic' }],
        ],
        plugins: [['@babel/plugin-transform-runtime', { corejs: 3 }]],
        exclude: [/node_modules/],
        babelHelpers: 'runtime',
      }),
      postcss(),
    ],
  },
  {
    input: './src/index-util.js',
    moduleTypes: { '.css': 'js' },
    output: [
      {
        dir: 'dist/esm',
        format: 'esm',
        minify: true,
        sourcemap: true,
        entryFileNames: () => 'util.js',
      },
    ],
    plugins: [
      replace({
        'process.env.NODE_ENV': JSON.stringify(env),
        'process.env.API_URL': JSON.stringify(apiUrl),
        preventAssignment: true,
      }),
      esmExternalRequirePlugin({
        external: [/^react(?:\/|$)/, /^react-dom(?:\/|$)/, /^@babel\/runtime/],
      }),
      babel({
        presets: [
          '@babel/preset-env',
          ['@babel/preset-react', { runtime: 'automatic' }],
        ],
        plugins: [['@babel/plugin-transform-runtime', { corejs: 3 }]],
        exclude: [/node_modules/],
        babelHelpers: 'runtime',
      }),
      postcss(),
    ],
  },
  {
    input: './src/index-browser.js',
    moduleTypes: { '.css': 'js' },
    output: [
      {
        dir: 'dist/browser',
        format: 'esm',
        minify: true,
        sourcemap: true,
        entryFileNames: () => 'oecd-chart-latest.js',
      },
    ],
    plugins: [
      replace({
        'process.env.NODE_ENV': JSON.stringify(env),
        'process.env.API_URL': JSON.stringify(apiUrl),
        'process.env.NEXT_PUBLIC_CHART_LIB_API_URL': JSON.stringify(apiUrl),
        preventAssignment: true,
      }),
      babel({
        presets: [
          '@babel/preset-env',
          ['@babel/preset-react', { runtime: 'automatic' }],
        ],
        exclude: [/node_modules/],
        babelHelpers: 'bundled',
      }),
      nodePolyfills(),
      esmExternalRequirePlugin({
        external: ['react', 'react-dom', 'react-dom/client'],
      }),
      externalGlobals({
        react: 'React',
        'react-dom': 'ReactDOM',
        'react-dom/client': 'ReactDOMClient',
      }),
      postcss(),
    ],
  },
  {
    input: './src/index-custom-export-server.js',
    output: [
      {
        dir: 'dist/umd',
        format: 'umd',
        minify: true,
        sourcemap: true,
        entryFileNames: () => 'customExportServerUmd.js',
        name: 'customExportServerUmd',
      },
    ],
    plugins: [
      replace({
        'process.env.NODE_ENV': JSON.stringify(env),
        'process.env.API_URL': JSON.stringify(apiUrl),
        'process.env.NEXT_PUBLIC_CHART_LIB_API_URL': JSON.stringify(apiUrl),
        preventAssignment: true,
      }),
      external(),
    ],
  },
];

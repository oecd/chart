import babel from '@rolldown/plugin-babel';
import nodePolyfills from '@rolldown/plugin-node-polyfills';
import dotenv from 'dotenv';
import postcss from 'rollup-plugin-postcss';
import { externalGlobals } from 'rolldown-plugin-external-globals';
import { esmExternalRequirePlugin } from 'rolldown/plugins';

dotenv.config();

const apiUrl = JSON.stringify(process.env.API_URL) || 'undefined';
const nodeEnv = JSON.stringify(process.env.NODE_ENV || 'production');

export default [
  {
    input: './src/index.js',
    moduleTypes: { '.css': 'js' },
    transform: {
      define: {
        'process.env.NODE_ENV': nodeEnv,
        'process.env.API_URL': apiUrl,
      },
    },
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
      esmExternalRequirePlugin({
        external: [/^react(?:\/|$)/, /^react-dom(?:\/|$)/, /^@babel\/runtime/],
      }),
      babel({
        presets: [
          ['@babel/preset-env', { modules: false }],
          ['@babel/preset-react', { runtime: 'automatic' }],
        ],
        plugins: [['@babel/plugin-transform-runtime', { corejs: 3 }]],
        exclude: [/node_modules/],
      }),
      postcss(),
    ],
  },
  {
    input: './src/index-util.js',
    moduleTypes: { '.css': 'js' },
    transform: {
      define: {
        'process.env.NODE_ENV': nodeEnv,
        'process.env.API_URL': apiUrl,
      },
    },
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
      esmExternalRequirePlugin({
        external: [/^react(?:\/|$)/, /^react-dom(?:\/|$)/, /^@babel\/runtime/],
      }),
      babel({
        presets: [
          ['@babel/preset-env', { modules: false }],
          ['@babel/preset-react', { runtime: 'automatic' }],
        ],
        plugins: [['@babel/plugin-transform-runtime', { corejs: 3 }]],
        exclude: [/node_modules/],
      }),
      postcss(),
    ],
  },
  {
    input: './src/index-browser.js',
    moduleTypes: { '.css': 'js' },
    transform: {
      define: {
        'process.env.NODE_ENV': nodeEnv,
        'process.env.API_URL': apiUrl,
        'process.env.NEXT_PUBLIC_CHART_LIB_API_URL': apiUrl,
      },
    },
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
      babel({
        presets: [
          ['@babel/preset-env', { modules: false }],
          ['@babel/preset-react', { runtime: 'automatic' }],
        ],
        exclude: [/node_modules/],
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
    transform: {
      define: {
        'process.env.NODE_ENV': nodeEnv,
        'process.env.API_URL': apiUrl,
        'process.env.NEXT_PUBLIC_CHART_LIB_API_URL': apiUrl,
      },
    },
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
    external: [/^react(?:\/|$)/, /^react-dom(?:\/|$)/],
  },
];

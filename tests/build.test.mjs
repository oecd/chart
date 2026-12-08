import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import * as R from 'ramda';
import React from 'react';
import ReactDOM from 'react-dom';
import * as ReactDOMClient from 'react-dom/client';
import { rolldown } from 'rolldown';

test(
  'builds working library, browser, and export server bundles',
  { timeout: 180000 },
  async () => {
    const directory = await mkdtemp(
      path.resolve('node_modules', '.chart-build-test-'),
    );
    const apiUrl = 'https://example.test/chart-api';
    process.env.API_URL = apiUrl;

    try {
      const { default: configs } = await import('../rolldown.config.js');
      const directories = [
        path.join(directory, 'esm'),
        path.join(directory, 'esm'),
        path.join(directory, 'browser'),
        path.join(directory, 'umd'),
      ];

      for (const [index, config] of R.toPairs(configs)) {
        const bundle = await rolldown(R.omit(['output'], config));
        try {
          await bundle.write(
            R.assoc('dir', directories[index], config.output[0]),
          );
        } finally {
          await bundle.close();
        }
      }

      const dom = new JSDOM(
        '<!doctype html><html><head></head><body></body></html>',
        {
          url: 'https://example.test/',
        },
      );
      Object.defineProperty(dom.window.document, 'fonts', {
        value: { load: async () => [{}] },
      });
      dom.window.ResizeObserver = class {
        constructor(callback) {
          this.callback = callback;
        }

        observe(target) {
          this.callback([
            {
              target,
              contentRect: {
                width: 600,
                height: target.style.height === '300px' ? 300 : 20,
              },
            },
          ]);
        }

        unobserve() {}

        disconnect() {}
      };
      dom.window.HTMLDialogElement.prototype.close = function () {
        this.removeAttribute('open');
      };
      dom.window.HTMLDialogElement.prototype.showModal = function () {
        this.setAttribute('open', '');
      };
      const globals = {
        window: dom.window,
        document: dom.window.document,
        navigator: dom.window.navigator,
        HTMLElement: dom.window.HTMLElement,
        customElements: dom.window.customElements,
        Element: dom.window.Element,
        Node: dom.window.Node,
        MutationObserver: dom.window.MutationObserver,
        CustomEvent: dom.window.CustomEvent,
        getComputedStyle: dom.window.getComputedStyle,
        ResizeObserver: dom.window.ResizeObserver,
        fetch: async (url) => {
          assert.equal(url, `${apiUrl}/api/public/chartConfig/test`);
          return {
            status: 200,
            json: async () => ({
              id: 'test',
              chartType: 'Line',
              dataSourceType: 'csv',
              staticCsvData: 'Category,Series\nA,1\nB,2',
              controls: [],
              hideToolbox: true,
              disableAnimation: true,
            }),
          };
        },
        React,
        ReactDOM,
        ReactDOMClient,
      };
      R.forEach(([key, value]) => {
        Object.defineProperty(globalThis, key, { configurable: true, value });
      }, R.toPairs(globals));

      const library = await import(
        pathToFileURL(path.join(directories[0], 'index.js'))
      );
      const utils = await import(
        pathToFileURL(path.join(directories[1], 'util.js'))
      );
      assert.equal(typeof library.Chart, 'function');
      assert.equal(typeof library.StandaloneControl, 'function');
      assert.equal(typeof utils.chartUtil, 'object');
      assert.match(library.VERSION, /^@oecd-pac\/chart@/);
      assert.ok(document.querySelector('style'));

      const browser = await import(
        pathToFileURL(path.join(directories[2], 'oecd-chart-latest.js'))
      );
      assert.equal(browser.VERSION, library.VERSION);
      assert.ok(customElements.get('oecd-chart'));
      assert.ok(customElements.get('oecd-control'));
      const chart = document.createElement('oecd-chart');
      chart.setAttribute('chart-id', 'test');
      chart.setAttribute('lazy-load', 'false');
      chart.setAttribute('height', '300');
      document.body.appendChild(chart);
      for (let attempt = 0; attempt < 100; attempt += 1) {
        if (chart.querySelector('svg.highcharts-root')) {
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      assert.ok(
        chart.querySelector('svg.highcharts-root .highcharts-series'),
        'The browser bundle must render a chart, not just its loading container',
      );

      const browserFiles = await readdir(directories[2]);
      const browserCode = await Promise.all(
        R.map(
          (name) => readFile(path.join(directories[2], name), 'utf8'),
          R.filter((name) => name.endsWith('.js'), browserFiles),
        ),
      );
      assert.ok(R.any((code) => code.includes(apiUrl), browserCode));
      assert.ok(
        R.none(
          (code) => code.includes('process.env.NEXT_PUBLIC_CHART_LIB_API_URL'),
          browserCode,
        ),
      );

      const umd = await readFile(
        path.join(directories[3], 'customExportServerUmd.js'),
        'utf8',
      );
      const context = {};
      vm.runInNewContext(umd, context);
      assert.equal(
        typeof context.customExportServerUmd.customChartRenderByChartType.Bar,
        'function',
      );
      const highcharts = {
        HTMLElement: {},
        Templating: { helpers: {} },
        SVGRenderer: { prototype: { symbols: {} } },
        Axis: {},
        addEvent() {},
      };
      vm.runInNewContext(umd, { Highcharts: highcharts });
      assert.equal(highcharts.Templating.helpers.shorten(1500), 1.5);
      assert.equal(highcharts.Templating.helpers.ns(-1500), 'k');

      const umdSourceMap = JSON.parse(
        await readFile(
          path.join(directories[3], 'customExportServerUmd.js.map'),
          'utf8',
        ),
      );
      assert.ok(
        R.none(
          (source) => R.includes('node_modules/highcharts/', source),
          umdSourceMap.sources,
        ),
        'The export server bundle must use the supplied Highcharts instance',
      );
      chart.remove();
      await new Promise((resolve) => setTimeout(resolve, 0));
      dom.window.close();
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  },
);

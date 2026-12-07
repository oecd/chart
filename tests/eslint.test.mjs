import assert from 'node:assert/strict';
import test from 'node:test';
import { ESLint } from 'eslint';

test('lint configuration checks project files and ignores generated files', async () => {
  const eslint = new ESLint();

  for (const filePath of [
    'src/utils/example.js',
    'tests/example.mjs',
    'scripts/example.js',
    'jest.config.js',
    'eslint.config.mjs',
  ]) {
    const config = await eslint.calculateConfigForFile(filePath);
    assert.equal(config.rules['no-undef'][0], 2, filePath);
    assert.equal(config.rules['prettier/prettier'][0], 2, filePath);
    assert.equal(config.rules.semi[0], 0, filePath);
  }

  const [result] = await eslint.lintText('missingGlobal();\n', {
    filePath: 'tests/example.mjs',
  });
  assert.equal(result.messages[0].ruleId, 'no-undef');
  for (const filePath of ['scripts/example.js', 'jest.config.js']) {
    const [nodeResult] = await eslint.lintText('process.exitCode = 0;\n', {
      filePath,
    });
    assert.equal(nodeResult.errorCount, 0, filePath);
  }
  assert.equal(await eslint.isPathIgnored('dist/example.js'), true);
  assert.equal(await eslint.isPathIgnored('coverage/example.js'), true);
  assert.equal(
    await eslint.isPathIgnored('.github/modernize/example.mjs'),
    true,
  );
});

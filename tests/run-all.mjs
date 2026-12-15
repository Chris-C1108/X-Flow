import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const testFiles = fs
    .readdirSync(__dirname)
    .filter((f) => f.endsWith('.test.mjs'))
    .sort();

if (testFiles.length === 0) {
    console.error('❌ 未找到任何 *.test.mjs 单元测试文件');
    process.exit(1);
}

for (const file of testFiles) {
    const fullPath = path.join(__dirname, file);
    console.log(`\n🧪 运行单元测试: tests/${file}`);
    execFileSync(process.execPath, [fullPath], { stdio: 'inherit' });
}

console.log(`\n✅ 全部 ${testFiles.length} 个单元测试套件通过！`);

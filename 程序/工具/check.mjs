//对工具的配置
import fs from 'node:fs'
import path from'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_BOOK = path.resolve(HERE, '../../数据/book/tier1.json')

console.log('脚本所在目录:', HERE);
console.log('默认书路径 :',DEFAULT_BOOK)

//parseArgs 存在的意义：让同一个脚本，被不同的人、以不同的方式调用，是目录级别
function parseArgs(argv)
{

const args={project: '.', book: DEFAULT_BOOK, json: false}

for (let i = 0; i < argv.length; i++) {
    const key = argv[i]
    if (key === '--project') args.project = argv[++i]
//调用工具在对应工作区的文件夹工作
    else if (key === '--book') args.book = argv[++i]
//不同页码
    else if (key === '--json') args.json = true
//记录命中结果
  }
  return args
}

const args = parseArgs(process.argv.slice(2))


//利用正则（目前的文件量，正则为优），作为实现 功能匹配文件 的材料，
function globToRegex(glob) {
  let g = glob
    .replace(/\{([^{}]*)\}/g, (_, inner) => '(' + inner.split(',').join('|') + ')')
    .replace(/[.]/g, '\\.')
    .replace(/\x2a\x2a\//g, '@@SLASH@@')
    .replace(/\x2a\x2a/g, '@@ALL@@')
    .replace(/\x2a/g, '[^/]*')
    .replace(/@@SLASH@@/g, '(?:[^/]*/)*')
    .replace(/@@ALL@@/g, '.*')
  return new RegExp('^' + g + '$')
}





//利用递归让程序能够遍历整个项目目录，获取所有文件的路径，是文件级别
function walk(dir,out=[])
  {
for(const entry of fs.readdirSync(dir,{withFileTypes:true}))
  {
if(entry.name==='node_modules'||entry.name==='.git'||entry.name==='dist')continue
const fullPath=path.join(dir,entry.name)
if(entry.isDirectory())walk(fullPath,out)
else out.push(fullPath)
  }
return out;
  }

//1.筛子只认相对路径2.把正则的/转换为\
//绝对路径 → 相对路径
function toRel(projectRoot,fullPath)
{
return path.relative(projectRoot,fullPath).replace(/\\/g,'/')
}
function pickFile(files,projectRoot,scope)
{
const regex=globToRegex(scope)
return files
.map(f=>({full: f, rel: toRel(projectRoot, f)}))
.filter(f=>regex.test(f.rel))

}



//真正的执行器，去使用书的配置，去匹配项目的文件
function scanRegex(verdict, targets) 
{
if (typeof verdict.spec !== 'string') {
    throw new Error(`判据缺少 spec 字段: ${JSON.stringify(verdict)}`)
  }
const flags = (verdict.flags ?? '').replace('g','')
const re = new RegExp(verdict.spec, flags)
const hits=[];

for(const target of targets)
{
const lines = fs.readFileSync(target.full, 'utf8').split('\n')
for(let i =0; i<lines.length;i++)
    {
if(re.test(lines[i]))
      {
hits.push({file: target.rel, line: i+1, text:lines[i].trim()})
      }
    }
  }
return hits;
}




//对工具去使用书的配置

//排除边界情况，保证项目路径和书路径存在

function main() {
  const args = parseArgs(process.argv.slice(2))
  const projectRoot = path.resolve(args.project)
  const bookPath = path.resolve(args.book)

  if (!fs.existsSync(projectRoot)) {
    console.error('[失败] 项目路径不存在:', projectRoot)
    process.exit(1)
  }
  if (!fs.existsSync(bookPath)) {
    console.error('[失败] 书不存在:', bookPath)
    process.exit(1)
  }

  const pages = JSON.parse(fs.readFileSync(bookPath, 'utf8'))

  console.log('OK 执行器就绪')
  console.log('   项目 :', projectRoot)
  console.log('   书   :', bookPath)
  console.log('   页数 :', pages.length)

  const files = walk(projectRoot)


//对应工具匹配对应作用域（可空）
  console.log('')
  for(const page of pages) 
  {

const scope=page.verdict.scope
if(!scope)
  {
console.log('  ', page.id.padEnd(26), '(无 scope，command 型)')
continue
      
  }
const targets = pickFile(files,projectRoot,scope)
console.log('  ', page.id.padEnd(26), scope.padEnd(34), '→', targets.length, '个')
  const hits = scanRegex(page.verdict,targets)
for(const hit of hits.slice(0,3))
{
 console.log('          ', hit.file + ':' + hit.line, hit.text.slice(0, 80))
}
  }
}
main();

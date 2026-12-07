// 通用人格行：把 AGENTS.md 当人格前缀，每轮提示词组装时重新读盘。
// 改文件保存即生效，不用重装配 preset、不用重启实例。
//
// 依据与 firefly/persona-hot.mjs 相同：dsh-system-prompt 的 section.text 允许是
// 函数，每次 assembly 都调用它（lib/index.js:388
// `typeof section.text === 'function' ? section.text(context) : ...`），
// 所以这里把「读文件」本身当 text provider。行名沿用 deployment:persona-prefix，
// 以便在本 preset 作用域里遮蔽部署默认人格。
//
// config:
//   agentsFile  必填。准则文件路径（支持 file:// 前缀）。
//   header      可选。放在准则全文之前的固定段落（身份句 / 创作说明）。
//               配了它时，即使准则文件暂时读不到，这一轮也至少保留身份句，
//               不会让人格整个消失。
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const name = 'agents-persona'
export const inject = ['systemPrompt']

// 与 @deepseek-ai/dsh-system-prompt 的常量保持一致。这里不 import：预设目录不在
// profile 的 node_modules 解析链上，裸包名会解析失败。
const PERSONA_PREFIX_SECTION = 'deployment:persona-prefix'

function toPath(raw) {
  const text = String(raw)
  return text.startsWith('file:') ? fileURLToPath(text) : text
}

export function apply(ctx, config) {
  if (config.agentsFile === undefined) throw new Error('agents-persona 需要 agentsFile')

  const file = toPath(config.agentsFile)
  const header = typeof config.header === 'string' ? config.header.trim() : ''
  let lastGood = ''

  // 每次 assembly 调用：读盘 → 校验非空 → 更新 lastGood。
  const readFresh = () => {
    let body
    try {
      body = readFileSync(file, 'utf8')
      if (body.trim() === '') throw new Error(`读到的内容是空的：${file}`)
    } catch (error) {
      // 热更新时正好读到半截 / 被占用：沿用上一版，而不是让这一轮人格消失。
      if (lastGood !== '') {
        ctx.logger?.warn?.(`[agents-persona] 读取失败，沿用上一版：${error.message}`)
        return lastGood
      }
      // 首次就失败：配了 header 就至少保住身份句，否则挂载期直接报错。
      if (header !== '') {
        ctx.logger?.warn?.(`[agents-persona] 首次读取失败，只保留身份句：${error.message}`)
        return header
      }
      throw error
    }
    const text = header === '' ? body : `${header}\n\n${body}`
    lastGood = text
    return text
  }

  // 挂载即校验：路径写错 / 文件内容为空时立刻暴露，而不是等第一轮聊天才炸。
  readFresh()

  ctx.effect(() => ctx.systemPrompt.section({
    name: PERSONA_PREFIX_SECTION,
    order: ctx.systemPrompt.getSectionOrder('DEPLOYMENT_PERSONA_PREFIX'),
    text: readFresh,
    // false：准则正文里的 {{...}} 一律按字面量处理。默认插值模式下，
    // 一个没注册的变量名会让提示词拼装抛错、直接杀掉会话。
    interpolate: false,
  }), 'agents.persona')
}

import { describe, expect, it } from 'vitest'
import skillGuideTemplate from '../docs/skill.md.template?raw'
import en from './locales/en.json'
import viLocale from './locales/vi.json'
import jaLocale from './locales/ja.json'

describe('landing quick start locales', () => {
  it('uses localized agent setup prompts for supported languages', () => {
    expect(en.landing.quickStart.agent.command).toBe('Connect HT PLUS using https://www.example.com/registry/skill.md')
    expect(viLocale.landing.quickStart.agent.command).toBe('Kết nối HT PLUS bằng https://www.example.com/registry/skill.md')
    expect(jaLocale.landing.quickStart.agent.command).toBe('https://www.example.com/registry/skill.md を使ってHT PLUSに接続する')
  })

  it('provides command templates with url placeholder for dynamic rendering', () => {
    expect(en.landing.quickStart.agent.commandTemplate).toBe('Connect HT PLUS using {{url}}')
    expect(viLocale.landing.quickStart.agent.commandTemplate).toBe('Kết nối HT PLUS bằng {{url}}')
    expect(jaLocale.landing.quickStart.agent.commandTemplate).toBe('{{url}} を使ってHT PLUSに接続する')
    expect(en.landing.quickStart.human.commandTemplate).toContain('--registry {{url}}')
    expect(jaLocale.landing.quickStart.human.commandTemplate).toContain('--registry {{url}}')
  })

  it('keeps exact skill installs on the selected registry', () => {
    for (const prompt of [
      en.skillDetail.installForAgent.prompt,
      jaLocale.skillDetail.installForAgent.prompt,
      viLocale.skillDetail.installForAgent.prompt,
    ]) {
      expect(prompt).toContain('{{guideUrl}}')
      expect(prompt).toContain('{{skill}}')
      expect(prompt).toContain('{{version}}')
      expect(prompt).not.toContain('fallback')
      expect(prompt).not.toMatch(/If installation fails|Nếu cài đặt thất bại|インストールに失敗/)
      expect(prompt).not.toMatch(/do not use another source|không dùng nguồn khác|別のソースを使用しないでください/)
    }
  })

  it('keeps the native CLI guide bound to the selected registry', () => {
    expect(skillGuideTemplate).toContain('name: htplus-cli')
    expect(skillGuideTemplate).toContain('version: 2.0.2')
    expect(skillGuideTemplate).toContain('npm install --global @htplus/skillhub')
    expect(skillGuideTemplate).not.toContain('@htplus/skillhub@0.1.12')
    expect(skillGuideTemplate).toContain('the `registry` field in `~/.skillhub/config.json`')
    expect(skillGuideTemplate).toContain('`https://skill.xfyun.cn`')
    expect(skillGuideTemplate).not.toContain('${SKILLHUB_PUBLIC_BASE_URL}')
    expect(skillGuideTemplate).toContain('separately confirms removal of that exact identified launcher')
    expect(skillGuideTemplate).toContain('Never unlink an executable directly')
    expect(skillGuideTemplate).toContain('do not run the global installation or update yet')
    expect(skillGuideTemplate).toContain('resolved package metadata proves')
    expect(skillGuideTemplate).toContain('even when it prints `HT PLUS CLI <version>`')
    expect(skillGuideTemplate).toContain('does not authorize removing another `htplus` launcher')
    expect(skillGuideTemplate).toContain('Treat `<registry>` below as a value to replace')
    expect(skillGuideTemplate).toContain([
      'htplus install @global/htplus-cli \\',
      '  --scope user',
    ].join('\n'))
    expect(skillGuideTemplate).toContain('PowerShell 7')
    expect(skillGuideTemplate).toContain('do not search for or substitute a similarly named package')
    expect(skillGuideTemplate).toContain('ask before querying another registry')
  })

  it('exposes CLI install command in supported locales', () => {
    expect(en.landing.quickStart.tabs.cli).toBe('CLI')
    expect(en.landing.quickStart.cli.command).toBe('npm i -g @htplus/skillhub')
    expect(en.landing.quickStart.cli.description).toBe('Install the HT PLUS CLI locally to run htplus install for skills.')
  })
})

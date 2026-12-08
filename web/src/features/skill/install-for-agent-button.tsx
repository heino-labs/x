import { Bot, Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/ui/button'
import { useCopyToClipboard } from '@/shared/lib/clipboard'
import { buildSkillhubCoordinate, getBaseUrl, isPortableSkillVersion } from './install-command'

interface InstallForAgentButtonProps {
    analyticsId?: string
    namespace: string
    slug: string
    version: string
    disabled?: boolean
}

type FormatAgentPrompt = (guideUrl: string, skill: string, version: string) => string

export function buildAgentInstallPrompt(
    namespace: string,
    slug: string,
    version: string,
    baseUrl: string,
    formatPrompt: FormatAgentPrompt,
): string {
    const skill = buildSkillhubCoordinate(namespace, slug)
    const guideUrl = `${baseUrl.replace(/\/+$/, '')}/registry/skill.md`

    return formatPrompt(guideUrl, skill, version)
}

export function InstallForAgentButton({ namespace, slug, version, disabled = false, analyticsId }: InstallForAgentButtonProps) {
    const { t } = useTranslation()
    const [copied, copy] = useCopyToClipboard()

    const handleCopy = async () => {
        try {
            await copy(
                buildAgentInstallPrompt(namespace, slug, version, getBaseUrl(), (guideUrl, skill, selectedVersion) =>
                    t('skillDetail.installForAgent.prompt', {
                        guideUrl,
                        skill,
                        version: selectedVersion,
                    }),
                ),
            )
        } catch (err) {
            console.error('Failed to copy agent installation prompt:', err)
        }
    }

    const label = copied ? t('skillDetail.installForAgent.copied') : t('skillDetail.installForAgent.button')

    return (
        <Button
            data-analytics-id={analyticsId}
            type="button"
            variant="outline"
            data-testid="install-for-agent-button"
            onClick={handleCopy}
            disabled={disabled || !isPortableSkillVersion(version)}
            aria-label={label}
            title={label}
            className="w-full min-w-0 px-2"
        >
            {copied ? <Check className="h-4 w-4 shrink-0" aria-hidden="true" /> : <Bot className="h-4 w-4 shrink-0" aria-hidden="true" />}
            <span className="truncate">{label}</span>
        </Button>
    )
}
